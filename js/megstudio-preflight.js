/* megstudio-preflight.js — Phase 2: commercial preflight gate (block / fix / stamp) */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function normalizePreflightDoc(doc) {
    if (!doc) return doc;
    if (!doc.preflight) doc.preflight = {};
    if (doc.preflight.strict == null) doc.preflight.strict = true;
    if (doc.pressReady == null) doc.pressReady = false;
    return doc;
  }

  function checkTransparencyRisk(doc) {
    const issues = [];
    (doc.pages || []).forEach(function (page, pi) {
      (page.blocks || []).forEach(function (b) {
        const op = b.opacity != null ? Number(b.opacity) : 1;
        if (op < 1) {
          issues.push({
            level: 'warn',
            code: 'transparency',
            msg: 'Page ' + (pi + 1) + ': transparency on "' + labelOf(b) + '" — may flatten unpredictably on press RIP.',
            fixable: false,
          });
        }
        if (b.blendMode && b.blendMode !== 'normal') {
          issues.push({
            level: 'warn',
            code: 'blend',
            msg: 'Page ' + (pi + 1) + ': blend mode "' + b.blendMode + '" on "' + labelOf(b) + '" — verify flatten.',
            fixable: false,
          });
        }
      });
    });
    return issues;
  }

  function labelOf(b) {
    if (global.MegstudioData && MegstudioData.blockLabel) return MegstudioData.blockLabel(b);
    return (b && (b.type || b.id)) || 'block';
  }

  function checkOverset(doc) {
    const issues = [];
    if (!global.MegstudioLayout || !MegstudioLayout.detectOverflow) return issues;
    (doc.pages || []).forEach(function (page, pi) {
      (page.blocks || []).forEach(function (b) {
        if (b.type !== 'body' || !b.text) return;
        if (!MegstudioLayout.detectOverflow(b, doc)) return;
        const threaded = !!b.threadNext;
        issues.push({
          level: threaded ? 'warn' : 'error',
          code: 'overset',
          msg: 'Page ' + (pi + 1) + ': text overset in "' + labelOf(b) + '"' +
            (threaded ? ' (threaded — check last frame).' : ' — enable auto pagination or shorten copy.'),
          fixable: !threaded,
        });
      });
    });
    return issues;
  }

  function checkBleedAndMarks(doc) {
    const issues = [];
    const bleed = global.MegstudioData ? MegstudioData.getBleedSize(doc) : (doc.bleedSize || 9);
    if (bleed < 9) {
      issues.push({
        level: 'error',
        code: 'bleed-size',
        msg: 'Bleed is ' + bleed + 'px — commercial gate requires ≥9px (~0.125").',
        fixable: true,
      });
    }
    if (!doc.showBleed) {
      issues.push({
        level: 'warn',
        code: 'bleed-guides',
        msg: 'Bleed guides are off — enable before final check.',
        fixable: true,
      });
    }
    if (!(doc.printExport && doc.printExport.marks)) {
      issues.push({
        level: 'warn',
        code: 'marks',
        msg: 'Crop/registration marks not flagged for export.',
        fixable: true,
      });
    }
    return issues;
  }

  function checkFonts(doc) {
    if (global.MegstudioPrint && MegstudioPrint.checkFontEmbedding) {
      return (MegstudioPrint.checkFontEmbedding(doc) || []).map(function (i) {
        return Object.assign({ code: 'font', fixable: false }, i);
      });
    }
    return [];
  }

  function checkImages(doc) {
    const issues = [];
    if (global.MegstudioPrintshop && MegstudioPrintshop.checkImageResolution) {
      MegstudioPrintshop.checkImageResolution(doc).forEach(function (i) {
        issues.push(Object.assign({ code: 'dpi', fixable: false }, i));
      });
    }
    (doc.pages || []).forEach(function (page, pi) {
      (page.blocks || []).forEach(function (b) {
        if (b.type === 'image' && !b.src) {
          issues.push({
            level: 'error',
            code: 'missing-image',
            msg: 'Page ' + (pi + 1) + ': image frame has no source.',
            fixable: false,
          });
        }
      });
    });
    return issues;
  }

  function checkColorIntent(doc) {
    const issues = [];
    if (global.MegstudioColor && MegstudioColor.runColorPreflight) {
      MegstudioColor.runColorPreflight(doc).issues.forEach(function (i) {
        // Elevate missing ICC to error under commercial gate
        if (/No ICC/.test(i.msg)) {
          issues.push({
            level: 'error',
            code: 'icc',
            msg: 'No ICC print intent — set FOGRA39/GRACoL before press export.',
            fixable: true,
          });
          return;
        }
        issues.push(Object.assign({ code: 'color', fixable: /intent|ICC|soft-proof/i.test(i.msg) }, i));
      });
    } else if (!(doc.printExport && doc.printExport.iccProfile)) {
      issues.push({
        level: 'error',
        code: 'icc',
        msg: 'No ICC print intent — set FOGRA39/GRACoL before press export.',
        fixable: true,
      });
    }
    return issues;
  }

  function checkPages(doc) {
    const issues = [];
    if (!doc.pages || !doc.pages.length) {
      issues.push({ level: 'error', code: 'pages', msg: 'Document has no pages.', fixable: false });
      return issues;
    }
    (doc.pages || []).forEach(function (page, pi) {
      const content = (page.blocks || []).filter(function (b) {
        return b.type !== 'folio' && b.type !== 'pagenum';
      });
      if (!content.length) {
        issues.push({
          level: 'warn',
          code: 'empty-page',
          msg: 'Page ' + (pi + 1) + ' is empty.',
          fixable: false,
        });
      }
      (page.blocks || []).forEach(function (b) {
        if (b.text && (b.fontSize || 0) > 0 && b.fontSize < 8) {
          issues.push({
            level: 'warn',
            code: 'tiny-type',
            msg: 'Page ' + (pi + 1) + ': type under 8px on "' + labelOf(b) + '".',
            fixable: false,
          });
        }
      });
    });
    return issues;
  }

  function dedupe(issues) {
    const seen = {};
    const out = [];
    (issues || []).forEach(function (i) {
      const key = (i.level || '') + '|' + (i.code || '') + '|' + (i.msg || '');
      if (seen[key]) return;
      seen[key] = true;
      out.push(i);
    });
    return out;
  }

  function runCommercialPreflight(doc) {
    normalizePreflightDoc(doc);
    let issues = [];
    issues = issues.concat(checkPages(doc));
    issues = issues.concat(checkBleedAndMarks(doc));
    issues = issues.concat(checkImages(doc));
    issues = issues.concat(checkFonts(doc));
    issues = issues.concat(checkOverset(doc));
    issues = issues.concat(checkTransparencyRisk(doc));
    issues = issues.concat(checkColorIntent(doc));

    if (global.MegstudioPrint && MegstudioPrint.runPrintPreflight) {
      const report = MegstudioPrint.runPrintPreflight(doc);
      (report.issues || []).forEach(function (i) {
        // Avoid double-counting color/font/bleed already covered
        if (/ICC|soft-proof|RGB|Bleed size|bleed guides|Custom font|Typeface/i.test(i.msg)) return;
        issues.push(Object.assign({ code: 'print', fixable: false }, i));
      });
    }

    if (global.MegstudioMagazine && MegstudioMagazine.runPreflight) {
      (MegstudioMagazine.runPreflight(doc) || []).forEach(function (i) {
        if (/image frame has no source|overflow|Bleed guides|Issue date|folio/i.test(i.msg)) {
          // keep magazine-specific extras only
        }
        if (/Table of contents|cover page|Issue date|folio/i.test(i.msg)) {
          issues.push(Object.assign({ code: 'editorial', fixable: /TOC|folio/i.test(i.msg) }, i));
        }
      });
    }

    issues = dedupe(issues);
    const errors = issues.filter(function (i) { return i.level === 'error'; });
    const warns = issues.filter(function (i) { return i.level === 'warn'; });
    const infos = issues.filter(function (i) { return i.level === 'info'; });
    const ok = errors.length === 0;
    const pressReady = ok && warns.length === 0;

    return {
      issues: issues,
      errors: errors,
      warns: warns,
      infos: infos,
      ok: ok,
      pressReady: pressReady,
      summary: pressReady
        ? 'Press-ready'
        : (ok ? warns.length + ' warning(s) — printable with review' : errors.length + ' blocker(s) — export blocked'),
    };
  }

  function stampPreflight(doc, report) {
    normalizePreflightDoc(doc);
    report = report || runCommercialPreflight(doc);
    doc.preflight = {
      strict: doc.preflight.strict !== false,
      at: new Date().toISOString(),
      errors: report.errors.length,
      warns: report.warns.length,
      infos: report.infos.length,
      pressReady: !!report.pressReady,
      ok: !!report.ok,
      summary: report.summary,
      phase: 2,
    };
    doc.pressReady = !!report.pressReady;
    return doc.preflight;
  }

  function autoFixCommercial(doc) {
    normalizePreflightDoc(doc);
    const fixes = [];
    if (doc.bleedSize == null || doc.bleedSize < 9) {
      doc.bleedSize = 9;
      fixes.push('Set bleed to 9px');
    }
    doc.showBleed = true;
    if (!doc.printExport) doc.printExport = {};
    doc.printExport.marks = true;
    fixes.push('Enabled bleed guides + crop/registration marks');

    if (global.MegstudioColor && MegstudioColor.preparePrintIntent) {
      const meta = MegstudioColor.preparePrintIntent(doc);
      fixes.push('Print intent: ' + meta.label);
    } else if (!doc.printExport.iccProfile) {
      doc.printExport.iccProfile = 'fogra39';
      fixes.push('Set ICC to FOGRA39');
    }

    if (global.MegstudioMagazine && MegstudioMagazine.autoFixPreflight) {
      const n = MegstudioMagazine.autoFixPreflight(doc);
      if (n) fixes.push('Editorial auto-fix (' + n + ' steps)');
    }
    if (global.MegstudioProduction && MegstudioProduction.autoFixPreflight) {
      const prod = MegstudioProduction.autoFixPreflight(doc);
      if (prod && prod.length) fixes.push.apply(fixes, prod.slice(0, 8));
    }
    if (global.MegstudioLayout && MegstudioLayout.autoPaginateDocument) {
      const r = MegstudioLayout.autoPaginateDocument(doc);
      if (r && (r.changed || r.pagesCreated)) fixes.push('Auto-paginated overset text');
    }

    const report = runCommercialPreflight(doc);
    stampPreflight(doc, report);
    return { fixes: fixes, report: report };
  }

  function buildExportStampMeta(doc) {
    normalizePreflightDoc(doc);
    const pf = doc.preflight || {};
    let meta = '<meta name="megstudio-preflight-phase" content="2">';
    meta += '<meta name="megstudio-press-ready" content="' + (doc.pressReady ? 'true' : 'false') + '">';
    if (pf.at) meta += '<meta name="megstudio-preflight-at" content="' + esc(pf.at) + '">';
    meta += '<meta name="megstudio-preflight-errors" content="' + String(pf.errors || 0) + '">';
    meta += '<meta name="megstudio-preflight-warns" content="' + String(pf.warns || 0) + '">';
    if (pf.summary) meta += '<meta name="megstudio-preflight-summary" content="' + esc(pf.summary) + '">';
    return meta;
  }

  function openGateModal(doc, opts) {
    opts = opts || {};
    const report = runCommercialPreflight(doc);
    stampPreflight(doc, report);
    const overlay = global.document.createElement('div');
    overlay.className = 'meg-mag-overlay';
    const rows = report.issues.length
      ? report.issues.map(function (it) {
        return '<div class="meg-preflight-row meg-pf-' + esc(it.level) + '">' +
          '<span class="meg-pf-level">' + esc(it.level) + '</span>' +
          esc(it.msg) +
          (it.fixable ? ' <em class="meg-pf-fixable">fixable</em>' : '') +
          '</div>';
      }).join('')
      : '<div class="meg-preflight-ok">Press-ready — no issues.</div>';

    const canExport = report.ok && (opts.allowWarns !== false || report.pressReady || opts.forceWarnOk);
    let actions =
      '<button type="button" class="tb-btn meg-mag-close-btn">Close</button>' +
      '<button type="button" class="tb-btn meg-pf-autofix">Auto-fix</button>';
    if (report.ok && !report.pressReady && opts.onExport) {
      actions += '<button type="button" class="tb-btn meg-pf-export-warn">Export with warnings</button>';
    }
    if (report.pressReady && opts.onExport) {
      actions += '<button type="button" class="tb-btn primary meg-pf-export">Export press-ready</button>';
    }
    if (!report.ok) {
      actions += '<button type="button" class="tb-btn primary" disabled title="Clear blockers first">Export blocked</button>';
    }

    overlay.innerHTML =
      '<div class="meg-mag-modal meg-preflight-modal meg-gate-modal">' +
      '<div class="meg-mag-head"><strong>Commercial preflight</strong>' +
      '<button type="button" class="meg-mag-close">×</button></div>' +
      '<p class="meg-onboard-lead">' + esc(report.summary) +
      (doc.pressReady ? ' · Stamped press-ready' : '') +
      ' · Phase 2 gate</p>' +
      '<div class="meg-preflight-body">' + rows + '</div>' +
      '<div class="meg-mag-actions">' + actions + '</div></div>';

    global.document.body.appendChild(overlay);
    function close() { overlay.remove(); }
    overlay.querySelectorAll('.meg-mag-close, .meg-mag-close-btn').forEach(function (b) {
      b.addEventListener('click', close);
    });
    const fixBtn = overlay.querySelector('.meg-pf-autofix');
    if (fixBtn) {
      fixBtn.addEventListener('click', function () {
        const result = autoFixCommercial(doc);
        if (opts.onFixed) opts.onFixed(result);
        close();
        openGateModal(doc, opts);
      });
    }
    const exportReady = overlay.querySelector('.meg-pf-export');
    if (exportReady && opts.onExport) {
      exportReady.addEventListener('click', function () {
        stampPreflight(doc, runCommercialPreflight(doc));
        close();
        opts.onExport({ pressReady: true });
      });
    }
    const exportWarn = overlay.querySelector('.meg-pf-export-warn');
    if (exportWarn && opts.onExport) {
      exportWarn.addEventListener('click', function () {
        stampPreflight(doc, runCommercialPreflight(doc));
        close();
        opts.onExport({ pressReady: false, warned: true });
      });
    }
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    return { report: report, canExport: canExport };
  }

  /**
   * Gate an export. Returns true if export may proceed immediately.
   * On blockers, opens modal and returns false (export only via modal callbacks).
   */
  function gateExport(doc, opts) {
    opts = opts || {};
    const report = runCommercialPreflight(doc);
    stampPreflight(doc, report);

    if (report.pressReady) {
      if (opts.onPass) opts.onPass(report);
      return true;
    }
    if (report.ok && opts.skipWarnConfirm) {
      if (opts.onPass) opts.onPass(report);
      return true;
    }

    // Always show gate when not fully press-ready, or when errors block
    openGateModal(doc, {
      onFixed: opts.onFixed,
      onExport: function (info) {
        if (opts.onPass) opts.onPass(report, info);
      },
      allowWarns: true,
    });
    return false;
  }

  function preflightTools() {
    return [
      {
        id: 'preflight-gate',
        label: 'Commercial preflight',
        category: 'Print',
        desc: 'Phase 2 gate: resolution, bleed, overset, fonts, ICC, transparency — block or stamp.',
        run: function (ctx) {
          openGateModal(ctx.doc, {
            onFixed: function () { ctx.commit(); },
            onExport: null,
          });
          ctx.commit();
        },
      },
      {
        id: 'preflight-autofix',
        label: 'Preflight auto-fix (gate)',
        category: 'Print',
        desc: 'Fix bleed, marks, ICC, editorial basics; re-stamp press-ready status.',
        run: function (ctx) {
          const result = autoFixCommercial(ctx.doc);
          ctx.commit();
          ctx.toast(result.report.summary + ' · ' + result.fixes.length + ' fix(es)');
          openGateModal(ctx.doc, { onFixed: function () { ctx.commit(); } });
        },
      },
      {
        id: 'preflight-stamp',
        label: 'Re-run & stamp press-ready',
        category: 'Print',
        desc: 'Run commercial checks and stamp document pressReady metadata.',
        run: function (ctx) {
          const report = runCommercialPreflight(ctx.doc);
          stampPreflight(ctx.doc, report);
          ctx.commit();
          ctx.toast(report.summary);
        },
      },
    ];
  }

  // Stamp export HTML metadata
  if (global.MegstudioPrintshop && MegstudioPrintshop.buildPrintMetadataHead) {
    const origHead = MegstudioPrintshop.buildPrintMetadataHead;
    MegstudioPrintshop.buildPrintMetadataHead = function (presetId, title, doc) {
      let meta = origHead(presetId, title, doc);
      if (doc) meta += buildExportStampMeta(doc);
      return meta;
    };
  }

  global.MegstudioPreflight = {
    normalizePreflightDoc: normalizePreflightDoc,
    runCommercialPreflight: runCommercialPreflight,
    stampPreflight: stampPreflight,
    autoFixCommercial: autoFixCommercial,
    buildExportStampMeta: buildExportStampMeta,
    openGateModal: openGateModal,
    gateExport: gateExport,
    preflightTools: preflightTools,
  };
})(typeof window !== 'undefined' ? window : globalThis);
