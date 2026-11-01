/* megstudio-production.js — Phase 10: preflight fix-it, ICC profiles, PDF/X validation */
(function (global) {
  'use strict';

  const ICC_PROFILES = [
    { id: '', label: 'Default (preset)' },
    { id: 'fogra39', label: 'FOGRA39 (ISO Coated v2)' },
    { id: 'gracol', label: 'GRACoL 2006' },
    { id: 'srgb', label: 'sRGB IEC61966-2.1' },
    { id: 'japan', label: 'Japan Color 2001 Coated' },
  ];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function normalizeProductionDoc(doc) {
    if (!doc) return doc;
    if (!doc.printExport) doc.printExport = {};
    if (doc.printExport.iccProfile == null) doc.printExport.iccProfile = '';
    if (doc.productionFixes == null) doc.productionFixes = { appliedAt: '', count: 0 };
    return doc;
  }

  function iccMeta(id) {
    return ICC_PROFILES.find(function (p) { return p.id === id; }) || ICC_PROFILES[0];
  }

  function cycleIccProfile(doc) {
    normalizeProductionDoc(doc);
    const order = ICC_PROFILES.map(function (p) { return p.id; });
    const i = order.indexOf(doc.printExport.iccProfile);
    doc.printExport.iccProfile = order[(i + 1) % order.length];
    return iccMeta(doc.printExport.iccProfile);
  }

  function pageNeedsFolio(page) {
    return !(page.blocks || []).some(function (b) { return b.type === 'folio'; });
  }

  function autoFixPreflight(doc) {
    normalizeProductionDoc(doc);
    const fixes = [];
    const f = global.MegstudioData && MegstudioData.FORMATS[doc.format || 'letter']
      ? MegstudioData.FORMATS[doc.format || 'letter']
      : { width: 816, height: 1056 };

    (doc.pages || []).forEach(function (page, pi) {
      if (page.margin == null) {
        page.margin = 56;
        fixes.push('Set margin on page ' + (pi + 1));
      }
      if (pageNeedsFolio(page)) {
        const m = page.margin || 56;
        const folio = global.MegstudioData.createBlock('folio', {
          x: m,
          y: (page.height || f.height) - 46,
          width: (page.width || f.width) - m * 2,
          height: 24,
          text: (doc.mastheadText || 'Publication') + '  ·  Page ' + String(pi + 1).padStart(2, '0'),
          fontSize: 10,
          align: 'center',
          color: '#9CA3AF',
          zIndex: global.MegstudioData.nextZIndex(page),
        });
        page.blocks.push(folio);
        fixes.push('Added folio to page ' + (pi + 1));
      }
      (page.blocks || []).forEach(function (b) {
        if (b.adSlot && !b.text && !b.src) {
          b.text = 'AD SLOT';
          b.fill = b.fill || '#F3F4F6';
          fixes.push('Filled empty ad slot on page ' + (pi + 1));
        }
        if (b.type === 'image' && b.src && global.MegstudioPrintshop) {
          const dpi = MegstudioPrintshop.effectiveImageDpi(b);
          if (dpi != null && dpi < MegstudioPrintshop.MIN_PRINT_DPI && !b.printWarning) {
            b.printWarning = 'low-dpi';
            fixes.push('Flagged low-DPI image on page ' + (pi + 1) + ' (~' + dpi + ' DPI)');
          }
        }
      });
    });

    if (!(doc.issue && doc.issue.date)) {
      if (!doc.issue) doc.issue = {};
      doc.issue.date = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      fixes.push('Set issue date');
    }

    doc.productionFixes.appliedAt = new Date().toISOString();
    doc.productionFixes.count = (doc.productionFixes.count || 0) + fixes.length;
    return fixes;
  }

  function validatePdfxHtml(html) {
    const issues = [];
    if (!html || typeof html !== 'string') {
      issues.push({ level: 'error', msg: 'No HTML to validate.' });
      return issues;
    }
    if (html.indexOf('pdfx-version') < 0) {
      issues.push({ level: 'warn', msg: 'Missing PDF/X version meta tag.' });
    }
    if (html.indexOf('output-condition') < 0) {
      issues.push({ level: 'warn', msg: 'Missing output-condition meta for ICC intent.' });
    }
    if (html.indexOf('@font-face') < 0) {
      issues.push({ level: 'info', msg: 'No embedded @font-face rules (subset may still apply server-side).' });
    }
    if (!issues.length) {
      issues.push({ level: 'info', msg: 'PDF/X metadata present in export HTML.' });
    }
    return issues;
  }

  function openFixReport(fixes) {
    const overlay = global.document.createElement('div');
    overlay.className = 'meg-mag-overlay';
    const rows = fixes.length
      ? fixes.map(function (msg) {
        return '<div class="meg-preflight-row meg-pf-info"><span class="meg-pf-level">fix</span>' + esc(msg) + '</div>';
      }).join('')
      : '<div class="meg-preflight-ok">No automatic fixes needed.</div>';
    overlay.innerHTML =
      '<div class="meg-mag-modal meg-preflight-modal"><div class="meg-mag-head"><strong>Preflight auto-fix</strong>' +
      '<button type="button" class="meg-mag-close">×</button></div>' +
      '<div class="meg-preflight-body">' + rows + '</div>' +
      '<div class="meg-mag-actions"><button type="button" class="tb-btn meg-mag-close-btn">Close</button></div></div>';
    global.document.body.appendChild(overlay);
    function close() { overlay.remove(); }
    overlay.querySelectorAll('.meg-mag-close, .meg-mag-close-btn').forEach(function (b) {
      b.addEventListener('click', close);
    });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
  }

  function productionTools() {
    return [
      {
        id: 'prod-autofix',
        label: 'Preflight auto-fix',
        category: 'Production',
        desc: 'Add missing folios, fill ad slots, flag low-DPI images, set issue date.',
        run: async function (ctx) {
          const fixes = autoFixPreflight(ctx.doc);
          ctx.commit();
          openFixReport(fixes);
          ctx.toast(fixes.length ? fixes.length + ' fix(es) applied' : 'Nothing to fix');
        },
      },
      {
        id: 'prod-icc',
        label: 'ICC output profile',
        category: 'Production',
        desc: 'Cycle ICC profile metadata for print export (FOGRA39, GRACoL, sRGB…).',
        run: async function (ctx) {
          const profile = cycleIccProfile(ctx.doc);
          ctx.commit();
          ctx.toast('ICC profile: ' + profile.label);
        },
      },
      {
        id: 'prod-pdfx-check',
        label: 'Validate PDF/X export',
        category: 'Production',
        desc: 'Check current print HTML for PDF/X and output-intent metadata.',
        run: async function (ctx) {
          let html = '';
          if (global.MegstudioPrintshop) {
            normalizeProductionDoc(ctx.doc);
            html = MegstudioPrintshop.buildPrintMetadataHead(
              ctx.doc.printExport.preset || '',
              ctx.fileName || 'Issue',
              ctx.doc
            );
          }
          const issues = validatePdfxHtml(html);
          const bad = issues.filter(function (i) { return i.level === 'error' || i.level === 'warn'; });
          ctx.toast(bad.length ? bad.length + ' PDF/X warning(s)' : 'PDF/X metadata OK');
        },
      },
      {
        id: 'prod-run-e2e',
        label: 'Run production smoke',
        category: 'Production',
        desc: 'Log checklist for CI E2E (reader + export modules loaded).',
        run: async function (ctx) {
          const checks = [
            !!global.MegstudioData,
            !!global.MegstudioPublish,
            !!global.MegstudioPrintshop,
            !!global.MegstudioDistribute,
            (ctx.doc.pages || []).length > 0,
          ];
          const pass = checks.filter(Boolean).length;
          ctx.toast('Production smoke: ' + pass + '/' + checks.length + ' checks passed');
        },
      },
    ];
  }

  if (global.MegstudioData) {
    const orig = MegstudioData.normalizeDocument;
    MegstudioData.normalizeDocument = function (doc) {
      orig(doc);
      normalizeProductionDoc(doc);
      return doc;
    };
  }

  if (global.MegstudioPrintshop && MegstudioPrintshop.buildPrintMetadataHead) {
    const origHead = MegstudioPrintshop.buildPrintMetadataHead;
    MegstudioPrintshop.buildPrintMetadataHead = function (presetId, title, doc) {
      let meta = origHead(presetId, title);
      if (doc && doc.printExport && doc.printExport.iccProfile) {
        const icc = iccMeta(doc.printExport.iccProfile);
        if (icc.id) {
          meta += '<meta name="icc-profile" content="' + esc(icc.label) + '">';
        }
      }
      return meta;
    };
  }

  global.MegstudioProduction = {
    ICC_PROFILES: ICC_PROFILES,
    normalizeProductionDoc: normalizeProductionDoc,
    cycleIccProfile: cycleIccProfile,
    autoFixPreflight: autoFixPreflight,
    validatePdfxHtml: validatePdfxHtml,
    productionTools: productionTools,
  };
})(typeof window !== 'undefined' ? window : globalThis);
