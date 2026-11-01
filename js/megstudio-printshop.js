/* megstudio-printshop.js — Phase 8: true print shop (imposition export, PDF/X, DPI, spot colors) */
(function (global) {
  'use strict';

  const MIN_PRINT_DPI = 300;
  const SCREEN_PPI = 96;

  const PRINT_PRESETS = {
    '': { id: '', label: 'Standard', pdfx: '', outputIntent: '', profile: '' },
    pdfx1a: { id: 'pdfx1a', label: 'PDF/X-1a', pdfx: '1a', outputIntent: 'FOGRA39', profile: 'Coated FOGRA39 (ISO 12647-2:2004)' },
    press: { id: 'press', label: 'Commercial press', pdfx: '', outputIntent: 'GRACoL2006', profile: 'GRACoL Coated 2006' },
    screen: { id: 'screen', label: 'Screen PDF', pdfx: '', outputIntent: 'sRGB', profile: 'sRGB IEC61966-2.1' },
  };

  const SPOT_SWATCHES = [
    { id: 'p185', label: 'PANTONE 185 C', hex: '#E4002B' },
    { id: 'p286', label: 'PANTONE 286 C', hex: '#0032A0' },
    { id: 'p348', label: 'PANTONE 348 C', hex: '#00843D' },
    { id: 'p877', label: 'PANTONE 877 C', hex: '#8A8D8F' },
    { id: 'p871', label: 'PANTONE 871 C', hex: '#84754E' },
    { id: 'p2925', label: 'PANTONE 2925 C', hex: '#00A3E0' },
  ];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function normalizePrintshopDoc(doc) {
    if (!doc) return doc;
    if (!doc.printExport) doc.printExport = {};
    if (doc.printExport.preset == null) doc.printExport.preset = '';
    if (doc.printExport.impose == null) doc.printExport.impose = '';
    if (doc.printExport.subsetFonts == null) doc.printExport.subsetFonts = true;
    if (!Array.isArray(doc.spotColors)) doc.spotColors = [];
    return doc;
  }

  function presetMeta(id) {
    return PRINT_PRESETS[id] || PRINT_PRESETS[''];
  }

  function cyclePrintPreset(doc) {
    normalizePrintshopDoc(doc);
    const order = ['', 'pdfx1a', 'press', 'screen'];
    const i = order.indexOf(doc.printExport.preset);
    doc.printExport.preset = order[(i + 1) % order.length];
    return presetMeta(doc.printExport.preset);
  }

  function resolveSpotLabel(id) {
    const sw = SPOT_SWATCHES.find(function (s) { return s.id === id; });
    return sw ? sw.label : (id || '');
  }

  function dataUrlDimensions(dataUrl) {
    if (!dataUrl || String(dataUrl).indexOf('data:image') !== 0) return null;
    const comma = dataUrl.indexOf(',');
    if (comma < 0) return null;
    const header = dataUrl.slice(0, comma);
    let bytes;
    try {
      if (typeof Buffer !== 'undefined') {
        bytes = Buffer.from(dataUrl.slice(comma + 1), 'base64');
      } else if (typeof atob === 'function') {
        const bin = atob(dataUrl.slice(comma + 1));
        bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      } else {
        return null;
      }
    } catch (_) {
      return null;
    }
    if (header.indexOf('image/png') >= 0 && bytes.length >= 24) {
      const w = (bytes[16] << 24) | (bytes[17] << 16) | (bytes[18] << 8) | bytes[19];
      const h = (bytes[20] << 24) | (bytes[21] << 16) | (bytes[22] << 8) | bytes[23];
      return { w: w >>> 0, h: h >>> 0 };
    }
    if (header.indexOf('image/jpeg') >= 0 || header.indexOf('image/jpg') >= 0) {
      let i = 2;
      while (i + 9 < bytes.length) {
        if (bytes[i] !== 0xff) { i++; continue; }
        const marker = bytes[i + 1];
        if (marker === 0xc0 || marker === 0xc2) {
          const h = (bytes[i + 5] << 8) | bytes[i + 6];
          const w = (bytes[i + 7] << 8) | bytes[i + 8];
          return { w: w, h: h };
        }
        const len = (bytes[i + 2] << 8) | bytes[i + 3];
        if (len < 2) break;
        i += 2 + len;
      }
    }
    return null;
  }

  function imageIntrinsicSize(b) {
    if (!b) return null;
    if (b.intrinsicW > 0 && b.intrinsicH > 0) return { w: b.intrinsicW, h: b.intrinsicH };
    if (b.src && b.src.indexOf('data:image') === 0) return dataUrlDimensions(b.src);
    return null;
  }

  function effectiveImageDpi(b) {
    const size = imageIntrinsicSize(b);
    if (!size || !b.width) return null;
    return Math.round((size.w * SCREEN_PPI) / Math.max(1, b.width));
  }

  function checkImageResolution(doc) {
    const issues = [];
    (doc.pages || []).forEach(function (page, pi) {
      (page.blocks || []).forEach(function (b) {
        if (b.type !== 'image' || !b.src) return;
        const dpi = effectiveImageDpi(b);
        const label = 'Page ' + (pi + 1) + ': image';
        if (dpi == null) {
          issues.push({ level: 'info', msg: label + ' — resolution unknown; verify ' + MIN_PRINT_DPI + ' DPI at print size.' });
          return;
        }
        if (dpi < MIN_PRINT_DPI) {
          issues.push({
            level: dpi < 200 ? 'error' : 'warn',
            msg: label + ' ~' + dpi + ' DPI effective (need ' + MIN_PRINT_DPI + '+ for crisp print).',
          });
        }
      });
    });
    return issues;
  }

  function collectUsedFontFamilies(doc) {
    const used = {};
    (doc.pages || []).forEach(function (p) {
      (p.blocks || []).forEach(function (b) {
        if (!b.fontFamily) return;
        const primary = String(b.fontFamily).split(',')[0].replace(/"/g, '').trim();
        if (primary) used[primary] = true;
      });
    });
    (doc.masters || []).forEach(function (m) {
      (m.blocks || []).forEach(function (b) {
        if (!b.fontFamily) return;
        const primary = String(b.fontFamily).split(',')[0].replace(/"/g, '').trim();
        if (primary) used[primary] = true;
      });
    });
    return used;
  }

  function subsetFontFaceCss(doc, subset) {
    if (!doc || !Array.isArray(doc.customFonts) || !doc.customFonts.length) return '';
    let fonts = doc.customFonts;
    if (subset) {
      const used = collectUsedFontFamilies(doc);
      fonts = doc.customFonts.filter(function (f) {
        const label = f.label || '';
        return Object.keys(used).some(function (fam) {
          return fam === label || fam.indexOf(label) >= 0 || label.indexOf(fam) >= 0;
        });
      });
    }
    return fonts.map(function (f) {
      if (!f.dataUrl) return '';
      return '@font-face{font-family:"' + String(f.label).replace(/"/g, '') + '";src:url("' + f.dataUrl + '");font-display:swap;}';
    }).filter(Boolean).join('\n');
  }

  function checkSpotColorUsage(doc) {
    const issues = [];
    const seen = {};
    (doc.pages || []).forEach(function (page, pi) {
      (page.blocks || []).forEach(function (b) {
        if (!b.spotColor) return;
        const label = resolveSpotLabel(b.spotColor);
        if (!seen[b.spotColor]) {
          seen[b.spotColor] = true;
          issues.push({ level: 'info', msg: 'Spot color in use: ' + label + ' (page ' + (pi + 1) + ').' });
        }
      });
    });
    return issues;
  }

  function padPageCount(n) {
    return Math.max(4, Math.ceil(n / 4) * 4);
  }

  function twoUpPairs(pageCount) {
    const pairs = [];
    for (let i = 0; i < pageCount; i += 2) {
      pairs.push([i, i + 1 < pageCount ? i + 1 : -1]);
    }
    return pairs;
  }

  function bookletPairs(pageCount) {
    const n = padPageCount(pageCount);
    const pairs = [];
    for (let s = 0; s < n / 4; s++) {
      pairs.push([n - 1 - 2 * s, 2 * s]);
      pairs.push([2 * s + 1, n - 2 - 2 * s]);
    }
    return pairs;
  }

  function imposedSheetSize(doc, impose, bleed) {
    const first = (doc.pages && doc.pages[0]) || { width: 816, height: 1056 };
    const w = first.width || 816;
    const h = first.height || 1056;
    const b = bleed == null ? 9 : bleed;
    if (impose === '2up' || impose === 'booklet') {
      return { width: w * 2 + b * 2, height: h + b * 2, pageW: w, pageH: h, bleed: b };
    }
    return { width: w + b * 2, height: h + b * 2, pageW: w, pageH: h, bleed: b };
  }

  function buildPrintMetadataHead(presetId, title) {
    const preset = presetMeta(presetId);
    let meta = '<meta name="megstudio-print-preset" content="' + esc(preset.id || 'standard') + '">';
    meta += '<meta name="creator" content="Megstudio Print Shop">';
    if (preset.pdfx) {
      meta += '<meta name="pdfx-version" content="PDF/X-' + esc(preset.pdfx) + '">';
      meta += '<meta name="pdfx-conformance" content="PDF/X-' + esc(preset.pdfx) + '">';
    }
    if (preset.outputIntent) {
      meta += '<meta name="output-condition-identifier" content="' + esc(preset.outputIntent) + '">';
      meta += '<meta name="output-condition" content="' + esc(preset.profile || preset.outputIntent) + '">';
    }
    if (title) meta += '<meta name="title" content="' + esc(title) + '">';
    return meta;
  }

  function openDpiReport(doc) {
    const issues = checkImageResolution(doc);
    const overlay = global.document.createElement('div');
    overlay.className = 'meg-mag-overlay';
    const rows = issues.length
      ? issues.map(function (it) {
        return '<div class="meg-preflight-row meg-pf-' + it.level + '"><span class="meg-pf-level">' + it.level + '</span>' + esc(it.msg) + '</div>';
      }).join('')
      : '<div class="meg-preflight-ok">All placed images meet ~' + MIN_PRINT_DPI + ' DPI at print size.</div>';
    overlay.innerHTML =
      '<div class="meg-mag-modal meg-preflight-modal"><div class="meg-mag-head"><strong>Image resolution (300 DPI)</strong>' +
      '<button type="button" class="meg-mag-close">×</button></div>' +
      '<div class="meg-preflight-body">' + rows + '</div>' +
      '<div class="meg-mag-actions"><button type="button" class="tb-btn meg-mag-close-btn">Close</button></div></div>';
    global.document.body.appendChild(overlay);
    function close() { overlay.remove(); }
    overlay.querySelectorAll('.meg-mag-close, .meg-mag-close-btn').forEach(function (b) { b.addEventListener('click', close); });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    return issues;
  }

  function assignSpotColorToSelection(doc, blockId, spotId) {
    if (!blockId) return false;
    let block = null;
    (doc.pages || []).some(function (p) {
      block = (p.blocks || []).find(function (b) { return b.id === blockId; });
      return !!block;
    });
    if (!block) return false;
    block.spotColor = spotId || '';
    if (spotId) {
      const sw = SPOT_SWATCHES.find(function (s) { return s.id === spotId; });
      if (sw && !block.color) block.color = sw.hex;
    }
    return true;
  }

  function openSpotColorPicker(doc, selectedBlockId, onDone) {
    const overlay = global.document.createElement('div');
    overlay.className = 'meg-mag-overlay';
    const chips = SPOT_SWATCHES.map(function (s) {
      return '<button type="button" class="meg-spot-chip" data-spot="' + esc(s.id) + '" style="--spot:' + s.hex + '">' +
        '<span class="meg-spot-swatch"></span>' + esc(s.label) + '</button>';
    }).join('');
    overlay.innerHTML =
      '<div class="meg-mag-modal"><div class="meg-mag-head"><strong>Spot color (Pantone)</strong>' +
      '<button type="button" class="meg-mag-close">×</button></div>' +
      '<p class="meg-onboard-lead">Assign a spot-color label to the selected frame for prepress metadata.</p>' +
      '<div class="meg-spot-grid">' + chips +
      '<button type="button" class="meg-spot-chip meg-spot-clear" data-spot="">Clear spot color</button></div>' +
      '<div class="meg-mag-actions"><button type="button" class="tb-btn meg-mag-close-btn">Cancel</button></div></div>';
    global.document.body.appendChild(overlay);
    function close() { overlay.remove(); }
    overlay.querySelectorAll('.meg-mag-close, .meg-mag-close-btn').forEach(function (b) { b.addEventListener('click', close); });
    overlay.querySelectorAll('[data-spot]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        assignSpotColorToSelection(doc, selectedBlockId, btn.dataset.spot || '');
        if (onDone) onDone(resolveSpotLabel(btn.dataset.spot));
        close();
      });
    });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
  }

  function buildExportQuery(doc, opts) {
    opts = opts || {};
    normalizePrintshopDoc(doc);
    const q = [];
    if (opts.marks) q.push('marks=1');
    if (doc.printExport.preset) q.push('preset=' + encodeURIComponent(doc.printExport.preset));
    const impose = opts.impose || doc.printExport.impose;
    if (impose) q.push('impose=' + encodeURIComponent(impose));
    if (doc.printExport.subsetFonts !== false) q.push('subset=1');
    if (doc.pressPackage && doc.pressPackage.creep) {
      q.push('creep=' + encodeURIComponent(doc.pressPackage.creep));
    }
    if (doc.printExport && doc.printExport.pdfxIntent) {
      q.push('pdfx=' + encodeURIComponent((doc.pdfx && doc.pdfx.version) || '1a'));
    }
    return q.length ? '?' + q.join('&') : '';
  }

  function printshopTools() {
    return [
      {
        id: 'printshop-preset',
        label: 'Print preset (PDF/X)',
        category: 'Print',
        desc: 'Cycle PDF export preset: Standard → PDF/X-1a → Press → Screen.',
        run: async function (ctx) {
          const preset = cyclePrintPreset(ctx.doc);
          ctx.commit();
          ctx.toast('Print preset: ' + preset.label);
        },
      },
      {
        id: 'printshop-dpi',
        label: '300 DPI image check',
        category: 'Print',
        desc: 'Warn when images are upscaled below 300 DPI at print size.',
        run: async function (ctx) {
          const issues = openDpiReport(ctx.doc);
          const bad = issues.filter(function (i) { return i.level === 'warn' || i.level === 'error'; });
          ctx.toast(bad.length ? bad.length + ' image resolution issue(s)' : 'Images look sharp for print');
        },
      },
      {
        id: 'printshop-spot',
        label: 'Spot color label',
        category: 'Print',
        desc: 'Tag the selected frame with a Pantone spot-color name for prepress.',
        run: async function (ctx) {
          const sel = ctx.selectedBlock && ctx.selectedBlock();
          if (!sel || !sel.id) { ctx.toast('Select a text or image frame first.'); return; }
          openSpotColorPicker(ctx.doc, sel.id, function (label) {
            ctx.commit();
            ctx.toast(label ? 'Spot: ' + label : 'Spot color cleared');
          });
        },
      },
      {
        id: 'printshop-subset',
        label: 'Font subsetting',
        category: 'Print',
        desc: 'Toggle server PDF to embed only fonts used on pages.',
        run: async function (ctx) {
          normalizePrintshopDoc(ctx.doc);
          ctx.doc.printExport.subsetFonts = !ctx.doc.printExport.subsetFonts;
          ctx.commit();
          ctx.toast(ctx.doc.printExport.subsetFonts ? 'Font subsetting on' : 'Font subsetting off (full embed)');
        },
      },
      {
        id: 'printshop-export-2up',
        label: 'Export imposed PDF (2-up)',
        category: 'Print',
        desc: 'Server PDF with facing pages paired on each sheet.',
        run: async function (ctx) {
          ctx.doc.printExport.impose = '2up';
          if (global.MegstudioPrintshop && MegstudioPrintshop.downloadServerPrintPdf) {
            MegstudioPrintshop.downloadServerPrintPdf(ctx.doc, { impose: '2up', marks: true });
          } else {
            ctx.toast('Server PDF unavailable.');
          }
        },
      },
      {
        id: 'printshop-export-booklet',
        label: 'Export booklet PDF',
        category: 'Print',
        desc: 'Saddle-stitch imposition for booklet printing.',
        run: async function (ctx) {
          ctx.doc.printExport.impose = 'booklet';
          if (global.MegstudioPrintshop && MegstudioPrintshop.downloadServerPrintPdf) {
            MegstudioPrintshop.downloadServerPrintPdf(ctx.doc, { impose: 'booklet', marks: true });
          } else {
            ctx.toast('Server PDF unavailable.');
          }
        },
      },
    ];
  }

  if (global.MegstudioData) {
    const origNorm = MegstudioData.normalizeDocument;
    MegstudioData.normalizeDocument = function (doc) {
      origNorm(doc);
      normalizePrintshopDoc(doc);
      return doc;
    };
  }

  if (global.MegstudioPrint && MegstudioPrint.runPrintPreflight) {
    const origPf = MegstudioPrint.runPrintPreflight;
    MegstudioPrint.runPrintPreflight = function (doc) {
      const report = origPf(doc);
      report.issues.push.apply(report.issues, checkImageResolution(doc));
      report.issues.push.apply(report.issues, checkSpotColorUsage(doc));
      normalizePrintshopDoc(doc);
      if (doc.printExport.preset === 'pdfx1a') {
        report.issues.push({ level: 'info', msg: 'PDF/X-1a preset selected — server export includes output-intent metadata.' });
      }
      return report;
    };
  }

  global.MegstudioPrintshop = {
    PRINT_PRESETS: PRINT_PRESETS,
    SPOT_SWATCHES: SPOT_SWATCHES,
    MIN_PRINT_DPI: MIN_PRINT_DPI,
    normalizePrintshopDoc: normalizePrintshopDoc,
    presetMeta: presetMeta,
    cyclePrintPreset: cyclePrintPreset,
    resolveSpotLabel: resolveSpotLabel,
    dataUrlDimensions: dataUrlDimensions,
    imageIntrinsicSize: imageIntrinsicSize,
    effectiveImageDpi: effectiveImageDpi,
    checkImageResolution: checkImageResolution,
    collectUsedFontFamilies: collectUsedFontFamilies,
    subsetFontFaceCss: subsetFontFaceCss,
    checkSpotColorUsage: checkSpotColorUsage,
    padPageCount: padPageCount,
    twoUpPairs: twoUpPairs,
    bookletPairs: bookletPairs,
    imposedSheetSize: imposedSheetSize,
    buildPrintMetadataHead: buildPrintMetadataHead,
    buildExportQuery: buildExportQuery,
    printshopTools: printshopTools,
    openDpiReport: openDpiReport,
    assignSpotColorToSelection: assignSpotColorToSelection,
  };
})(typeof window !== 'undefined' ? window : globalThis);
