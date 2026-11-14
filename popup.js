// Popup script for the Chrome extension UI

const toggleBtn = document.getElementById('toggleBtn');
const refreshNowBtn = document.getElementById('refreshNowBtn');
const checkErrorBtn = document.getElementById('checkErrorBtn');
const saveSettingsBtn = document.getElementById('saveSettingsBtn');
const statusText = document.getElementById('statusText');
const statusIndicator = document.getElementById('statusIndicator');
const retryDelayInput = document.getElementById('retryDelay');
const maxRetriesInput = document.getElementById('maxRetries');

let currentConfig = {};
let whitelist = [];

// Load initial state
document.addEventListener('DOMContentLoaded', () => {
  loadConfig();
  loadWhitelist();

  const auto = new URLSearchParams(window.location.search).get('auto');
  if (auto === 'launch') {
    triggerLaunchGrid();
    setTimeout(() => window.close(), 1500);
  } else if (auto === 'close') {
    gridStatus.textContent = 'Closing camera grid...';
    chrome.runtime.sendMessage({ action: 'closeGrid' }, () => {
      window.close();
    });
  }
});

function loadConfig() {
  chrome.runtime.sendMessage({ action: 'getConfig' }, (config) => {
    currentConfig = config;
    updateUI();
  });
}

function updateUI() {
  if (currentConfig.enabled) {
    toggleBtn.textContent = 'Disable Auto Refresh';
    toggleBtn.classList.add('active');
    statusIndicator.classList.add('active');
    statusText.textContent = 'Status: ENABLED';
  } else {
    toggleBtn.textContent = 'Enable Auto Refresh';
    toggleBtn.classList.remove('active');
    statusIndicator.classList.remove('active');
    statusText.textContent = 'Status: DISABLED';
  }

  retryDelayInput.value = currentConfig.retryDelay || 3000;
  maxRetriesInput.value = currentConfig.maxRetries || 5;
}

toggleBtn.addEventListener('click', () => {
  const newState = !currentConfig.enabled;
  chrome.runtime.sendMessage(
    { action: 'toggleAutoRefresh', enabled: newState },
    (response) => {
      if (response.success) {
        currentConfig.enabled = newState;
        updateUI();
      }
    }
  );
});

refreshNowBtn.addEventListener('click', () => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs.length > 0) {
      chrome.tabs.reload(tabs[0].id);
    }
  });
});

checkErrorBtn.addEventListener('click', () => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs.length > 0) {
      chrome.tabs.sendMessage(
        tabs[0].id,
        { action: 'checkError' },
        (response) => {
          if (response?.hasError) {
            alert('Connection Lost error detected on this page!');
          } else {
            alert('No Connection Lost error found on this page.');
          }
        }
      );
    }
  });
});

saveSettingsBtn.addEventListener('click', () => {
  const newConfig = {
    ...currentConfig,
    retryDelay: parseInt(retryDelayInput.value),
    maxRetries: parseInt(maxRetriesInput.value)
  };

  chrome.runtime.sendMessage(
    { action: 'updateConfig', config: newConfig },
    (response) => {
      if (response.success) {
        currentConfig = newConfig;
        alert('Settings saved successfully!');
      }
    }
  );
});

// Whitelist management
const addDomainBtn = document.getElementById('addDomainBtn');
const domainInput = document.getElementById('domainInput');
const whitelistContainer = document.getElementById('whitelistContainer');

function loadWhitelist() {
  chrome.runtime.sendMessage({ action: 'getWhitelist' }, (result) => {
    whitelist = result?.whitelist || [];
    renderWhitelist();
  });
}

function renderWhitelist() {
  whitelistContainer.innerHTML = '';
  if (whitelist.length === 0) {
    whitelistContainer.innerHTML = '<p style="color: #999; font-size: 12px; text-align: center; padding: 10px;">No domains added - extension will work on all sites</p>';
    return;
  }

  whitelist.forEach((domain, index) => {
    const item = document.createElement('div');
    item.className = 'whitelist-item';
    item.innerHTML = `
      <span class="whitelist-item-text">${domain}</span>
      <button class="remove-domain-btn" data-index="${index}">Remove</button>
    `;
    whitelistContainer.appendChild(item);
  });

  // Add event listeners for remove buttons
  document.querySelectorAll('.remove-domain-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const index = parseInt(e.target.dataset.index);
      removeDomain(index);
    });
  });
}

function addDomain() {
  const domain = domainInput.value.trim().toLowerCase();
  if (!domain) {
    alert('Please enter a domain');
    return;
  }

  if (whitelist.includes(domain)) {
    alert('Domain already in whitelist');
    return;
  }

  whitelist.push(domain);
  saveWhitelist();
  domainInput.value = '';
  domainInput.focus();
}

function removeDomain(index) {
  whitelist.splice(index, 1);
  saveWhitelist();
}

function saveWhitelist() {
  chrome.runtime.sendMessage(
    { action: 'updateWhitelist', whitelist: whitelist },
    (response) => {
      if (response.success) {
        renderWhitelist();
      }
    }
  );
}

addDomainBtn.addEventListener('click', addDomain);
domainInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    addDomain();
  }
});


// 8-Cam grid launcher (Samsung TV -> secondary -> single screen routing lives in background.js)
const launchGridBtn = document.getElementById('launchGridBtn');
const gridStatus = document.getElementById('gridStatus');

function triggerLaunchGrid() {
  launchGridBtn.disabled = true;
  gridStatus.textContent = 'Opening grid (1.2 s between new windows)...';
  chrome.runtime.sendMessage({ action: 'launchGrid' }, (response) => {
    launchGridBtn.disabled = false;
    if (chrome.runtime.lastError) {
      gridStatus.textContent = `Error: ${chrome.runtime.lastError.message}`;
      return;
    }
    gridStatus.textContent = response?.message || 'No response from background worker';
  });
}

launchGridBtn.addEventListener('click', triggerLaunchGrid);
