/** plan-gate-client.js — Client-side plan feature checks */
const PlanGate = (/** Initialize the plan gate client module in its private scope. */ function () {
  let _cache = null;

  /** Load the supplied value. Returns cache. Performs a network request. */
  async function load() {
    if (_cache) return _cache;
    const token = localStorage.getItem('more_api_token');
    if (!token) return { plan: 'free', feature_flags: { version_history: false } };
    const base = window._more_API_BASE || (location.hostname === 'localhost' ? 'http://localhost:3001' : location.origin);
    const r = await fetch(base + '/billing/summary', { headers: { Authorization: 'Bearer ' + token } });
    if (!r.ok) return { plan: 'free', feature_flags: {} };
    _cache = await r.json();
    return _cache;
  }

  /** Check whether. */
  async function can(feature) {
    const s = await load();
    if (s.billing_disabled) return true;
    return !!(s.feature_flags && s.feature_flags[feature]);
  }

  /** Require feature and on denied. */
  async function require(feature, onDenied) {
    const ok = await can(feature);
    if (!ok) {
      const msg = feature === 'react_export' ? 'React export requires Pro or Team.'
        : feature === 'version_history' ? 'Version history requires Pro or Team.'
        : feature === 'external_deploy' ? 'External deploy (Vercel, Netlify, etc.) requires Pro or Team.'
        : 'This feature requires a paid plan.';
      if (typeof UI !== 'undefined' && UI.showToast) UI.showToast(msg);
      else await MoreDialog.alert(msg);
      onDenied?.();
      return false;
    }
    return true;
  }

  /** Compute invalidate. */
  function invalidate() { _cache = null; }

  return { load, can, require, invalidate };
})();

globalThis.PlanGate = PlanGate;
