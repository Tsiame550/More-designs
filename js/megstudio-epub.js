/* megstudio-epub.js — True EPUB export (server + client fallback) */
(function (global) {
  'use strict';

  const API = (function () {
    const h = window.location.hostname;
    if (h === 'localhost' || h === '127.0.0.1') return 'http://localhost:3001';
    const m = document.querySelector('meta[name="more-api"]');
    return m ? m.content : 'http://localhost:3001';
  })();

  function getFileId() {
    const m = location.hash.match(/file=([^&]+)/);
    return m ? m[1] : null;
  }

  async function downloadEpub(doc, title) {
    const fileId = getFileId();
    const token = localStorage.getItem('more_api_token') || '';
    if (fileId && token) {
      try {
        const r = await fetch(API + '/files/' + fileId + '/export/epub', {
          headers: { Authorization: 'Bearer ' + token },
        });
        if (r.ok) {
          const blob = await r.blob();
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = (title || 'edition').replace(/[^\w\-]+/g, '-').toLowerCase() + '.epub';
          a.click();
          URL.revokeObjectURL(a.href);
          return;
        }
      } catch (_) { /* fallback */ }
    }
    if (global.MegstudioExport && MegstudioExport.buildEpubHtml) {
      const html = MegstudioExport.buildEpubHtml(doc, title);
      const blob = new Blob([html], { type: 'application/xhtml+xml;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = (title || 'edition').replace(/[^\w\-]+/g, '-').toLowerCase() + '-digital.html';
      a.click();
      URL.revokeObjectURL(a.href);
    }
  }

  global.MegstudioEpub = { downloadEpub: downloadEpub };
})(typeof window !== 'undefined' ? window : globalThis);
