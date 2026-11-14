// Background service worker for the Chrome extension
// Handles page refresh logic

let refreshConfig = {
  enabled: true,
  maxRetries: 5,
  retryDelay: 3000 // 3 seconds between retries
};

let whitelist = [];

// Load configuration from storage on startup
chrome.storage.local.get(['refreshConfig', 'whitelist'], (result) => {
  if (result.refreshConfig) {
    refreshConfig = result.refreshConfig;
  }
  if (result.whitelist) {
    whitelist = result.whitelist;
  }
  updateBadge();
});

function updateBadge() {
  if (!refreshConfig.enabled) {
    chrome.action.setBadgeText({ text: 'OFF' });
    chrome.action.setBadgeBackgroundColor({ color: '#999999' });
  } else {
    chrome.action.setBadgeText({ text: '✓' });
    chrome.action.setBadgeBackgroundColor({ color: '#27ae60' });
  }
}

function showErrorBadge() {
  chrome.action.setBadgeText({ text: '!' });
  chrome.action.setBadgeBackgroundColor({ color: '#e74c3c' });
}

function resetBadge() {
  setTimeout(updateBadge, 3000); // Show red badge for 3 seconds, then return to normal
}

// ---------------------------------------------------------------------------
// 8-Camera Grid: Smart Display Routing (Samsung TV / WFH adaptive)
// ---------------------------------------------------------------------------

// Exact slot roster. row/col define the 4x2 cell.
const CAMERAS = [
  { slot: 1, name: 'Family Room', id: '53709444', model: 'DCS-8526LH', row: 0, col: 0 },
  { slot: 2, name: "Mom's Room",  id: '53709041', model: 'DCS-8526LH', row: 0, col: 1 },
  { slot: 3, name: 'BY',          id: '50539783', model: 'DCS-8630LH', row: 0, col: 2 },
  { slot: 4, name: 'Shed',        id: '38190188', model: 'DCS-8300LH', row: 0, col: 3 },
  { slot: 5, name: 'J&T Room',    id: '51555381', model: 'DCS-8302LH', row: 1, col: 0 },
  { slot: 6, name: 'Living Room', id: '53708489', model: 'DCS-8526LH', row: 1, col: 1 },
  { slot: 7, name: 'Driveway',    id: '50539785', model: 'DCS-8630LH', row: 1, col: 2 },
  { slot: 8, name: 'FY',          id: '51597146', model: 'DCS-8630LH', row: 1, col: 3 }
];

const LAUNCH_STAGGER_MS = 1200; // lets mydlink session cookies settle between new windows
const GRID_WINDOWS_KEY = 'gridWindows'; // storage map: camera id -> windowId
let gridBusy = false;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cameraUrl = (cam) => `https://www.mydlink.com/singleView?no=${cam.id}&model=${cam.model}`;

// Display selection priority: Samsung TV -> 34" Ultrawide -> other secondary (< 3.0 aspect) -> displays[0].
async function pickTargetDisplay() {
  const displays = await chrome.system.display.getInfo();
  if (!displays.length) throw new Error('No displays detected');

  const aspect = (d) => d.bounds.width / d.bounds.height;
  const EXCLUDED_MODELS = ['odyssey', 'g95nc', 's34j55'];

  // 1) Samsung TV: name match (excluding ultrawides/Odyssey) OR secondary 16:9 >= 1920px wide.
  const samsungTv = displays.find((d) => {
    const name = (d.name || '').toLowerCase();
    const r = aspect(d);
    const nameMatch = (name.includes('samsung') || name.includes('sam7504')) &&
      !EXCLUDED_MODELS.some((m) => name.includes(m));
    const geomMatch = !d.isPrimary && r >= 1.70 && r <= 1.95 && d.bounds.width >= 1920;
    return nameMatch || geomMatch;
  });
  if (samsungTv) return { display: samsungTv, reason: 'Samsung TV' };

  // 2) 34" Samsung Ultrawide fallback (name includes s34j55 or secondary 21:9 aspect 2.2..2.6).
  const s34j55 = displays.find((d) => {
    const name = (d.name || '').toLowerCase();
    const r = aspect(d);
    return name.includes('s34j55') || (!d.isPrimary && r > 2.2 && r < 2.6);
  });
  if (s34j55) return { display: s34j55, reason: '34" Samsung Ultrawide (S34J55)' };

  // 3) Other secondary display (< 3.0 aspect ratio, skips the 57" Odyssey).
  const secondary = displays.find((d) => !d.isPrimary && aspect(d) < 3.0);
  if (secondary) return { display: secondary, reason: 'secondary monitor (< 3.0 aspect ratio)' };

  // 4) Single-screen / WFH fallback.
  const reason = displays.length > 1 ? 'primary display (fallback)' : 'single screen (WFH)';
  return { display: displays[0], reason };
}

// Find already-open grid windows so a re-run re-snaps instead of duplicating.
async function findExistingWindows() {
  const found = new Map(); // camera id -> windowId
  const { [GRID_WINDOWS_KEY]: saved = {} } = await chrome.storage.local.get(GRID_WINDOWS_KEY);
  const windows = await chrome.windows.getAll({ populate: true, windowTypes: ['popup'] });
  const liveIds = new Set(windows.map((w) => w.id));

  // 1) Windows we created earlier (survives a login redirect that drops ?no=).
  for (const [camId, winId] of Object.entries(saved)) {
    if (liveIds.has(winId)) found.set(camId, winId);
  }
  // 2) Any popup currently showing a camera URL.
  for (const w of windows) {
    const tab = w.tabs && w.tabs[0];
    const url = (tab && (tab.url || tab.pendingUrl)) || '';
    const m = url.match(/mydlink\.com\/.*[?&]no=(\d+)/i);
    if (m && !found.has(m[1])) found.set(m[1], w.id);
  }
  return found;
}

async function launchOrAlignGrid() {
  if (gridBusy) return { success: false, message: 'Grid launch already in progress' };
  gridBusy = true;
  const map = {};
  try {
    const { display, reason } = await pickTargetDisplay();
    // workArea excludes the taskbar, so the bottom row is never clipped.
    const b = display.workArea || display.bounds;
    const cellWidth = Math.floor(b.width / 4);
    const cellHeight = Math.floor(b.height / 2);
    console.log(`[Grid] Target: "${display.name}" via ${reason}`, b, `cell ${cellWidth}x${cellHeight}`);

    const existing = await findExistingWindows();
    let created = 0, moved = 0, needStagger = false;

    for (const cam of CAMERAS) {
      const geom = {
        left: b.left + cam.col * cellWidth,
        top: b.top + cam.row * cellHeight,
        width: cellWidth,
        height: cellHeight
      };
      const winId = existing.get(cam.id);

      if (winId !== undefined) {
        try {
          await chrome.windows.update(winId, { state: 'normal' }); // un-max/min before sizing
          await chrome.windows.update(winId, geom);
          map[cam.id] = winId;
          moved++;
          continue;
        } catch (e) {
          console.warn(`[Grid] Slot ${cam.slot} window ${winId} vanished, recreating`, e);
        }
      }

      if (needStagger) await sleep(LAUNCH_STAGGER_MS);
      const win = await chrome.windows.create({ url: cameraUrl(cam), type: 'popup', focused: false, ...geom });
      map[cam.id] = win.id;
      created++;
      needStagger = true;
    }

    const message = `${display.name || 'Display'} (${reason}): ${created} opened, ${moved} re-snapped`;
    console.log('[Grid]', message);
    return { success: true, message, display: display.name, reason, created, moved };
  } catch (e) {
    console.error('[Grid] Failed:', e);
    return { success: false, message: String((e && e.message) || e) };
  } finally {
    if (Object.keys(map).length > 0) {
      await chrome.storage.local.set({ [GRID_WINDOWS_KEY]: map }).catch(() => {});
    }
    gridBusy = false;
  }
}

async function closeGridWindows() {
  const existing = await findExistingWindows();
  const winIds = new Set(existing.values());

  // Also catch any popup window still on mydlink.com/singleView
  const popups = await chrome.windows.getAll({ populate: true, windowTypes: ['popup'] });
  for (const w of popups) {
    const tab = w.tabs && w.tabs[0];
    const url = ((tab && (tab.url || tab.pendingUrl)) || '').toLowerCase();
    if (url.includes('mydlink.com/singleview')) {
      winIds.add(w.id);
    }
  }

  let closed = 0;
  for (const winId of winIds) {
    try {
      await chrome.windows.remove(winId);
      closed++;
    } catch (e) {
      console.warn(`[Grid] Failed to close window ${winId}:`, e);
    }
  }
  await chrome.storage.local.remove(GRID_WINDOWS_KEY);
  return { success: true, closed, message: `Closed ${closed} camera window(s)` };
}

// Listen for all messages
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'launchGrid') {
    launchOrAlignGrid().then(sendResponse);
    return true; // Indicates asynchronous response
  } else if (request.action === 'closeGrid') {
    closeGridWindows().then(sendResponse);
    return true; // Indicates asynchronous response
  } else if (request.action === 'refreshPage') {
    if (refreshConfig.enabled) {
      // Refresh the tab that sent the message
      chrome.tabs.reload(sender.tab.id, () => {
        sendResponse({ success: true, message: 'Page refresh initiated' });
      });
      return true; // Indicates asynchronous response
    } else {
      sendResponse({ success: false, message: 'Auto-refresh is disabled' });
    }
  } else if (request.action === 'errorDetected') {
    // Show red badge when error is detected
    showErrorBadge();
    resetBadge();
    sendResponse({ success: true });
  } else if (request.action === 'toggleAutoRefresh') {
    refreshConfig.enabled = request.enabled;
    chrome.storage.local.set({ refreshConfig }, () => {
      updateBadge();
      sendResponse({ success: true, enabled: refreshConfig.enabled });
    });
    return true; // Indicates asynchronous response
  } else if (request.action === 'getConfig') {
    sendResponse(refreshConfig);
  } else if (request.action === 'updateConfig') {
    refreshConfig = request.config;
    chrome.storage.local.set({ refreshConfig }, () => {
      updateBadge();
      sendResponse({ success: true, config: refreshConfig });
    });
    return true; // Indicates asynchronous response
  } else if (request.action === 'getWhitelist') {
    sendResponse({ whitelist: whitelist });
  } else if (request.action === 'updateWhitelist') {
    whitelist = request.whitelist;
    chrome.storage.local.set({ whitelist }, () => {
      sendResponse({ success: true, whitelist: whitelist });
    });
    return true; // Indicates asynchronous response
  }
});
