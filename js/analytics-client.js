/**
 * analytics-client.js — Fire-and-forget event tracking for more frontend.
 */
const moreAnalytics = (() => {
  function apiBase() {
    const h = window.location.hostname;
    if (h === 'localhost' || h === '127.0.0.1') return 'http://localhost:3001';
    const m = document.querySelector('meta[name="more-api"]');
    return m ? m.content.replace(/\/$/, '') : 'http://localhost:3001';
  }

  function track(event, payload) {
    const headers = { 'Content-Type': 'application/json' };
    const token = localStorage.getItem('more_api_token');
    if (token) headers.Authorization = 'Bearer ' + token;
    fetch(apiBase() + '/analytics/track', {
      method: 'POST',
      headers,
      body: JSON.stringify({ event, payload: payload || {} }),
      keepalive: true,
    }).catch(() => {});
  }

  return { track };
})();

if (typeof window !== 'undefined') window.moreAnalytics = moreAnalytics;
