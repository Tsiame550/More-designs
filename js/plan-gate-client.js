/** plan-gate-client.js — Client-side plan feature checks */
const PlanGate = (/** Initialize the plan gate client module in its private scope. */ function () {
  let _cache = null;

  /** Load the supplied value. Returns cache. Performs a network request. */
  async function load() {
    if (_cache) return _cache;
    const token = localStorage.getItem('more_api_token');
    if (!token) return { plan: 'free', feature_flags: { ai: false, version_history: false } };
    const base = window._more_API_BASE || (location.hostname === 'localhost' ? 'http://localhost:3001' : location.origin);
    const r = await fetch(base + '/billing/summary', { headers: { Authorization: 'Bearer ' + token } });
    if (!r.ok) return { plan: 'free', feature_flags: {} };
    _cache = await r.json();
    return _cache;
  }

  let _aiReady = null;

  /** Compute free ai ready. Returns ai ready. Performs a network request. */
  async function freeAiReady() {
    if (_aiReady !== null) return _aiReady;
    try {
      const base = window._more_API_BASE || (location.hostname === 'localhost' || location.hostname === '127.0.0.1'
        ? (location.origin || 'http://localhost:3001')
        : location.origin);
      const r = await fetch(base + '/ai/status', { credentials: 'include' });
      const data = await r.json();
      // Gemini / Groq / Cloudflare free tiers unlock AI for testing without Pro.
      _aiReady = !!(data && data.configured && (data.freeAccess === true
        || ['gemini', 'groq', 'cloudflare'].indexOf(data.provider) >= 0));
    } catch (_) {
      _aiReady = false;
    }
    return _aiReady;
  }

  /** Check whether. */
  async function can(feature) {
    const s = await load();
    if (s.billing_disabled) return true;
    if (feature === 'ai' && await freeAiReady()) return true;
    return !!(s.feature_flags && s.feature_flags[feature]);
  }

  /** Require feature and on denied. */
  async function require(feature, onDenied) {
    const ok = await can(feature);
    if (!ok) {
      const msg = feature === 'ai' ? 'AI assistant requires Pro or Team.'
        : feature === 'react_export' ? 'React export requires Pro or Team.'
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
