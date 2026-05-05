// Content script that runs on all webpages
// Detects "Connection Lost" error messages and triggers a refresh

function detectConnectionLostError() {
  // Get all text content from the page
  const pageText = document.body.innerText.toLowerCase();
  
  // Check for various "Connection Lost" error indicators
  const errorPatterns = [
    'connection lost',
    'we are unable to reach your camera',
    'unable to connect',
    'connection failed',
    'network error',
    'connection refused',
    'connection timeout'
  ];
  
  // Check if any error pattern is found
  for (const pattern of errorPatterns) {
    if (pageText.includes(pattern)) {
      return true;
    }
  }
  
  // Also check for the specific modal/dialog with the error message
  const allElements = document.querySelectorAll('*');
  for (const element of allElements) {
    const text = element.innerText?.toLowerCase() || '';
    if (text.includes('connection lost') && text.includes('we are unable to reach')) {
      return true;
    }
  }
  
  return false;
}

function isUrlWhitelisted() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ action: 'getWhitelist' }, (result) => {
      const whitelist = result?.whitelist || [];
      
      // If whitelist is empty, allow all URLs
      if (whitelist.length === 0) {
        resolve(true);
        return;
      }

      // Check if current URL matches any whitelisted domain
      const currentUrl = new URL(window.location.href);
      const currentDomain = currentUrl.hostname.toLowerCase();
      
      for (const domain of whitelist) {
        // Exact match or subdomain match
        if (currentDomain === domain || currentDomain.endsWith('.' + domain)) {
          resolve(true);
          return;
        }
      }
      
      resolve(false);
    });
  });
}

let isRefreshing = false;

function attemptRefresh() {
  if (isRefreshing) return;
  isRefreshing = true;

  // Check if current URL is in whitelist
  isUrlWhitelisted().then((isWhitelisted) => {
    if (!isWhitelisted) {
      console.log('Current URL not in whitelist - skipping refresh');
      isRefreshing = false;
      return;
    }

    // Try to find and click a Reconnect button first
    const buttons = Array.from(document.querySelectorAll('button, a, div[role="button"], span[role="button"]'));
    const reconnectBtn = buttons.find(btn => btn.innerText && btn.innerText.toLowerCase().trim() === 'reconnect');
    
    if (reconnectBtn) {
      console.log('Found Reconnect button, clicking it instead of refreshing page');
      reconnectBtn.click();
      
      // Reset flag after some time in case the reconnection fails
      setTimeout(() => {
        isRefreshing = false;
      }, 5000);
      return;
    }

    // Send message to background script to handle refresh
    chrome.runtime.sendMessage({
      action: 'refreshPage',
      url: window.location.href
    }, (response) => {
      if (response?.success) {
        console.log('Page refresh initiated by Connection Lost Auto Refresh extension');
      } else {
        isRefreshing = false;
      }
    });
  });
}

// Initial check when page loads
window.addEventListener('load', () => {
  setTimeout(() => {
    if (detectConnectionLostError()) {
      console.log('Connection Lost error detected - initiating refresh');
      attemptRefresh();
    }
  }, 1000); // Wait 1 second for page content to fully load
});

// Also monitor for dynamic content changes (in case error appears after load)
const observerConfig = {
  childList: true,
  subtree: true,
  characterData: true
};

const observer = new MutationObserver(() => {
  if (detectConnectionLostError()) {
    console.log('Connection Lost error detected via mutation observer - initiating refresh');
    attemptRefresh();
  }
});

observer.observe(document.body, observerConfig);

// Listen for refresh requests from the popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'forceRefresh') {
    window.location.reload();
    sendResponse({ success: true });
  } else if (request.action === 'checkError') {
    sendResponse({ hasError: detectConnectionLostError() });
  }
});
