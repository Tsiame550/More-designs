/* press-config.js — runtime config for more Press (reader SaaS) */
(function (global) {
  'use strict';

  function detectApiBase() {
    if (global._PRESS_API_BASE) return String(global._PRESS_API_BASE).replace(/\/$/, '');
    if (global._more_API_BASE) return String(global._more_API_BASE).replace(/\/$/, '');
    const meta = document.querySelector('meta[name="press-api"]');
    if (meta && meta.content) return meta.content.replace(/\/$/, '');
    if (location.origin && location.protocol !== 'file:') return location.origin;
    return 'http://localhost:3001';
  }

  global.PressConfig = {
    apiBase: detectApiBase(),
    pressBase: function () {
      const base = (global._PRESS_BASE || '/press').replace(/\/$/, '');
      return base;
    },
    publicationUrl: function (pubSlug) {
      return this.pressBase() + '/p/' + encodeURIComponent(pubSlug);
    },
    editionUrl: function (pubSlug, editionSlug) {
      return this.pressBase() + '/p/' + encodeURIComponent(pubSlug) + '/' + encodeURIComponent(editionSlug) + '/read';
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
