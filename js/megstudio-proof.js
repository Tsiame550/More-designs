/* megstudio-proof.js — Phase 0: own the print proof (checklist + page sizes + ship proof) */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  const BUILTIN_SIZES = {
    letter:  { label: 'US Letter', width: 816, height: 1056 },
    a4:      { label: 'A4', width: 794, height: 1123 },
    a3:      { label: 'A3', width: 1123, height: 1587 },
    tabloid: { label: 'Tabloid spread', width: 1056, height: 816 },
    news:    { label: 'Newspaper tabloid', width: 768, height: 992 },
    custom:  { label: 'Custom', width: 816, height: 1056 },
  };

  function formatSize(doc) {
    if (!doc) return { width: 816, height: 1056, label: 'US Letter' };
    const fmt = doc.format || 'letter';
    if (fmt === 'custom') {
      return {
        width: Math.max(200, Number(doc.customWidth) || 816),
        height: Math.max(200, Number(doc.customHeight) || 1056),
        label: 'Custom ' + Math.round(doc.customWidth || 816) + '×' + Math.round(doc.customHeight || 1056),
      };
    }
    const f = (global.MegstudioData && MegstudioData.FORMATS[fmt]) || BUILTIN_SIZES[fmt];
    return f
      ? { width: f.width, height: f.height, label: f.label }
      : { width: 816, height: 1056, label: fmt };
  }

  function applyPageSize(doc, fmt, width, height) {
    if (!doc) return null;
    const formats = (global.MegstudioData && MegstudioData.FORMATS) || BUILTIN_SIZES;
    if (fmt === 'custom') {
      const w = Math.max(200, Math.round(Number(width) || doc.customWidth || 816));
      const h = Math.max(200, Math.round(Number(height) || doc.customHeight || 1056));
      doc.format = 'custom';
      doc.customWidth = w;
      doc.customHeight = h;
      (doc.pages || []).forEach(function (p) {
        p.width = w;
        p.height = h;
      });
      return formatSize(doc);
    }
    const f = formats[fmt];
    if (!f) return null;
    doc.format = fmt;
    (doc.pages || []).forEach(function (p) {
      p.width = f.width;
      p.height = f.height;
    });
    return formatSize(doc);
  }

  function prepareProofDoc(doc) {
    if (!doc) return doc;
    if (global.MegstudioData && MegstudioData.normalizeDocument) MegstudioData.normalizeDocument(doc);
    doc.showBleed = true;
    if (doc.bleedSize == null || doc.bleedSize < 3) doc.bleedSize = 9;
    if (!doc.printExport) doc.printExport = {};
    doc.printExport.marks = true;
    if (doc.printExport.impose == null) doc.printExport.impose = '';
    doc.safeZonePreview = true;
    if (global.MegstudioColor && MegstudioColor.preparePrintIntent) {
      MegstudioColor.preparePrintIntent(doc);
    }
    if (global.MegstudioPrint && MegstudioPrint.applyCanvasPrintModes) {
      MegstudioPrint.applyCanvasPrintModes(doc);
    }
    return doc;
  }

  function proofReadinessIssues(doc) {
    const issues = [];
    if (!doc) return issues;
    const size = formatSize(doc);
    issues.push({
      level: 'info',
      msg: 'Page size: ' + size.label + ' (' + size.width + '×' + size.height + ' px @ 96ppi).',
    });
    const bleed = global.MegstudioData ? MegstudioData.getBleedSize(doc) : (doc.bleedSize || 9);
    if (!doc.showBleed) {
      issues.push({ level: 'warn', msg: 'Bleed guides are off — turn them on before sending to a shop.' });
    }
    if (bleed < 9) {
      issues.push({ level: 'warn', msg: 'Bleed is ' + bleed + 'px — shops usually want ~9px+ (≈0.125").' });
    } else {
      issues.push({ level: 'info', msg: 'Bleed set to ' + bleed + 'px with crop + registration marks on print PDF.' });
    }
    const pages = doc.pages || [];
    if (!pages.length) {
      issues.push({ level: 'error', msg: 'No pages to proof.' });
      return issues;
    }
    pages.forEach(function (p, i) {
      if (!p.width || !p.height) {
        issues.push({ level: 'error', msg: 'Page ' + (i + 1) + ' is missing width/height.' });
      } else if (p.width !== size.width || p.height !== size.height) {
        issues.push({
          level: 'warn',
          msg: 'Page ' + (i + 1) + ' size (' + p.width + '×' + p.height + ') differs from document format.',
        });
      }
    });
    const masters = doc.masters || [];
    const linked = pages.filter(function (p) { return p.masterId; }).length;
    if (masters.length && linked) {
      issues.push({ level: 'info', msg: linked + ' page(s) use masters — masters flatten into print PDF.' });
    }
    let empty = 0;
    let tinyType = 0;
    let missingImg = 0;
    pages.forEach(function (page) {
      const content = (page.blocks || []).filter(function (b) {
        return b.type !== 'folio' && b.type !== 'pagenum';
      });
      if (!content.length) empty++;
      content.forEach(function (b) {
        if (b.type === 'image' && !b.src) missingImg++;
        if (b.text && (b.fontSize || 0) > 0 && b.fontSize < 8) tinyType++;
      });
    });
    if (empty) issues.push({ level: 'warn', msg: empty + ' empty page(s) — remove or fill before proof.' });
    if (missingImg) issues.push({ level: 'error', msg: missingImg + ' image frame(s) have no source.' });
    if (tinyType) issues.push({ level: 'warn', msg: tinyType + ' text block(s) under 8px — may vanish in print.' });
    return issues;
  }

  function runProofChecklist(doc) {
    const issues = proofReadinessIssues(doc);
    const seen = {};
    issues.forEach(function (i) { seen[i.level + '|' + i.msg] = true; });
    function pushUnique(list) {
      (list || []).forEach(function (i) {
        const key = i.level + '|' + i.msg;
        if (seen[key]) return;
        seen[key] = true;
        issues.push(i);
      });
    }
    if (global.MegstudioMagazine && MegstudioMagazine.runPreflight) {
      pushUnique(MegstudioMagazine.runPreflight(doc) || []);
    } else if (global.MegstudioPrint && MegstudioPrint.runPrintPreflight) {
      pushUnique((MegstudioPrint.runPrintPreflight(doc).issues) || []);
    }
    if (global.MegstudioColor && MegstudioColor.runColorPreflight) {
      pushUnique((MegstudioColor.runColorPreflight(doc).issues) || []);
    }
    const errors = issues.filter(function (i) { return i.level === 'error'; }).length;
    const warns = issues.filter(function (i) { return i.level === 'warn'; }).length;
    return {
      issues: issues,
      errors: errors,
      warns: warns,
      ok: errors === 0,
      readyLabel: errors
        ? errors + ' blocker(s)'
        : (warns ? warns + ' warning(s) — printable with review' : 'Ready for print proof'),
    };
  }

  function openProofChecklist(doc, opts) {
    opts = opts || {};
    const report = runProofChecklist(doc);
    const overlay = global.document.createElement('div');
    overlay.className = 'meg-mag-overlay';
    const rows = report.issues.length
      ? report.issues.map(function (it) {
        return '<div class="meg-preflight-row meg-pf-' + esc(it.level) + '"><span class="meg-pf-level">' +
          esc(it.level) + '</span>' + esc(it.msg) + '</div>';
      }).join('')
      : '<div class="meg-preflight-ok">No issues — ready for print proof.</div>';
    overlay.innerHTML =
      '<div class="meg-mag-modal meg-preflight-modal">' +
      '<div class="meg-mag-head"><strong>Print proof checklist</strong>' +
      '<button type="button" class="meg-mag-close">×</button></div>' +
      '<p class="meg-onboard-lead">' + esc(report.readyLabel) +
      ' · Cover: masthead to the trim, barcode inside the trim, type that holds on the picture.</p>' +
      '<div class="meg-preflight-body">' + rows + '</div>' +
      '<div class="meg-mag-actions">' +
      '<button type="button" class="tb-btn meg-mag-close-btn">Close</button>' +
      '<button type="button" class="tb-btn meg-proof-prepare">Enable bleed + marks</button>' +
      (opts.onShip
        ? '<button type="button" class="tb-btn primary meg-proof-ship"' + (report.ok ? '' : ' disabled') + '>Ship print proof</button>'
        : '') +
      '</div></div>';
    global.document.body.appendChild(overlay);
    function close() { overlay.remove(); }
    overlay.querySelectorAll('.meg-mag-close, .meg-mag-close-btn').forEach(function (b) {
      b.addEventListener('click', close);
    });
    const prep = overlay.querySelector('.meg-proof-prepare');
    if (prep) {
      prep.addEventListener('click', function () {
        prepareProofDoc(doc);
        if (opts.onPrepare) opts.onPrepare();
        close();
        openProofChecklist(doc, opts);
      });
    }
    const ship = overlay.querySelector('.meg-proof-ship');
    if (ship && opts.onShip) {
      ship.addEventListener('click', async function () {
        if (!report.ok) return;
        prepareProofDoc(doc);
        if (opts.onPrepare) opts.onPrepare();
        close();
        opts.onShip();
      });
    }
    overlay.addEventListener('click', async function (e) { if (e.target === overlay) close(); });
    return report;
  }

  async function promptCustomSize(doc) {
    const cur = formatSize(doc);
    const wIn = ((cur.width / 96) * 1).toFixed(2);
    const hIn = ((cur.height / 96) * 1).toFixed(2);
    const raw = await MoreDialog.prompt(
      'Custom page size in inches (width × height), e.g. 8.5 × 11',
      wIn + ' × ' + hIn
    );
    if (raw == null) return null;
    const parts = String(raw).split(/[x×,]/i).map(function (s) { return parseFloat(String(s).trim()); });
    if (parts.length < 2 || !(parts[0] > 0) || !(parts[1] > 0)) {
      await MoreDialog.alert('Enter two positive numbers, e.g. 11 × 17');
      return null;
    }
    const width = Math.round(parts[0] * 96);
    const height = Math.round(parts[1] * 96);
    return applyPageSize(doc, 'custom', width, height);
  }

  function proofTools() {
    return [
      {
        id: 'proof-checklist',
        label: 'Print proof checklist',
        category: 'Print',
        desc: 'Phase 0: bleed, marks, page size, missing images, tiny type.',
        run: function (ctx) {
          openProofChecklist(ctx.doc, {
            onPrepare: function () { ctx.commit(); },
            onShip: ctx.shipProof || null,
          });
        },
      },
      {
        id: 'proof-prepare',
        label: 'Enable proof marks',
        category: 'Print',
        desc: 'Turn on bleed guides, safe zone, and mark flags for export.',
        run: function (ctx) {
          prepareProofDoc(ctx.doc);
          ctx.commit();
          ctx.toast('Bleed + marks enabled');
        },
      },
      {
        id: 'proof-custom-size',
        label: 'Custom page size…',
        category: 'Print',
        desc: 'Set a custom trim size in inches.',
        run: async function (ctx) {
          const size = await promptCustomSize(ctx.doc);
          if (!size) return;
          ctx.commit();
          ctx.toast(size.label);
        },
      },
    ];
  }

  global.MegstudioProof = {
    formatSize: formatSize,
    applyPageSize: applyPageSize,
    prepareProofDoc: prepareProofDoc,
    proofReadinessIssues: proofReadinessIssues,
    runProofChecklist: runProofChecklist,
    openProofChecklist: openProofChecklist,
    promptCustomSize: promptCustomSize,
    proofTools: proofTools,
  };
})(typeof window !== 'undefined' ? window : global);
