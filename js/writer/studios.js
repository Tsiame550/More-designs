/**
 * writer/studios.js — Stamp / table / chart / signature / field customize pages.
 */
const WriterStudios = (/** Initialize the studios module in its private scope. */ () => {
  'use strict';

  let api = {};

  /** Compute $. Returns the result of document.getElementById. */
  function $(id) { return document.getElementById(id); }

  /** Show id and on. */
  function show(id, on) {
    const el = $(id);
    if (el) el.hidden = !on;
  }

  /** Compute editor. */
  function editor() {
    return api.getEditor && api.getEditor();
  }

  /** Compute stamp design from form. */
  function stampDesignFromForm() {
    const noFill = ($('st-nofill') || {}).checked;
    const noInner = ($('st-noinner') || {}).checked;
    const invert = ($('st-invert') || {}).checked;
    let ink = ($('st-ink') || {}).value || '#8B1E1E';
    let fill = noFill ? 'none' : (($('st-fill') || {}).value || '#ffffff');
    if (invert && fill !== 'none') {
      const tmp = ink; ink = fill; fill = tmp;
    }
    const shapeBtn = document.querySelector('#stamp-studio [data-shape].on');
    return (typeof WriterStamp !== 'undefined' ? WriterStamp.defaults : /** Reuse d. */ function (d) { return d; })({
      shape: shapeBtn ? shapeBtn.getAttribute('data-shape') : 'ring',
      ink: ink,
      textInk: ($('st-textink') || {}).value || ink,
      fill: fill,
      innerFill: noInner ? 'none' : (($('st-innerfill') || {}).value || '#ffffff'),
      center: ($('st-center') || {}).value || 'APPROVED',
      center2: ($('st-center2') || {}).value || '',
      outer: ($('st-outer') || {}).value || 'more',
      bottom: ($('st-bottom') || {}).value || '',
      sub: ($('st-sub') || {}).value || '',
      dateText: ($('st-date') || {}).value || '',
      serial: ($('st-serial') || {}).value || '',
      showOuter: !($('st-showouter') || {}).checked ? false : true,
      showCenter: ($('st-showcenter') || {}).checked !== false,
      showSub: ($('st-showsub') || {}).checked !== false,
      uppercase: ($('st-caps') || {}).checked !== false,
      italic: !!($('st-italic') || {}).checked,
      fontFamily: ($('st-font') || {}).value,
      fontWeight: Number(($('st-weightfont') || {}).value || 800),
      centerSize: Number(($('st-centersize') || {}).value || 16),
      outerSize: Number(($('st-outersize') || {}).value || 10),
      subSize: Number(($('st-subsize') || {}).value || 9),
      letterSpacing: Number(($('st-tracking') || {}).value || 1),
      arcSweep: Number(($('st-arcsweep') || {}).value || 240),
      weight: Number(($('st-weight') || {}).value || 4),
      dash: ($('st-dash') || {}).value || 'solid',
      rotate: Number(($('st-rotate') || {}).value || -8),
      size: Number(($('st-size') || {}).value || 180),
      opacity: Number(($('st-opacity') || {}).value || 100) / 100,
      rings: Number(($('st-rings') || {}).value || 2),
      ringGap: Number(($('st-ringgap') || {}).value || 12),
      scallops: Number(($('st-scallops') || {}).value || 18),
      corner: Number(($('st-corner') || {}).value || 16),
      ovalRatio: Number(($('st-oval') || {}).value || 72) / 100,
      bannerNotch: Number(($('st-notch') || {}).value || 10),
      emblem: ($('st-emblem') || {}).value || 'none',
      shadow: ($('st-shadow') || {}).value || 'none',
      align: ($('st-align') || {}).value || 'left',
      showCaption: !!($('st-caption') || {}).checked,
      invert: invert,
    });
  }

  /** Paint stamp. */
  function paintStamp() {
    const preview = $('stamp-preview');
    if (!preview || typeof WriterStamp === 'undefined') return;
    preview.innerHTML = WriterStamp.toSvg(stampDesignFromForm());
  }

  /** Apply stamp to form. */
  function applyStampToForm(d) {
    d = d || {};
    const set = /** Set id and val. */ function (id, val) { if ($(id) && val != null) $(id).value = val; };
    const check = /** Check id and on. */ function (id, on) { if ($(id)) $(id).checked = !!on; };
    set('st-ink', d.ink); set('st-textink', d.textInk || d.ink); set('st-fill', d.fill === 'none' ? '#ffffff' : d.fill);
    set('st-innerfill', d.innerFill === 'none' ? '#ffffff' : d.innerFill);
    check('st-nofill', !d.fill || d.fill === 'none'); check('st-noinner', !d.innerFill || d.innerFill === 'none');
    set('st-center', d.center); set('st-center2', d.center2); set('st-outer', d.outer);
    set('st-bottom', d.bottom); set('st-sub', d.sub); set('st-date', d.dateText); set('st-serial', d.serial);
    set('st-size', d.size); set('st-rotate', d.rotate); set('st-weight', d.weight);
    if (d.shape) {
      document.querySelectorAll('#stamp-studio [data-shape]').forEach(/** Apply b.classList.toggle and b.getAttribute to this entry. */ function (b) {
        b.classList.toggle('on', b.getAttribute('data-shape') === d.shape);
      });
    }
  }

  /** Compute table opts. Returns an object containing headerRow, headerCol, footerRow, firstCol, lastCol, numbered. */
  function tableOpts() {
    return {
      headerRow: !!($('tbl-header') || {}).checked,
      headerCol: !!($('tbl-headercol') || {}).checked,
      footerRow: !!($('tbl-footer') || {}).checked,
      firstCol: !!($('tbl-firstcol') || {}).checked,
      lastCol: !!($('tbl-lastcol') || {}).checked,
      numbered: !!($('tbl-numbered') || {}).checked,
      widthPct: Number(($('tbl-width') || {}).value || 100),
      tableAlign: ($('tbl-talign') || {}).value || 'stretch',
    };
  }

  /** Parse csv. Returns an object containing labels, values. */
  function parseCsv(text) {
    const lines = String(text || '').split(/\r?\n/).map(/** Trim the supplied value. */ function (l) { return l.trim(); }).filter(Boolean);
    const labels = [];
    const values = [];
    lines.forEach(/** Apply test and Number to this entry. */ function (line, i) {
      const parts = line.split(',').map(/** Trim the supplied value. */ function (p) { return p.trim(); });
      if (!parts.length) return;
      if (i === 0 && /[a-zA-Z]/.test(parts[1] || '') && Number.isNaN(Number(parts[1]))) return;
      labels.push(parts[0] || ('Item ' + (i + 1)));
      values.push(Number(parts[1]) || 0);
    });
    return { labels: labels.length ? labels : ['A', 'B', 'C'], values: values.length ? values : [40, 64, 88] };
  }

  /** Paint chart. */
  function paintChart() {
    const preview = $('cht-preview');
    if (!preview || typeof WriterChart === 'undefined') return;
    const csv = parseCsv(($('cht-csv') || {}).value);
    const block = {
      chartType: ($('cht-type') || {}).value || 'bar',
      title: ($('cht-title') || {}).value || '',
      color: ($('cht-color') || {}).value || '#1D4ED8',
      color2: ($('cht-color2') || {}).value || '#0F766E',
      labels: csv.labels,
      values: csv.values,
      width: 420,
      height: 200,
    };
    preview.innerHTML = WriterChart.toSvg(block, api.getDoc && api.getDoc());
  }

  /** Insert stamp. */
  function insertStamp() {
    const ed = editor();
    if (!ed) return;
    const design = stampDesignFromForm();
    const focused = ed.focusedBlock && ed.focusedBlock();
    if (focused && focused.type === 'stamp' && ed.updateStamp) ed.updateStamp(focused.id, { design: design, label: design.center });
    else ed.insertStamp(design.center, { design: design });
    show('stamp-studio', false);
  }

  /** Insert table. */
  function insertTable() {
    const ed = editor();
    if (!ed || !ed.insertTable) return;
    const rows = Number(($('tbl-rows') || {}).value || 3);
    const cols = Number(($('tbl-cols') || {}).value || 3);
    ed.insertTable(rows, cols, tableOpts());
    show('table-studio', false);
  }

  /** Insert chart. */
  function insertChart() {
    const ed = editor();
    if (!ed || !ed.insertChart) return;
    const csv = parseCsv(($('cht-csv') || {}).value);
    ed.insertChart({
      chartType: ($('cht-type') || {}).value || 'bar',
      title: ($('cht-title') || {}).value || '',
      color: ($('cht-color') || {}).value || '#1D4ED8',
      color2: ($('cht-color2') || {}).value || '#0F766E',
      labels: csv.labels,
      values: csv.values,
    });
    show('chart-studio', false);
  }

  /** Connect the supplied value. */
  function wire() {
    if (wire._done) return;
    wire._done = true;
    document.querySelectorAll('#stamp-studio [data-shape]').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
      btn.addEventListener('click', /** Handle click for btn; run document.querySelectorAll and btn.classList.add. */ function () {
        document.querySelectorAll('#stamp-studio [data-shape]').forEach(/** Apply b.classList.remove to this entry. */ function (b) { b.classList.remove('on'); });
        btn.classList.add('on');
        paintStamp();
      });
    });
    document.querySelectorAll('#stamp-studio [data-preset]').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
      btn.addEventListener('click', /** Handle click for btn; run $ and toUpperCase. */ function () {
        if ($('st-center')) $('st-center').value = (btn.getAttribute('data-preset') || 'approved').toUpperCase();
        paintStamp();
      });
    });
    const stampRoot = $('stamp-studio');
    if (stampRoot) stampRoot.addEventListener('input', paintStamp);
    if (stampRoot) stampRoot.addEventListener('change', paintStamp);
    $('stamp-back') && $('stamp-back').addEventListener('click', /** Handle click for $; run show. */ function () { show('stamp-studio', false); });
    $('stamp-insert') && $('stamp-insert').addEventListener('click', insertStamp);
    $('st-today') && $('st-today').addEventListener('click', /** Handle click for $; run Date and $. */ function () {
      const now = new Date();
      if ($('st-date')) $('st-date').value = now.toLocaleDateString();
      paintStamp();
    });

    $('table-back') && $('table-back').addEventListener('click', /** Handle click for $; run show. */ function () { show('table-studio', false); });
    $('table-insert') && $('table-insert').addEventListener('click', insertTable);

    $('cht-back') && $('cht-back').addEventListener('click', /** Handle click for $; run show. */ function () { show('chart-studio', false); });
    $('cht-insert') && $('cht-insert').addEventListener('click', insertChart);
    const cht = $('chart-studio');
    if (cht) cht.addEventListener('input', paintChart);
    if (cht) cht.addEventListener('change', paintChart);

    const signForm = $('sign-form');
    if (signForm) {
      signForm.addEventListener('submit', /** Handle submit for signForm; run editor and $. */ function (e) {
        const val = e.submitter && e.submitter.value;
        if (val !== 'ok') return;
        const ed = editor();
        if (!ed) return;
        const canvas = $('sign-pad');
        let src = '';
        try {
          if (canvas && canvas.getContext) {
            const empty = !canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.some(/** Exclude n against 0. */ function (n) { return n !== 0; });
            if (!empty) src = canvas.toDataURL('image/png');
          }
        } catch (_) {}
        ed.insertSignature({ name: ($('sign-name') || {}).value || '', src: src, method: src ? 'draw' : 'type' });
      });
    }
    const pad = $('sign-pad');
    if (pad && pad.getContext) {
      const ctx = pad.getContext('2d');
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      let drawing = false;
      pad.addEventListener('pointerdown', /** Handle pointerdown for pad; run pad.getBoundingClientRect and ctx.beginPath. */ function (e) {
        drawing = true;
        const r = pad.getBoundingClientRect();
        ctx.beginPath();
        ctx.moveTo((e.clientX - r.left) * (pad.width / r.width), (e.clientY - r.top) * (pad.height / r.height));
      });
      pad.addEventListener('pointermove', /** Handle pointermove for pad; run pad.getBoundingClientRect and ctx.lineTo. */ function (e) {
        if (!drawing) return;
        const r = pad.getBoundingClientRect();
        ctx.lineTo((e.clientX - r.left) * (pad.width / r.width), (e.clientY - r.top) * (pad.height / r.height));
        ctx.stroke();
      });
      window.addEventListener('pointerup', /** Handle pointerup for window; update drawing. */ function () { drawing = false; });
    }
    $('sign-clear') && $('sign-clear').addEventListener('click', /** Handle click for $; run $ and canvas.getContext.clearRect. */ function () {
      const canvas = $('sign-pad');
      if (canvas && canvas.getContext) canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    });

    const fieldForm = $('field-form');
    if (fieldForm) {
      fieldForm.addEventListener('submit', /** Handle submit for fieldForm; run editor and split. */ async function (e) {
        const val = e.submitter && e.submitter.value;
        if (val !== 'ok') return;
        const ed = editor();
        if (!ed || !ed.insertField) return;
        const optsText = (($('fld-opts') || {}).value || '').split(/\n/).map(/** Trim the supplied value. */ function (s) { return s.trim(); }).filter(Boolean);
        ed.insertField({
          kind: ($('fld-kind') || {}).value || 'text',
          label: ($('fld-label') || {}).value || 'Field',
          required: !!($('fld-req') || {}).checked,
          options: optsText,
        });
      });
    }
  }

  /** Open kind and opts. */
  async function open(kind, opts) {
    opts = opts || {};
    wire();
    if (kind === 'stamp') {
      const block = opts.block || (editor() && editor().focusedBlock && editor().focusedBlock());
      if (block && block.type === 'stamp' && block.design) applyStampToForm(block.design);
      show('stamp-studio', true);
      paintStamp();
      return;
    }
    if (kind === 'table') {
      show('table-studio', true);
      return;
    }
    if (kind === 'chart') {
      show('chart-studio', true);
      paintChart();
      return;
    }
    if (kind === 'sign') {
      const dlg = $('sign-dialog');
      if (dlg && dlg.showModal) dlg.showModal();
      return;
    }
    if (kind === 'field') {
      const dlg = $('field-dialog');
      if (dlg && dlg.showModal) dlg.showModal();
      return;
    }
    if (kind === 'qr') {
      const ed = editor();
      const v = await MoreDialog.prompt('QR value', location.href);
      if (v == null || !ed) return;
      const size = Number(await MoreDialog.prompt('Size (px)', '128') || 128);
      ed.insertQr(v, size);
      return;
    }
    if (kind === 'barcode') {
      const ed = editor();
      const v = await MoreDialog.prompt('Barcode value', '123456789012');
      if (v == null || !ed) return;
      ed.insertBarcode(v, {});
    }
  }

  /** Initialize next. */
  function init(next) {
    api = next || {};
    wire();
  }

  return { init: init, open: open };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterStudios = WriterStudios;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterStudios;
