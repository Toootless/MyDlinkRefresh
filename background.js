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
});

// Listen for all messages
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'refreshPage') {
    if (refreshConfig.enabled) {
      // Refresh the tab that sent the message
      chrome.tabs.reload(sender.tab.id, () => {
        sendResponse({ success: true, message: 'Page refresh initiated' });
      });
      return true; // Indicates asynchronous response
    } else {
      sendResponse({ success: false, message: 'Auto-refresh is disabled' });
    }
  } else if (request.action === 'toggleAutoRefresh') {
    refreshConfig.enabled = request.enabled;
    chrome.storage.local.set({ refreshConfig }, () => {
      sendResponse({ success: true, enabled: refreshConfig.enabled });
    });
    return true; // Indicates asynchronous response
  } else if (request.action === 'getConfig') {
    sendResponse(refreshConfig);
  } else if (request.action === 'updateConfig') {
    refreshConfig = request.config;
    chrome.storage.local.set({ refreshConfig }, () => {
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
