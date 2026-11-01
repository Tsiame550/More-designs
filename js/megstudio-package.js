/* megstudio-package.js — Phase 4: imposition packaging, shop presets, press ZIP */
(function (global) {
  'use strict';

  const SHOP_PRESETS = [
    {
      id: 'digital-short',
      label: 'Digital short run',
      impose: '',
      preset: 'pdfx1a',
      icc: 'fogra39',
      creep: 0,
      spineMm: 0,
      coverWrap: false,
      notes: 'Single-page PDF/X-1a with marks; no booklet creep.',
    },
    {
      id: 'saddle-stitch',
      label: 'Saddle-stitch booklet',
      impose: 'booklet',
      preset: 'pdfx1a',
      icc: 'fogra39',
      creep: 1.2,
      spineMm: 0,
      coverWrap: true,
      notes: '4-page signatures, creep, cover wrap noted.',
    },
    {
      id: 'sheet-2up',
      label: 'Sheetfed 2-up',
      impose: '2up',
      preset: 'press',
      icc: 'gracol',
      creep: 0,
      spineMm: 0,
      coverWrap: false,
      notes: 'Facing pages on press sheet with crop marks.',
    },
    {
      id: 'perfect-bound',
      label: 'Perfect-bound / spine',
      impose: '',
      preset: 'pdfx1a',
      icc: 'fogra39',
      creep: 0,
      spineMm: 6,
      coverWrap: true,
      notes: 'Single pages + spine width for cover wrap.',
    },
  ];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function normalizePackageDoc(doc) {
    if (!doc) return doc;
    if (!doc.pressPackage) doc.pressPackage = {};
    const p = doc.pressPackage;
    if (p.shopId == null) p.shopId = 'digital-short';
    if (p.impose == null) p.impose = '';
    if (p.creep == null) p.creep = 0;
    if (p.spineMm == null) p.spineMm = 0;
    if (p.coverWrap == null) p.coverWrap = false;
    if (!doc.printExport) doc.printExport = {};
    return doc;
  }

  function shopMeta(id) {
    return SHOP_PRESETS.find(function (s) { return s.id === id; }) || SHOP_PRESETS[0];
  }

  function applyShopPreset(doc, shopId) {
    normalizePackageDoc(doc);
    const shop = shopMeta(shopId);
    doc.pressPackage.shopId = shop.id;
    doc.pressPackage.impose = shop.impose;
    doc.pressPackage.creep = shop.creep;
    doc.pressPackage.spineMm = shop.spineMm;
    doc.pressPackage.coverWrap = shop.coverWrap;
    doc.printExport.impose = shop.impose;
    doc.printExport.preset = shop.preset;
    doc.printExport.marks = true;
    if (global.MegstudioColor && MegstudioColor.setPrintIntent) {
      MegstudioColor.setPrintIntent(doc, shop.icc);
    } else {
      doc.printExport.iccProfile = shop.icc;
    }
    return shop;
  }

  function buildClientTicket(doc, title) {
    normalizePackageDoc(doc);
    const shop = shopMeta(doc.pressPackage.shopId);
    const pages = doc.pages || [];
    const n = pages.length;
    const pad = doc.pressPackage.impose === 'booklet'
      ? Math.max(4, Math.ceil(Math.max(1, n) / 4) * 4)
      : n;
    return {
      format: 'more-job-ticket/1',
      phase: 4,
      job: { title: title || 'Untitled', pageCount: n },
      shop: { id: shop.id, label: shop.label, notes: shop.notes },
      imposition: {
        mode: doc.pressPackage.impose || 'single',
        creepPx: doc.pressPackage.creep,
        spineMm: doc.pressPackage.spineMm,
        coverWrap: !!doc.pressPackage.coverWrap,
        paddedCount: pad,
        signatureCount: doc.pressPackage.impose === 'booklet' ? pad / 4 : 1,
      },
      color: {
        preset: (doc.printExport && doc.printExport.preset) || '',
        iccProfile: (doc.printExport && doc.printExport.iccProfile) || '',
      },
      preflight: doc.preflight || {},
    };
  }

  function openPackageDesk(doc, ctx) {
    ctx = ctx || {};
    normalizePackageDoc(doc);
    const overlay = global.document.createElement('div');
    overlay.className = 'meg-mag-overlay';
    const shop = shopMeta(doc.pressPackage.shopId);
    const chips = SHOP_PRESETS.map(function (s) {
      const active = s.id === doc.pressPackage.shopId ? ' active' : '';
      return '<button type="button" class="meg-spot-chip' + active + '" data-shop="' + esc(s.id) + '">' +
        '<strong>' + esc(s.label) + '</strong><small>' + esc(s.notes) + '</small></button>';
    }).join('');
    const ticket = buildClientTicket(doc, ctx.fileName);

    overlay.innerHTML =
      '<div class="meg-mag-modal meg-pkg-modal">' +
      '<div class="meg-mag-head"><strong>Press package</strong>' +
      '<button type="button" class="meg-mag-close">×</button></div>' +
      '<p class="meg-onboard-lead">Phase 4 — shop preset, imposition, creep/spine, then download a ZIP handoff (PDF + job ticket).</p>' +
      '<div class="meg-spot-grid meg-pkg-shops">' + chips + '</div>' +
      '<div class="meg-nr-toolbar">' +
      '<label>Impose <select id="pkg-impose">' +
      '<option value=""' + (!doc.pressPackage.impose ? ' selected' : '') + '>Single</option>' +
      '<option value="2up"' + (doc.pressPackage.impose === '2up' ? ' selected' : '') + '>2-up</option>' +
      '<option value="booklet"' + (doc.pressPackage.impose === 'booklet' ? ' selected' : '') + '>Booklet</option>' +
      '</select></label>' +
      '<label>Creep (px) <input id="pkg-creep" type="number" min="0" step="0.1" value="' + esc(doc.pressPackage.creep) + '"/></label>' +
      '<label>Spine (mm) <input id="pkg-spine" type="number" min="0" step="0.5" value="' + esc(doc.pressPackage.spineMm) + '"/></label>' +
      '<label class="meg-pkg-check"><input id="pkg-wrap" type="checkbox"' + (doc.pressPackage.coverWrap ? ' checked' : '') + '/> Cover wrap</label>' +
      '</div>' +
      '<div class="meg-preflight-body"><pre class="meg-pkg-ticket">' + esc(JSON.stringify(ticket, null, 2)) + '</pre></div>' +
      '<div class="meg-mag-actions">' +
      '<button type="button" class="tb-btn meg-mag-close-btn">Close</button>' +
      '<button type="button" class="tb-btn primary" id="pkg-download">Download press ZIP</button>' +
      '</div></div>';

    global.document.body.appendChild(overlay);
    function close() { overlay.remove(); }
    function syncFields() {
      doc.pressPackage.impose = overlay.querySelector('#pkg-impose').value;
      doc.pressPackage.creep = parseFloat(overlay.querySelector('#pkg-creep').value) || 0;
      doc.pressPackage.spineMm = parseFloat(overlay.querySelector('#pkg-spine').value) || 0;
      doc.pressPackage.coverWrap = !!overlay.querySelector('#pkg-wrap').checked;
      if (!doc.printExport) doc.printExport = {};
      doc.printExport.impose = doc.pressPackage.impose;
      doc.printExport.marks = true;
      const pre = overlay.querySelector('.meg-pkg-ticket');
      if (pre) pre.textContent = JSON.stringify(buildClientTicket(doc, ctx.fileName), null, 2);
      if (ctx.commit) ctx.commit();
    }

    overlay.querySelectorAll('.meg-mag-close, .meg-mag-close-btn').forEach(function (b) {
      b.addEventListener('click', close);
    });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    overlay.querySelectorAll('[data-shop]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyShopPreset(doc, btn.getAttribute('data-shop'));
        if (ctx.commit) ctx.commit();
        close();
        openPackageDesk(doc, ctx);
      });
    });
    ['#pkg-impose', '#pkg-creep', '#pkg-spine', '#pkg-wrap'].forEach(function (sel) {
      const el = overlay.querySelector(sel);
      if (el) el.addEventListener('change', syncFields);
    });
    overlay.querySelector('#pkg-download').addEventListener('click', function () {
      syncFields();
      close();
      if (ctx.downloadPressPackage) ctx.downloadPressPackage();
      else if (global.MegstudioPackage && MegstudioPackage.downloadPressPackage) {
        MegstudioPackage.downloadPressPackage(ctx);
      }
    });
    return shop;
  }

  function packageTools() {
    return [
      {
        id: 'pkg-desk',
        label: 'Press package…',
        category: 'Print',
        desc: 'Phase 4: shop presets, creep/spine, download ZIP with job ticket.',
        run: function (ctx) {
          openPackageDesk(ctx.doc, ctx);
        },
      },
      {
        id: 'pkg-shop-cycle',
        label: 'Cycle printer shop preset',
        category: 'Print',
        desc: 'Digital → saddle-stitch → 2-up → perfect-bound.',
        run: function (ctx) {
          normalizePackageDoc(ctx.doc);
          const order = SHOP_PRESETS.map(function (s) { return s.id; });
          const i = order.indexOf(ctx.doc.pressPackage.shopId);
          const shop = applyShopPreset(ctx.doc, order[(i + 1) % order.length]);
          ctx.commit();
          ctx.toast('Shop: ' + shop.label);
        },
      },
      {
        id: 'pkg-download',
        label: 'Download press ZIP',
        category: 'Print',
        desc: 'ZIP with print.pdf, job-ticket.json, fonts/assets lists.',
        run: function (ctx) {
          if (ctx.downloadPressPackage) ctx.downloadPressPackage();
        },
      },
    ];
  }

  if (global.MegstudioData && MegstudioData.normalizeDocument) {
    const orig = MegstudioData.normalizeDocument;
    MegstudioData.normalizeDocument = function (doc) {
      orig(doc);
      normalizePackageDoc(doc);
      return doc;
    };
  }

  global.MegstudioPackage = {
    SHOP_PRESETS: SHOP_PRESETS,
    normalizePackageDoc: normalizePackageDoc,
    shopMeta: shopMeta,
    applyShopPreset: applyShopPreset,
    buildClientTicket: buildClientTicket,
    openPackageDesk: openPackageDesk,
    packageTools: packageTools,
  };
})(typeof window !== 'undefined' ? window : globalThis);
