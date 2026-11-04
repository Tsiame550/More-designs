/**
 * lazy-loader.js — Defer heavy optional modules until first use.
 */
const LazyLoader = (/** Initialize the lazy loader module in its private scope. */ () => {
  const _cache = new Map();
  // One bust token per full page load so AI fixes are not stuck behind a cached script.
  const _assetV = String(Date.now());

  /** Load script. Returns p. */
  function loadScript(src) {
    const bare = String(src || '').split('?')[0];
    const url = bare + (bare.indexOf('?') >= 0 ? '&' : '?') + 'v=' + _assetV;
    if (_cache.has(bare)) return _cache.get(bare);
    const p = new Promise(/** Connect completion and rejection for the load script promise. */ (resolve, reject) => {
      const existing = document.querySelector(`script[data-lazy-src="${bare}"]`);
      if (existing) {
        existing.addEventListener('load', /** Handle load for existing; run resolve. */ () => resolve());
        existing.addEventListener('error', /** Handle error for existing; run reject and Error. */ () => reject(new Error(`Failed to load ${bare}`)));
        return;
      }
      const s = document.createElement('script');
      s.src = url;
      s.async = true;
      s.dataset.lazySrc = bare;
      s.onload = /** Compute s.onload. Returns the result of resolve. */ () => resolve();
      s.onerror = /** Compute s.onerror. Returns the result of reject. */ () => reject(new Error(`Failed to load ${bare}`));
      document.head.appendChild(s);
    });
    _cache.set(bare, p);
    return p;
  }

  /** Compute ai. Returns ai from globalThis. */
  async function ai() {
    if (typeof PlanGate !== 'undefined') {
      const ok = await PlanGate.require('ai');
      if (!ok) return null;
    }
    await loadScript('js/ai-design.js');
    await loadScript('js/ai-design-normalize.js');
    await loadScript('js/ai-design-ir.js');
    await loadScript('js/ai-canvas-agent.js');
    await loadScript('js/ai.js');
    if (typeof AI !== 'undefined' && !AI._lazyInited) {
      AI.init();
      AI._lazyInited = true;
    }
    return globalThis.AI;
  }

  /** Compute version history. Returns version history from globalThis. */
  async function versionHistory() {
    if (typeof PlanGate !== 'undefined') {
      const ok = await PlanGate.require('version_history');
      if (!ok) return null;
    }
    await loadScript('js/version-history.js');
    if (typeof VersionHistory !== 'undefined' && !VersionHistory._lazyInited) {
      VersionHistory.init?.();
      VersionHistory._lazyInited = true;
    }
    return globalThis.VersionHistory;
  }

  return { loadScript, ai, versionHistory };
})();

globalThis.LazyLoader = LazyLoader;
