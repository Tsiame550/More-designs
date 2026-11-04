/**
 * analytics-client.js — Fire-and-forget event tracking for more frontend.
 */
const moreAnalytics = (/** Initialize the analytics client module in its private scope. */ () => {
  /** Resolve the API base URL used by this module’s requests. Returns the value selected by the condition. */
  function apiBase() {
    const h = window.location.hostname;
    if (h === 'localhost' || h === '127.0.0.1') return 'http://localhost:3001';
    const m = document.querySelector('meta[name="more-api"]');
    return m ? m.content.replace(/\/$/, '') : 'http://localhost:3001';
  }

  /** Track event and payload. Performs a network request. */
  function track(event, payload) {
    const headers = { 'Content-Type': 'application/json' };
    const token = localStorage.getItem('more_api_token');
    if (token) headers.Authorization = 'Bearer ' + token;
    fetch(apiBase() + '/analytics/track', {
      method: 'POST',
      headers,
      body: JSON.stringify({ event, payload: payload || {} }),
      keepalive: true,
    }).catch(/** Ignore this rejected optional operation. */ () => {});
  }

  return { track };
})();

if (typeof window !== 'undefined') window.moreAnalytics = moreAnalytics;
