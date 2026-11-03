/**
 * lazy-loader.js — Defer heavy optional modules until first use.
 */
const LazyLoader = (() => {
  const _cache = new Map();
  // One bust token per full page load so AI fixes are not stuck behind a cached script.
  const _assetV = String(Date.now());

  function loadScript(src) {
    const bare = String(src || '').split('?')[0];
    const url = bare + (bare.indexOf('?') >= 0 ? '&' : '?') + 'v=' + _assetV;
    if (_cache.has(bare)) return _cache.get(bare);
    const p = new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[data-lazy-src="${bare}"]`);
      if (existing) {
        existing.addEventListener('load', () => resolve());
        existing.addEventListener('error', () => reject(new Error(`Failed to load ${bare}`)));
        return;
      }
      const s = document.createElement('script');
      s.src = url;
      s.async = true;
      s.dataset.lazySrc = bare;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error(`Failed to load ${bare}`));
      document.head.appendChild(s);
    });
    _cache.set(bare, p);
    return p;
  }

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
