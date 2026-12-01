/* studio-color.js — Phase 1: CMYK + soft-proof + ICC print intent + image color-space */
(/** Initialize the studio color module in its private scope. */ function (global) {
  'use strict';

  const INTENT_PROFILES = [
    { id: '', label: 'None (screen RGB)' },
    { id: 'fogra39', label: 'FOGRA39 (ISO Coated v2)', intent: 'FOGRA39', profile: 'Coated FOGRA39 (ISO 12647-2:2004)' },
    { id: 'gracol', label: 'GRACoL 2006', intent: 'GRACoL2006', profile: 'GRACoL Coated 2006' },
    { id: 'srgb', label: 'sRGB (proof / screen)', intent: 'sRGB', profile: 'sRGB IEC61966-2.1' },
    { id: 'japan', label: 'Japan Color 2001 Coated', intent: 'JapanColor2001Coated', profile: 'Japan Color 2001 Coated' },
  ];

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /** Compute clamp01. Returns n. */
  function clamp01(n) {
    n = Number(n);
    if (!(n >= 0)) return 0;
    if (n > 1) return 1;
    return n;
  }

  /** Parse hex. Returns an object containing r, g, b. */
  function parseHex(hex) {
    if (!hex || typeof hex !== 'string') return null;
    let h = hex.trim().replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (h.length !== 6 || /[^0-9a-f]/i.test(h)) return null;
    return {
      r: parseInt(h.slice(0, 2), 16) / 255,
      g: parseInt(h.slice(2, 4), 16) / 255,
      b: parseInt(h.slice(4, 6), 16) / 255,
    };
  }

  /** Convert to hex. */
  function toHex(r, g, b) {
    /** Compute ch. */
    function ch(x) {
      const n = Math.round(clamp01(x) * 255);
      return (n < 16 ? '0' : '') + n.toString(16).toUpperCase();
    }
    return '#' + ch(r) + ch(g) + ch(b);
  }

  /** Compute rgb to cmyk. Returns an object containing c, m, y, k. */
  function rgbToCmyk(r, g, b) {
    r = clamp01(r); g = clamp01(g); b = clamp01(b);
    const k = 1 - Math.max(r, g, b);
    if (k >= 0.999) return { c: 0, m: 0, y: 0, k: 100 };
    const c = (1 - r - k) / (1 - k);
    const m = (1 - g - k) / (1 - k);
    const y = (1 - b - k) / (1 - k);
    return {
      c: Math.round(c * 1000) / 10,
      m: Math.round(m * 1000) / 10,
      y: Math.round(y * 1000) / 10,
      k: Math.round(k * 1000) / 10,
    };
  }

  /** Compute cmyk to rgb. Returns an object containing r, g, b. */
  function cmykToRgb(c, m, y, k) {
    c = clamp01(Number(c) / 100);
    m = clamp01(Number(m) / 100);
    y = clamp01(Number(y) / 100);
    k = clamp01(Number(k) / 100);
    return {
      r: 1 - Math.min(1, c * (1 - k) + k),
      g: 1 - Math.min(1, m * (1 - k) + k),
      b: 1 - Math.min(1, y * (1 - k) + k),
    };
  }

  /** Compute hex to cmyk. Returns the result of rgbToCmyk. */
  function hexToCmyk(hex) {
    const rgb = parseHex(hex);
    if (!rgb) return null;
    return rgbToCmyk(rgb.r, rgb.g, rgb.b);
  }

  /** Compute cmyk to hex. Returns the result of toHex. */
  function cmykToHex(c, m, y, k) {
    const rgb = cmykToRgb(c, m, y, k);
    return toHex(rgb.r, rgb.g, rgb.b);
  }

  /** Soft-proof: RGB → CMYK → RGB (approximate press gamut). */
  function softProofHex(hex) {
    const cmyk = hexToCmyk(hex);
    if (!cmyk) return hex;
    return cmykToHex(cmyk.c, cmyk.m, cmyk.y, cmyk.k);
  }

  /** Normalize color doc. Returns doc. */
  function normalizeColorDoc(doc) {
    if (!doc) return doc;
    if (!doc.printExport) doc.printExport = {};
    if (doc.printExport.iccProfile == null) doc.printExport.iccProfile = '';
    if (doc.printExport.colorIntent == null) doc.printExport.colorIntent = '';
    if (doc.cmykPreview == null) doc.cmykPreview = false;
    return doc;
  }

  /** Compute intent meta. */
  function intentMeta(id) {
    return INTENT_PROFILES.find(/** Match p.id to id. */ function (p) { return p.id === id; }) || INTENT_PROFILES[0];
  }

  /** Set print intent. Returns meta. */
  function setPrintIntent(doc, profileId) {
    normalizeColorDoc(doc);
    const meta = intentMeta(profileId || 'fogra39');
    doc.printExport.iccProfile = meta.id;
    doc.printExport.colorIntent = meta.intent || '';
    if (meta.id && meta.id !== 'srgb') {
      if (!doc.printExport.preset) doc.printExport.preset = 'press';
    }
    return meta;
  }

  /** Prepare print intent. Returns the result of intentMeta. */
  function preparePrintIntent(doc) {
    normalizeColorDoc(doc);
    if (!doc.printExport.iccProfile) setPrintIntent(doc, 'fogra39');
    doc.cmykPreview = true;
    if (global.StudioPrint && StudioPrint.applyCanvasPrintModes) {
      StudioPrint.applyCanvasPrintModes(doc);
    }
    return intentMeta(doc.printExport.iccProfile);
  }

  /** Compute detect image color space. */
  function detectImageColorSpace(block) {
    if (!block || block.type !== 'image') return null;
    if (block.colorSpace) return String(block.colorSpace).toLowerCase();
    const src = String(block.src || '');
    if (!src) return null;
    if (/cmyk/i.test(src) || block.printColorSpace === 'cmyk') return 'cmyk';
    if (src.indexOf('data:image/') === 0 || src.indexOf('http') === 0 || src.charAt(0) === '/') {
      return 'rgb';
    }
    return 'rgb';
  }

  /** Check image color spaces. Returns issues. */
  function checkImageColorSpaces(doc) {
    const issues = [];
    const intent = doc && doc.printExport && doc.printExport.iccProfile;
    const pressy = intent && intent !== 'srgb';
    (doc.pages || []).forEach(/** Apply forEach to this entry. */ function (page, pi) {
      (page.blocks || []).forEach(/** Apply detectImageColorSpace to this entry. */ function (b) {
        if (b.type !== 'image' || !b.src) return;
        const cs = detectImageColorSpace(b);
        if (cs === 'rgb' && pressy) {
          issues.push({
            level: 'warn',
            msg: 'Page ' + (pi + 1) + ': image is RGB — convert/proof for CMYK before press (soft-proof on).',
          });
        } else if (cs === 'rgb') {
          issues.push({
            level: 'info',
            msg: 'Page ' + (pi + 1) + ': image tagged/assumed RGB (screen color).',
          });
        }
      });
    });
    return issues;
  }

  /** Check process colors. Returns issues. */
  function checkProcessColors(doc) {
    const issues = [];
    let rgbOnly = 0;
    let cmykTagged = 0;
    let spot = 0;
    (doc.pages || []).forEach(/** Apply forEach to this entry. */ function (page) {
      (page.blocks || []).forEach(/** Update spot, cmykTagged, rgbOnly from the current entry. */ function (b) {
        if (b.spotColor) spot++;
        if (b.fillCmyk || b.strokeCmyk || b.colorCmyk) cmykTagged++;
        ['color', 'fill', 'stroke'].forEach(/** Apply String to this entry. */ function (key) {
          if (b[key] && String(b[key]).charAt(0) === '#' && !b[key + 'Cmyk'] && !b[key.replace(/e$/, '') + 'Cmyk']) {
            /* count fills/colors without CMYK twin */
          }
        });
        if ((b.color || b.fill) && !b.colorCmyk && !b.fillCmyk && !b.spotColor) rgbOnly++;
      });
    });
    if (rgbOnly && !(doc.printExport && doc.printExport.iccProfile)) {
      issues.push({
        level: 'warn',
        msg: 'Document uses screen RGB colors with no ICC print intent — set FOGRA39/GRACoL for press PDF.',
      });
    }
    if (cmykTagged) {
      issues.push({ level: 'info', msg: cmykTagged + ' block(s) carry explicit CMYK values.' });
    }
    if (spot) {
      issues.push({ level: 'info', msg: spot + ' spot-color assignment(s) on blocks.' });
    }
    return issues;
  }

  /** Compute run color preflight. Returns an object containing issues, intent. */
  function runColorPreflight(doc) {
    normalizeColorDoc(doc);
    const issues = [];
    const intent = intentMeta(doc.printExport.iccProfile);
    if (!intent.id) {
      issues.push({ level: 'warn', msg: 'No ICC output profile — PDF will ship as screen color, not print-intent.' });
    } else {
      issues.push({ level: 'info', msg: 'Print intent: ' + intent.label });
    }
    if (!doc.cmykPreview) {
      issues.push({ level: 'info', msg: 'CMYK soft-proof is off — toggle to preview press color shift.' });
    }
    issues.push.apply(issues, checkProcessColors(doc));
    issues.push.apply(issues, checkImageColorSpaces(doc));
    return { issues: issues, intent: intent };
  }

  /** Synchronize cmyk from hex. */
  function syncCmykFromHex(block, channel, hex) {
    if (!block || !hex) return;
    const cmyk = hexToCmyk(hex);
    if (!cmyk) return;
    if (channel === 'color') block.colorCmyk = cmyk;
    else if (channel === 'fill') block.fillCmyk = cmyk;
    else if (channel === 'stroke') block.strokeCmyk = cmyk;
  }

  /** Apply cmyk to block. Returns hex. */
  function applyCmykToBlock(block, channel, c, m, y, k) {
    if (!block) return null;
    const hex = cmykToHex(c, m, y, k);
    const cmyk = { c: Number(c), m: Number(m), y: Number(y), k: Number(k) };
    if (channel === 'fill') {
      block.fill = hex;
      block.fillCmyk = cmyk;
    } else if (channel === 'stroke') {
      block.stroke = hex;
      block.strokeCmyk = cmyk;
    } else {
      block.color = hex;
      block.colorCmyk = cmyk;
    }
    return hex;
  }

  /** Open color intent modal. */
  function openColorIntentModal(doc, onDone) {
    normalizeColorDoc(doc);
    const overlay = global.document.createElement('div');
    overlay.className = 'studio-mag-overlay';
    const chips = INTENT_PROFILES.map(/** Complete INTENT_PROFILES.map; run esc. */ function (p) {
      const active = (doc.printExport.iccProfile || '') === p.id ? ' active' : '';
      return '<button type="button" class="studio-spot-chip' + active + '" data-icc="' + esc(p.id) + '">' + esc(p.label) + '</button>';
    }).join('');
    overlay.innerHTML =
      '<div class="studio-mag-modal"><div class="studio-mag-head"><strong>Print color intent (ICC)</strong>' +
      '<button type="button" class="studio-mag-close">×</button></div>' +
      '<p class="studio-onboard-lead">Phase 1: attach output intent so export is print-intent, not browser RGB.</p>' +
      '<div class="studio-spot-grid">' + chips + '</div>' +
      '<div class="studio-mag-actions"><button type="button" class="tb-btn studio-mag-close-btn">Close</button></div></div>';
    global.document.body.appendChild(overlay);
    /** Close the supplied value. */
    function close() { overlay.remove(); }
    overlay.querySelectorAll('.studio-mag-close, .studio-mag-close-btn').forEach(/** Apply b.addEventListener to this entry. */ function (b) {
      b.addEventListener('click', close);
    });
    overlay.querySelectorAll('[data-icc]').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
      btn.addEventListener('click', /** Handle click for btn; run setPrintIntent and btn.getAttribute. */ function () {
        const meta = setPrintIntent(doc, btn.getAttribute('data-icc'));
        if (onDone) onDone(meta);
        close();
      });
    });
    overlay.addEventListener('click', /** Handle click for overlay; run close. */ function (e) { if (e.target === overlay) close(); });
  }

  /** Open color report. Returns report. */
  function openColorReport(doc) {
    const report = runColorPreflight(doc);
    const overlay = global.document.createElement('div');
    overlay.className = 'studio-mag-overlay';
    const rows = report.issues.map(/** Complete report.issues.map; run esc. */ function (it) {
      return '<div class="studio-preflight-row studio-pf-' + esc(it.level) + '"><span class="studio-pf-level">' +
        esc(it.level) + '</span>' + esc(it.msg) + '</div>';
    }).join('');
    overlay.innerHTML =
      '<div class="studio-mag-modal studio-preflight-modal"><div class="studio-mag-head"><strong>Color / separation report</strong>' +
      '<button type="button" class="studio-mag-close">×</button></div>' +
      '<div class="studio-preflight-body">' + rows + '</div>' +
      '<div class="studio-mag-actions">' +
      '<button type="button" class="tb-btn studio-mag-close-btn">Close</button>' +
      '<button type="button" class="tb-btn primary studio-color-intent-btn">Set ICC…</button>' +
      '</div></div>';
    global.document.body.appendChild(overlay);
    /** Close the supplied value. */
    function close() { overlay.remove(); }
    overlay.querySelectorAll('.studio-mag-close, .studio-mag-close-btn').forEach(/** Apply b.addEventListener to this entry. */ function (b) {
      b.addEventListener('click', close);
    });
    const intentBtn = overlay.querySelector('.studio-color-intent-btn');
    if (intentBtn) {
      intentBtn.addEventListener('click', /** Handle click for intentBtn; run close and openColorIntentModal. */ function () {
        close();
        openColorIntentModal(doc);
      });
    }
    overlay.addEventListener('click', /** Handle click for overlay; run close. */ function (e) { if (e.target === overlay) close(); });
    return report;
  }

  /** Mount cmyk controls. */
  function mountCmykControls(root, block, channel, onChange) {
    if (!root || !block || !global.document) return;
    const hex = channel === 'fill' ? block.fill : (channel === 'stroke' ? block.stroke : block.color);
    if (!hex || hex.charAt(0) !== '#') return;
    const existing = root.querySelector('.studio-cmyk-row[data-channel="' + channel + '"]');
    if (existing) existing.remove();
    let cmyk = (channel === 'fill' ? block.fillCmyk : channel === 'stroke' ? block.strokeCmyk : block.colorCmyk) || hexToCmyk(hex);
    if (!cmyk) return;
    const row = global.document.createElement('div');
    row.className = 'prop studio-cmyk-row';
    row.setAttribute('data-channel', channel);
    row.innerHTML =
      '<label>CMYK (' + esc(channel) + ')</label>' +
      '<div class="studio-cmyk-inputs">' +
      ['c', 'm', 'y', 'k'].map(/** Complete map; run key.toUpperCase. */ function (key) {
        return '<label class="studio-cmyk-ch">' + key.toUpperCase() +
          '<input type="number" min="0" max="100" step="0.1" data-cmyk="' + key + '" value="' + cmyk[key] + '"/></label>';
      }).join('') +
      '</div>';
    const anchor = root.querySelector(channel === 'fill' ? '#prop-fill' : channel === 'stroke' ? '#prop-stroke' : '#prop-color');
    const host = anchor && anchor.closest ? anchor.closest('.prop') : null;
    if (host && host.parentNode) host.parentNode.insertBefore(row, host.nextSibling);
    else root.appendChild(row);
    row.querySelectorAll('input[data-cmyk]').forEach(/** Apply input.addEventListener to this entry. */ function (input) {
      input.addEventListener('change', /** Handle change for input; run row.querySelectorAll and applyCmykToBlock. */ function () {
        const vals = { c: cmyk.c, m: cmyk.m, y: cmyk.y, k: cmyk.k };
        row.querySelectorAll('input[data-cmyk]').forEach(/** Update vals from row.querySelectorAll. */ function (inp) {
          vals[inp.getAttribute('data-cmyk')] = Number(inp.value) || 0;
        });
        const next = applyCmykToBlock(block, channel, vals.c, vals.m, vals.y, vals.k);
        if (onChange) onChange(next, vals);
      });
    });
  }

  /** Compute enrich props panel. */
  function enrichPropsPanel(root, block, onChange) {
    if (!root || !block) return;
    if (block.color && block.color.charAt(0) === '#') mountCmykControls(root, block, 'color', onChange);
    if (block.fill && block.fill.charAt(0) === '#') mountCmykControls(root, block, 'fill', onChange);
    if (block.stroke && block.stroke.charAt(0) === '#') mountCmykControls(root, block, 'stroke', onChange);
  }

  /** Compute color tools. Returns an array. */
  function colorTools() {
    return [
      {
        id: 'color-softproof',
        label: 'CMYK soft-proof',
        category: 'Print',
        desc: 'Toggle press-like CMYK soft-proof on the canvas.',
        run: /** Compute run. */ function (ctx) {
          ctx.doc.cmykPreview = !ctx.doc.cmykPreview;
          if (global.StudioPrint) StudioPrint.applyCanvasPrintModes(ctx.doc);
          ctx.commit();
          ctx.toast(ctx.doc.cmykPreview ? 'CMYK soft-proof on' : 'CMYK soft-proof off');
        },
      },
      {
        id: 'color-intent',
        label: 'Print color intent…',
        category: 'Print',
        desc: 'Set ICC / output intent (FOGRA39, GRACoL, sRGB…).',
        run: /** Compute run. */ function (ctx) {
          openColorIntentModal(ctx.doc, /** Complete openColorIntentModal; run ctx.commit and ctx.toast. */ function (meta) {
            ctx.commit();
            ctx.toast('Intent: ' + meta.label);
          });
        },
      },
      {
        id: 'color-prepare-intent',
        label: 'Prepare print-intent',
        category: 'Print',
        desc: 'FOGRA39 + soft-proof on — Phase 1 print-intent default.',
        run: /** Compute run. */ function (ctx) {
          const meta = preparePrintIntent(ctx.doc);
          ctx.commit();
          ctx.toast('Print-intent: ' + meta.label);
        },
      },
      {
        id: 'color-report',
        label: 'Color / separation report',
        category: 'Print',
        desc: 'ICC, RGB images, spot/CMYK coverage for press readiness.',
        run: /** Compute run. */ function (ctx) { openColorReport(ctx.doc); },
      },
    ];
  }

  // Hook print preflight
  if (global.StudioPrint && StudioPrint.runPrintPreflight) {
    const origPf = StudioPrint.runPrintPreflight;
    StudioPrint.runPrintPreflight = /** Compute studio print.run print preflight. Returns report. */ function (doc) {
      const report = origPf(doc);
      const color = runColorPreflight(doc);
      report.issues.push.apply(report.issues, color.issues);
      report.colorIntent = color.intent;
      return report;
    };
  }

  // Ensure ICC meta always emits output-condition for Phase 1
  if (global.StudioPrintshop && StudioPrintshop.buildPrintMetadataHead) {
    const origHead = StudioPrintshop.buildPrintMetadataHead;
    StudioPrintshop.buildPrintMetadataHead = /** Compute studio printshop.build print metadata head. Returns meta. */ function (presetId, title, doc) {
      let meta = origHead(presetId, title, doc);
      if (doc && doc.printExport && doc.printExport.iccProfile) {
        const icc = intentMeta(doc.printExport.iccProfile);
        if (icc.id) {
          if (meta.indexOf('icc-profile') < 0) {
            meta += '<meta name="icc-profile" content="' + esc(icc.label) + '">';
          }
          if (icc.intent && meta.indexOf('output-condition-identifier') < 0) {
            meta += '<meta name="output-condition-identifier" content="' + esc(icc.intent) + '">';
            meta += '<meta name="output-condition" content="' + esc(icc.profile || icc.intent) + '">';
          }
          meta += '<meta name="studio-color-phase" content="1">';
        }
      }
      return meta;
    };
  }

  global.StudioColor = {
    INTENT_PROFILES: INTENT_PROFILES,
    rgbToCmyk: rgbToCmyk,
    cmykToRgb: cmykToRgb,
    hexToCmyk: hexToCmyk,
    cmykToHex: cmykToHex,
    softProofHex: softProofHex,
    normalizeColorDoc: normalizeColorDoc,
    setPrintIntent: setPrintIntent,
    preparePrintIntent: preparePrintIntent,
    detectImageColorSpace: detectImageColorSpace,
    checkImageColorSpaces: checkImageColorSpaces,
    runColorPreflight: runColorPreflight,
    syncCmykFromHex: syncCmykFromHex,
    applyCmykToBlock: applyCmykToBlock,
    openColorIntentModal: openColorIntentModal,
    openColorReport: openColorReport,
    enrichPropsPanel: enrichPropsPanel,
    colorTools: colorTools,
    intentMeta: intentMeta,
  };
})(typeof window !== 'undefined' ? window : globalThis);
