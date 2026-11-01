/* megstudio-pdfx.js — Phase 6: PDF/X-intent export controls (client) */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function normalizePdfxDoc(doc) {
    if (!doc) return doc;
    if (!doc.pdfx) doc.pdfx = {};
    if (doc.pdfx.version == null) doc.pdfx.version = '1a';
    if (!doc.printExport) doc.printExport = {};
    return doc;
  }

  function enablePdfxIntent(doc, version) {
    normalizePdfxDoc(doc);
    doc.pdfx.version = version === '4' ? '4' : '1a';
    doc.printExport.pdfxIntent = true;
    doc.printExport.preset = doc.pdfx.version === '1a' ? 'pdfx1a' : (doc.printExport.preset || 'press');
    doc.printExport.marks = true;
    if (global.MegstudioColor && MegstudioColor.setPrintIntent) {
      MegstudioColor.setPrintIntent(doc, doc.printExport.iccProfile || 'fogra39');
    } else if (!doc.printExport.iccProfile) {
      doc.printExport.iccProfile = 'fogra39';
    }
    return doc.pdfx.version;
  }

  function openPdfxDesk(doc, ctx) {
    ctx = ctx || {};
    normalizePdfxDoc(doc);
    const report = doc.pdfx.lastReport;
    const overlay = global.document.createElement('div');
    overlay.className = 'meg-mag-overlay';
    const rows = report && report.issues
      ? report.issues.map(function (it) {
        return '<div class="meg-preflight-row meg-pf-' + esc(it.level) + '"><span class="meg-pf-level">' +
          esc(it.level) + '</span>' + esc(it.msg) + '</div>';
      }).join('')
      : '<div class="meg-preflight-ok">No server PDF/X report yet — export to generate one.</div>';

    overlay.innerHTML =
      '<div class="meg-mag-modal meg-preflight-modal">' +
      '<div class="meg-mag-head"><strong>PDF/X-intent (Phase 6)</strong>' +
      '<button type="button" class="meg-mag-close">×</button></div>' +
      '<p class="meg-onboard-lead">Embeds OutputIntent + XMP + ICC proxy into the PDF bytes. ' +
      'Honest label: <em>PDF/X-intent</em>, not Adobe Preflight-certified PDF/X. ' +
      'Shops should soft-proof with their FOGRA/GRACoL ICC.</p>' +
      '<div class="meg-nr-toolbar">' +
      '<button type="button" class="tb-btn' + (doc.pdfx.version !== '4' ? ' active' : '') + '" data-v="1a">PDF/X-1a intent</button>' +
      '<button type="button" class="tb-btn' + (doc.pdfx.version === '4' ? ' active' : '') + '" data-v="4">PDF/X-4 intent</button>' +
      '</div>' +
      '<div class="meg-preflight-body">' + rows + '</div>' +
      '<div class="meg-mag-actions">' +
      '<button type="button" class="tb-btn meg-mag-close-btn">Close</button>' +
      '<button type="button" class="tb-btn primary" id="pdfx-export">Export PDF/X-intent</button>' +
      '</div></div>';

    global.document.body.appendChild(overlay);
    function close() { overlay.remove(); }
    overlay.querySelectorAll('.meg-mag-close, .meg-mag-close-btn').forEach(function (b) {
      b.addEventListener('click', close);
    });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    overlay.querySelectorAll('[data-v]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        enablePdfxIntent(doc, btn.getAttribute('data-v'));
        if (ctx.commit) ctx.commit();
        close();
        openPdfxDesk(doc, ctx);
      });
    });
    overlay.querySelector('#pdfx-export').addEventListener('click', function () {
      enablePdfxIntent(doc, doc.pdfx.version);
      if (ctx.commit) ctx.commit();
      close();
      if (ctx.downloadPdfx) ctx.downloadPdfx(doc.pdfx.version);
    });
  }

  function pdfxTools() {
    return [
      {
        id: 'pdfx-desk',
        label: 'PDF/X-intent…',
        category: 'Print',
        desc: 'Phase 6: OutputIntent + XMP + ICC proxy in PDF bytes.',
        run: function (ctx) { openPdfxDesk(ctx.doc, ctx); },
      },
      {
        id: 'pdfx-enable-1a',
        label: 'Enable PDF/X-1a intent',
        category: 'Print',
        desc: 'Flag exports for PDF/X-1a-intent post-process.',
        run: function (ctx) {
          enablePdfxIntent(ctx.doc, '1a');
          ctx.commit();
          ctx.toast('PDF/X-1a intent on');
        },
      },
      {
        id: 'pdfx-export',
        label: 'Export PDF/X-intent',
        category: 'Print',
        desc: 'Download server PDF with Phase 6 post-process.',
        run: function (ctx) {
          if (ctx.downloadPdfx) ctx.downloadPdfx((ctx.doc.pdfx && ctx.doc.pdfx.version) || '1a');
        },
      },
    ];
  }

  global.MegstudioPdfx = {
    normalizePdfxDoc: normalizePdfxDoc,
    enablePdfxIntent: enablePdfxIntent,
    openPdfxDesk: openPdfxDesk,
    pdfxTools: pdfxTools,
  };
})(typeof window !== 'undefined' ? window : globalThis);
