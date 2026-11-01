/* megstudio-print.js — Print production: CMYK preview, imposition, ink, snapshots */
(function (global) {
  'use strict';

  
  function megInspectPrompt(label, def, opts) {
    if (typeof global !== 'undefined' && global.MegstudioInspect && global.MegstudioInspect.prompt) {
      return global.MegstudioInspect.prompt(label, def, opts);
    }
    if (typeof window !== 'undefined' && window.MegstudioInspect && window.MegstudioInspect.prompt) {
      return window.MegstudioInspect.prompt(label, def, opts);
    }
    const p = (typeof global !== 'undefined' && global.prompt) || (typeof window !== 'undefined' && window.prompt);
    return Promise.resolve(p ? p(label, def != null ? def : '') : null);
  }
function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function normalizePrintDoc(doc) {
    if (!doc) return doc;
    if (doc.cmykPreview == null) doc.cmykPreview = false;
    if (doc.safeZonePreview == null) doc.safeZonePreview = false;
    if (doc.overprintPreview == null) doc.overprintPreview = false;
    if (doc.impositionMode == null) doc.impositionMode = '';
    if (!Array.isArray(doc.snapshots)) doc.snapshots = [];
    return doc;
  }

  function applyCanvasPrintModes(doc) {
    if (!global.document) return;
    const stage = document.querySelector('.page-stage, .spread-host');
    if (!stage) return;
    stage.classList.toggle('meg-cmyk-preview', !!doc.cmykPreview);
    stage.classList.toggle('meg-safe-zone', !!doc.safeZonePreview);
    stage.classList.toggle('meg-overprint-preview', !!doc.overprintPreview);
    stage.classList.toggle('meg-imposition-2up', doc.impositionMode === '2up');
    stage.classList.toggle('meg-imposition-booklet', doc.impositionMode === 'booklet');
  }

  function checkFontEmbedding(doc) {
    const issues = [];
    if (!doc || !Array.isArray(doc.customFonts)) return issues;
    const usedFamilies = {};
    (doc.pages || []).forEach(function (p) {
      (p.blocks || []).forEach(function (b) {
        if (b.fontFamily) usedFamilies[b.fontFamily] = true;
      });
    });
    doc.customFonts.forEach(function (f) {
      if (!f.dataUrl) {
        issues.push({ level: 'error', msg: 'Custom font "' + f.label + '" is missing embedded data — re-upload before print.' });
      }
      const stack = f.label || '';
      let referenced = false;
      Object.keys(usedFamilies).forEach(function (fam) {
        if (fam.indexOf(stack) >= 0) referenced = true;
      });
      if (referenced && !f.dataUrl) {
        issues.push({ level: 'error', msg: 'Font "' + f.label + '" is used on the page but not embeddable.' });
      }
    });
    const webFonts = ['Geist', 'Fraunces', 'Georgia'];
    Object.keys(usedFamilies).forEach(function (fam) {
      const isWeb = webFonts.some(function (w) { return fam.indexOf(w) >= 0; });
      if (!isWeb && doc.customFonts.every(function (cf) { return fam.indexOf(cf.label) < 0; })) {
        issues.push({ level: 'warn', msg: 'Typeface "' + fam.split(',')[0].replace(/"/g, '') + '" may not embed in PDF — convert to outlines or upload a licensed file.' });
      }
    });
    return issues;
  }

  function estimateInkCoverage(doc) {
    let samples = 0;
    let dark = 0;
    (doc.pages || []).forEach(function (p) {
      (p.blocks || []).forEach(function (b) {
        const colors = [b.color, b.fill, b.stroke].filter(Boolean);
        colors.forEach(function (c) {
          if (typeof c !== 'string' || c.indexOf('#') !== 0) return;
          samples++;
          const hex = c.replace('#', '');
          if (hex.length < 6) return;
          const r = parseInt(hex.slice(0, 2), 16);
          const g = parseInt(hex.slice(2, 4), 16);
          const bl = parseInt(hex.slice(4, 6), 16);
          const lum = (0.299 * r + 0.587 * g + 0.114 * bl) / 255;
          if (lum < 0.45) dark++;
        });
      });
    });
    const pct = samples ? Math.round((dark / samples) * 100) : 0;
    return { samples: samples, darkPct: pct, heavy: pct > 55 };
  }

  function runPrintPreflight(doc) {
    const issues = [];
    normalizePrintDoc(doc);
    issues.push.apply(issues, checkFontEmbedding(doc));
    const ink = estimateInkCoverage(doc);
    if (ink.heavy) {
      issues.push({ level: 'warn', msg: 'Estimated heavy ink coverage (~' + ink.darkPct + '% dark fills) — review solids for newsprint.' });
    }
  if (!doc.showBleed) {
      issues.push({ level: 'info', msg: 'Enable bleed guides to verify trim and live area before print.' });
    }
    const bleed = global.MegstudioData ? MegstudioData.getBleedSize(doc) : 9;
    if (bleed < 3) {
      issues.push({ level: 'warn', msg: 'Bleed size is very small (' + bleed + 'px) — use 9px+ for professional print.' });
    }
    (doc.pages || []).forEach(function (page, pi) {
      const m = page.margin || 56;
      (page.blocks || []).forEach(function (b) {
        if (b.type === 'image' && b.src && (b.x < m - bleed || b.y < m - bleed)) {
          issues.push({ level: 'warn', msg: 'Page ' + (pi + 1) + ': image extends into bleed — verify trim.' });
        }
      });
    });
    return { issues: issues, ink: ink };
  }

  function renderTableHtml(b) {
    const data = Array.isArray(b.tableData) && b.tableData.length
      ? b.tableData
      : [['Column A', 'Column B'], ['Row 1', 'Row 1'], ['Row 2', 'Row 2']];
    const header = b.tableHeader !== false;
    const rows = data.map(function (row, ri) {
      const tag = header && ri === 0 ? 'th' : 'td';
      const cells = (row || []).map(function (cell) {
        return '<' + tag + '>' + esc(cell == null ? '' : cell) + '</' + tag + '>';
      }).join('');
      return '<tr>' + cells + '</tr>';
    }).join('');
    return '<table class="meg-table" style="width:100%;height:100%;border-collapse:collapse;font-size:' +
      (b.fontSize || 12) + 'px;font-family:' + esc(b.fontFamily || 'Geist, sans-serif') + '">' + rows + '</table>';
  }

  function createTableBlock(opts) {
    if (!global.MegstudioData) return null;
    const rows = (opts && opts.rows) || 3;
    const cols = (opts && opts.cols) || 3;
    const data = [];
    for (let r = 0; r < rows; r++) {
      const row = [];
      for (let c = 0; c < cols; c++) {
        row.push(r === 0 ? 'Header ' + (c + 1) : 'Cell ' + r + '-' + (c + 1));
      }
      data.push(row);
    }
    return MegstudioData.createBlock('table', Object.assign({
      width: cols * 100,
      height: rows * 32 + 8,
      tableData: data,
      tableHeader: true,
      fontSize: 12,
    }, opts || {}));
  }

  function insertNewspaperWidget(page, kind, x, y) {
    if (!page || !global.MegstudioData) return null;
    const presets = {
      weather: {
        type: 'sidebar', x: x, y: y, width: 180, height: 100,
        text: 'TODAY\nSunny · 72°F / 22°C\nH: 78°  L: 65°\nWind NW 8 mph',
        fontSize: 11, lineHeight: 1.35, fill: '#F0F9FF',
      },
      stocks: {
        type: 'credit', x: x, y: y, width: 260, height: 22,
        text: 'DJI +0.4%  ·  S&P +0.2%  ·  NASDAQ +0.6%  ·  FTSE −0.1%',
        fontSize: 10, color: '#374151', align: 'center',
      },
      wire: {
        type: 'kicker', x: x, y: y, width: 320, height: 20,
        text: 'WIRE — City council approves transit expansion plan',
        fontSize: 10, letterSpacing: 1, color: '#000000',
      },
    };
    const p = presets[kind] || presets.wire;
    const nb = MegstudioData.createBlock(p.type, p);
    nb.zIndex = MegstudioData.nextZIndex(page);
    page.blocks.push(nb);
    return nb;
  }

  function saveSnapshot(doc, label) {
    normalizePrintDoc(doc);
    const snap = {
      id: 'snap-' + Date.now().toString(36),
      label: label || ('Snapshot ' + (doc.snapshots.length + 1)),
      at: new Date().toISOString(),
      data: JSON.parse(JSON.stringify(doc)),
    };
    delete snap.data.snapshots;
    doc.snapshots.unshift(snap);
    if (doc.snapshots.length > 20) doc.snapshots.length = 20;
    return snap;
  }

  function restoreSnapshot(doc, snapshotId) {
    const snap = (doc.snapshots || []).find(function (s) { return s.id === snapshotId; });
    if (!snap || !snap.data) return false;
    const keepSnaps = doc.snapshots;
    const restored = JSON.parse(JSON.stringify(snap.data));
    Object.keys(doc).forEach(function (k) { delete doc[k]; });
    Object.assign(doc, restored);
    doc.snapshots = keepSnaps;
    if (global.MegstudioData) MegstudioData.normalizeDocument(doc);
    return true;
  }

  function openSnapshotModal(doc, onRestore) {
    normalizePrintDoc(doc);
    const overlay = global.document.createElement('div');
    overlay.className = 'meg-mag-overlay';
    const rows = (doc.snapshots || []).length
      ? doc.snapshots.map(function (s) {
        return '<button type="button" class="meg-snapshot-row" data-snap="' + esc(s.id) + '">' +
          '<strong>' + esc(s.label) + '</strong><small>' + esc(s.at.replace('T', ' ').slice(0, 16)) + '</small></button>';
      }).join('')
      : '<div class="meg-preflight-ok">No snapshots yet. Save one before major edits.</div>';
    overlay.innerHTML =
      '<div class="meg-mag-modal"><div class="meg-mag-head"><strong>Issue snapshots</strong>' +
      '<button type="button" class="meg-mag-close">×</button></div>' +
      '<div class="meg-snapshot-list">' + rows + '</div>' +
      '<div class="meg-mag-actions">' +
      '<button type="button" class="tb-btn meg-snap-save">Save snapshot</button>' +
      '<button type="button" class="tb-btn meg-mag-close-btn">Close</button></div></div>';
    global.document.body.appendChild(overlay);
    function close() { overlay.remove(); }
    overlay.querySelector('.meg-mag-close').addEventListener('click', close);
    overlay.querySelector('.meg-mag-close-btn').addEventListener('click', close);
    overlay.querySelector('.meg-snap-save').addEventListener('click', async function () {
      const label = await megInspectPrompt('Snapshot label', 'Before redesign');
      if (label == null) return;
      saveSnapshot(doc, label.trim() || 'Snapshot');
      if (onRestore) onRestore('saved');
      close();
    });
    overlay.querySelectorAll('[data-snap]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        if (!await MoreDialog.confirm('Restore this snapshot? Current edits will be replaced.')) return;
        if (restoreSnapshot(doc, btn.dataset.snap) && onRestore) onRestore('restored');
        close();
      });
    });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
  }

  function openInkReport(doc) {
    const report = runPrintPreflight(doc);
    const overlay = global.document.createElement('div');
    overlay.className = 'meg-mag-overlay';
    const rows = report.issues.map(function (it) {
      return '<div class="meg-preflight-row meg-pf-' + it.level + '"><span class="meg-pf-level">' + it.level + '</span>' + it.msg + '</div>';
    }).join('');
    overlay.innerHTML =
      '<div class="meg-mag-modal meg-preflight-modal"><div class="meg-mag-head"><strong>Print production report</strong>' +
      '<button type="button" class="meg-mag-close">×</button></div>' +
      '<div class="meg-preflight-body"><p class="meg-onboard-lead">Ink estimate: ~' + report.ink.darkPct + '% dark coverage from ' + report.ink.samples + ' color samples.</p>' +
      rows + '</div><div class="meg-mag-actions"><button type="button" class="tb-btn meg-mag-close-btn">Close</button></div></div>';
    global.document.body.appendChild(overlay);
    function close() { overlay.remove(); }
    overlay.querySelectorAll('.meg-mag-close, .meg-mag-close-btn').forEach(function (b) { b.addEventListener('click', close); });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
  }

  function printTools() {
    return [
      {
        id: 'print-cmyk',
        label: 'CMYK preview',
        category: 'Print',
        desc: 'Simulate CMYK color shift on the canvas (screen approximation).',
        run: async function (ctx) {
          ctx.doc.cmykPreview = !ctx.doc.cmykPreview;
          applyCanvasPrintModes(ctx.doc);
          ctx.commit();
          ctx.toast(ctx.doc.cmykPreview ? 'CMYK preview on' : 'CMYK preview off');
        },
      },
      {
        id: 'print-safe-zone',
        label: 'Safe zone guides',
        category: 'Print',
        desc: 'Show inner safe area inside margins for live copy.',
        run: async function (ctx) {
          ctx.doc.safeZonePreview = !ctx.doc.safeZonePreview;
          applyCanvasPrintModes(ctx.doc);
          ctx.commit();
          ctx.toast(ctx.doc.safeZonePreview ? 'Safe zone on' : 'Safe zone off');
        },
      },
      {
        id: 'print-font-embed',
        label: 'Font embedding check',
        category: 'Print',
        desc: 'Verify custom fonts are embeddable for PDF export.',
        run: async function (ctx) {
          const issues = checkFontEmbedding(ctx.doc);
          if (!issues.length) { ctx.toast('All fonts look embeddable.'); return; }
          openInkReport(ctx.doc);
        },
      },
      {
        id: 'print-ink',
        label: 'Ink coverage report',
        category: 'Print',
        desc: 'Estimate heavy ink areas from fill and text colors.',
        run: async function (ctx) { openInkReport(ctx.doc); },
      },
      {
        id: 'print-2up',
        label: 'Imposition 2-up',
        category: 'Print',
        desc: 'Preview facing pages side by side for sheet imposition.',
        run: async function (ctx) {
          ctx.doc.impositionMode = ctx.doc.impositionMode === '2up' ? '' : '2up';
          if (ctx.doc.impositionMode) ctx.doc.cmykPreview = false;
          applyCanvasPrintModes(ctx.doc);
          ctx.commit();
          ctx.toast(ctx.doc.impositionMode ? '2-up imposition preview' : 'Imposition off');
        },
      },
      {
        id: 'print-booklet',
        label: 'Booklet imposition',
        category: 'Print',
        desc: 'Preview saddle-stitch spread pairing on canvas.',
        run: async function (ctx) {
          ctx.doc.impositionMode = ctx.doc.impositionMode === 'booklet' ? '' : 'booklet';
          applyCanvasPrintModes(ctx.doc);
          ctx.commit();
          ctx.toast(ctx.doc.impositionMode ? 'Booklet preview on' : 'Booklet preview off');
        },
      },
      {
        id: 'print-bleed-check',
        label: 'Bleed & trim check',
        category: 'Print',
        desc: 'Enable bleed guides and run trim-area warnings.',
        run: async function (ctx) {
          ctx.doc.showBleed = true;
          document.getElementById('btn-toggle-bleed').classList.add('active');
          const report = runPrintPreflight(ctx.doc);
          const warns = report.issues.filter(function (i) { return i.level === 'warn' || i.level === 'error'; });
          ctx.commit();
          ctx.toast(warns.length ? warns.length + ' bleed/trim note(s) — see ink report' : 'Bleed guides on — no trim issues');
          if (warns.length) openInkReport(ctx.doc);
        },
      },
      {
        id: 'print-overprint',
        label: 'Overprint preview',
        category: 'Print',
        desc: 'Highlight overlapping dark fills to spot overprint risk.',
        run: async function (ctx) {
          ctx.doc.overprintPreview = !ctx.doc.overprintPreview;
          applyCanvasPrintModes(ctx.doc);
          ctx.commit();
          ctx.toast(ctx.doc.overprintPreview ? 'Overprint preview on' : 'Overprint preview off');
        },
      },
      {
        id: 'print-pdf-marks',
        label: 'Print PDF (crop marks)',
        category: 'Print',
        desc: 'Export PDF with bleed area and corner crop marks.',
        run: async function (ctx) {
          const btn = document.getElementById('btn-export-print-pdf');
          if (btn) btn.click();
          else ctx.toast('Print PDF unavailable.');
        },
      },
      {
        id: 'print-snapshot',
        label: 'Issue snapshot',
        category: 'Print',
        desc: 'Save or restore a full-document version before print.',
        run: async function (ctx) {
          openSnapshotModal(ctx.doc, function (action) {
            if (action === 'restored') ctx.commit();
            else ctx.scheduleSave && ctx.scheduleSave();
            ctx.toast(action === 'restored' ? 'Snapshot restored' : 'Snapshot saved');
          });
        },
      },
      {
        id: 'print-wire',
        label: 'Wire brief line',
        category: 'Print',
        desc: 'Insert a newspaper wire-service headline strip.',
        run: async function (ctx) {
          const page = ctx.page();
          if (!page) return;
          insertNewspaperWidget(page, 'wire', 56, 140);
          ctx.commit();
          ctx.toast('Wire brief placed.');
        },
      },
      {
        id: 'print-weather',
        label: 'Weather box',
        category: 'Print',
        desc: 'Insert a compact weather sidebar for newspaper fronts.',
        run: async function (ctx) {
          const page = ctx.page();
          if (!page) return;
          const sz = page.width || 816;
          insertNewspaperWidget(page, 'weather', sz - 236, 56);
          ctx.commit();
          ctx.toast('Weather box placed.');
        },
      },
      {
        id: 'print-stocks',
        label: 'Stock ticker',
        category: 'Print',
        desc: 'Insert a markets ticker line for finance pages.',
        run: async function (ctx) {
          const page = ctx.page();
          if (!page) return;
          insertNewspaperWidget(page, 'stocks', 56, 48);
          ctx.commit();
          ctx.toast('Stock ticker placed.');
        },
      },
    ];
  }

  global.MegstudioPrint = {
    normalizePrintDoc: normalizePrintDoc,
    applyCanvasPrintModes: applyCanvasPrintModes,
    checkFontEmbedding: checkFontEmbedding,
    estimateInkCoverage: estimateInkCoverage,
    runPrintPreflight: runPrintPreflight,
    renderTableHtml: renderTableHtml,
    createTableBlock: createTableBlock,
    saveSnapshot: saveSnapshot,
    restoreSnapshot: restoreSnapshot,
    openSnapshotModal: openSnapshotModal,
    printTools: printTools,
  };
})(typeof window !== 'undefined' ? window : globalThis);
