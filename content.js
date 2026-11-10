// == MyDlink Auto Refresh Content Script ==

(function () {
  'use strict';

  const CHECK_INTERVAL_MS = 10000; // Check every 10 seconds
  const COOLDOWN_SECONDS = 30;     // Wait 30 seconds after load/refresh before triggering again

  // Disconnect indicators displayed on MyDlink camera panels
  const ERROR_PHRASES = [
    'not connected',
    'connection lost',
    'failed to connect',
    'timeout'
  ];

  console.log('[MyDlink AutoRefresh] Monitoring active on:', window.location.href);

  function checkForDisconnect() {
    const now = Date.now();
    const lastRefresh = parseInt(sessionStorage.getItem('last_mydlink_refresh') || '0', 10);

    // Cooldown check
    if (now - lastRefresh < COOLDOWN_SECONDS * 1000) {
      return;
    }

    if (!document.body) return;

    const pageText = document.body.innerText ? document.body.innerText.toLowerCase() : '';

    // Check if any error phrase is visible on the page
    const matchedPhrase = ERROR_PHRASES.find(phrase => pageText.includes(phrase));

    if (matchedPhrase) {
      console.warn(`[MyDlink AutoRefresh] Detected "${matchedPhrase}". Refreshing page in 3 seconds...`);
      sessionStorage.setItem('last_mydlink_refresh', Date.now().toString());

      setTimeout(() => {
        window.location.reload();
      }, 3000);
    }
  }

  // Check every 10 seconds
  setInterval(checkForDisconnect, CHECK_INTERVAL_MS);
})();
