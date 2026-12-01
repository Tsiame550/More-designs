/* PhotoLab selection editor, shared by the embedded and standalone PhotoLab workspace. */
(/** Initialize the photolab selection module in its private scope. */ function (global) {
  'use strict';

  /** Compute combine mask. Returns output. */
  function combineMask(previous, incoming, mode) {
    const output = new Uint8ClampedArray(previous.length);
    for (let i = 0; i < output.length; i++) {
      output[i] = mode === 'add' ? Math.max(previous[i], incoming[i])
        : mode === 'subtract' ? Math.max(0, previous[i] - incoming[i]) : incoming[i];
    }
    return output;
  }

  /** Compute adjust pixels. Returns output. */
  function adjustPixels(pixels, mask, exposure, saturation, erase) {
    const output = new Uint8ClampedArray(pixels);
    const gain = Math.pow(2, exposure / 50);
    const sat = 1 + saturation / 100;
    for (let i = 0; i < mask.length; i++) {
      const weight = mask[i] / 255;
      if (!weight) continue;
      const p = i * 4;
      if (erase) { output[p + 3] = pixels[p + 3] * (1 - weight); continue; }
      const luminance = pixels[p] * 0.2126 + pixels[p + 1] * 0.7152 + pixels[p + 2] * 0.0722;
      for (let c = 0; c < 3; c++) {
        const value = Math.max(0, Math.min(255, (luminance + (pixels[p + c] - luminance) * sat) * gain));
        output[p + c] = pixels[p + c] + (value - pixels[p + c]) * weight;
      }
    }
    return output;
  }

  /** Compute install style. */
  function installStyle() {
    if (document.getElementById('pl-selection-style')) return;
    const style = document.createElement('style');
    style.id = 'pl-selection-style';
    style.textContent = `
      .pls-dialog{margin:auto;inset:0;width:min(1200px,calc(100vw - 24px));height:calc(100vh - 24px);max-height:none;max-width:none;padding:0;border:1px solid #555;border-radius:12px;background:#17191d;color:#eee;font:13px system-ui}
      .pls-dialog::backdrop{background:rgba(0,0,0,.65)}
      .pls-shell{height:100%;display:flex;flex-direction:column}.pls-head,.pls-tools,.pls-footer{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px 16px;border-bottom:1px solid #3b3e45}.pls-head strong{flex:1}.pls-dialog button,.pls-dialog select{font:inherit;padding:7px 11px;border:1px solid #535862;border-radius:6px;background:#292c33;color:#fff;cursor:pointer}.pls-dialog button:disabled{opacity:.4;cursor:default}.pls-dialog button:focus-visible,.pls-dialog select:focus-visible{outline:2px solid #b69aff;outline-offset:2px}.pls-dialog button[aria-pressed=true]{border-color:#b69aff;background:#49316e}.pls-dialog .pls-primary{background:#e5d7ff;color:#20112e;border-color:#e5d7ff}.pls-tools label{display:flex;align-items:center;gap:6px}.pls-tools input[type=number]{width:55px;padding:6px;border:1px solid #535862;border-radius:5px;background:#292c33;color:#fff;font:inherit}.pls-viewport{min-height:0;flex:1;overflow:auto;display:flex;align-items:safe center;justify-content:safe center;padding:16px;background:#101114}.pls-stage{position:relative;line-height:0;flex:none;background:repeating-conic-gradient(#30343a 0% 25%,#24272d 0% 50%) 50%/18px 18px;touch-action:none;cursor:crosshair}.pls-stage canvas{display:block;width:100%;height:100%}.pls-stage svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}.pls-ants{fill:none;stroke:#fff;stroke-width:1.5;stroke-dasharray:5 5;animation:pls-march .65s linear infinite}.pls-outline{fill:none;stroke:#111;stroke-width:2}.pls-draft{fill:rgba(174,130,255,.12);stroke:#c5a4ff;stroke-width:1;stroke-dasharray:4 3}.pls-footer{border-top:1px solid #3b3e45;border-bottom:0}.pls-footer [role=status]{flex:1;color:#c5c8d0}.pls-adjust{border-top:1px solid #3b3e45}.pls-adjust label{flex:1;min-width:180px}.pls-adjust input[type=range]{flex:1;min-width:60px;accent-color:#c5a4ff}@keyframes pls-march{to{stroke-dashoffset:-10}}@media(prefers-reduced-motion:reduce){.pls-ants{animation:none}}`;
    document.head.appendChild(style);
  }

  /** Open options. Returns a new Promise value. */
  async function open(options) {
    options = options || {};
    installStyle();
    const image = await global.moreImageOps.loadImage(options.src);
    const width = image.naturalWidth || image.width, height = image.naturalHeight || image.height;
    if (!width || !height || width * height > 16000000) throw new Error('Selection editing supports photos up to 16 megapixels. Resize this photo first.');
    const previousFocus = document.activeElement;
    const dialog = document.createElement('dialog');
    dialog.className = 'pls-dialog';
    dialog.setAttribute('aria-label', 'PhotoLab selected area editor');
    dialog.innerHTML = '<div class="pls-shell"><header class="pls-head"><strong>PhotoLab · Selected area</strong><button type="button" data-action="cancel">Cancel</button><button type="button" class="pls-primary" data-action="apply">Apply photo</button></header>' +
      '<div class="pls-tools"><button type="button" data-tool="rectangle" aria-pressed="true">Rectangle</button><button type="button" data-tool="lasso" aria-pressed="false">Lasso</button><label>Selection <select data-mode aria-label="Selection mode"><option value="replace">Replace</option><option value="add">Add</option><option value="subtract">Subtract</option></select></label><label>Feather <input data-feather aria-label="Feather pixels" type="number" min="0" max="80" value="0"> px</label><button type="button" data-action="all">Select all</button><button type="button" data-action="none">Deselect</button><button type="button" data-action="invert">Invert</button><button type="button" data-action="undo">Undo</button><button type="button" data-action="redo">Redo</button><label>Zoom <select data-zoom aria-label="Photo zoom"><option value="fit">Fit</option><option value="1">100%</option><option value="2">200%</option><option value="4">400%</option><option value="8">800%</option></select></label></div>' +
      '<div class="pls-viewport"><div class="pls-stage"><canvas aria-label="Photo selection canvas"></canvas><svg aria-hidden="true"><path class="pls-outline" vector-effect="non-scaling-stroke"></path><path class="pls-ants" vector-effect="non-scaling-stroke"></path><path class="pls-draft" vector-effect="non-scaling-stroke"></path></svg></div></div>' +
      '<div class="pls-tools pls-adjust"><label>Exposure <input data-exposure aria-label="Selected exposure" type="range" min="-100" max="100" value="0"><output data-exposure-value>0</output></label><label>Saturation <input data-saturation aria-label="Selected saturation" type="range" min="-100" max="100" value="0"><output data-saturation-value>0</output></label><button type="button" data-action="adjust">Apply adjustment</button><button type="button" data-action="erase">Erase selected</button></div><footer class="pls-footer"><span role="status">Draw around the area you want to edit. Outside pixels stay unchanged.</span><span>' + width + ' × ' + height + '</span></footer></div>';
    const canvas = dialog.querySelector('canvas');
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(image, 0, 0);
    let pixels;
    try { pixels = ctx.getImageData(0, 0, width, height).data; }
    catch (_) { throw new Error('This photo does not allow pixel editing. Upload a copy to your library first.'); }
    let mask = new Uint8ClampedArray(width * height);
    let tool = 'rectangle', pointer = null, dirty = false, busy = false, count = 0;
    const undo = [], redo = [];
    const historyLimit = Math.max(1, Math.min(8, Math.floor(96000000 / (width * height * 5))));
    const stage = dialog.querySelector('.pls-stage');
    const svg = dialog.querySelector('svg');
    const exposure = dialog.querySelector('[data-exposure]'), saturation = dialog.querySelector('[data-saturation]');
    const status = dialog.querySelector('[role=status]');
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    /** Compute fit. */
    function fit() {
      const viewport = dialog.querySelector('.pls-viewport');
      const selectedZoom = dialog.querySelector('[data-zoom]').value;
      const scale = selectedZoom === 'fit' ? Math.min(1, (viewport.clientWidth - 32) / width, (viewport.clientHeight - 32) / height) : Number(selectedZoom);
      stage.style.width = Math.max(1, width * scale) + 'px'; stage.style.height = Math.max(1, height * scale) + 'px';
    }
    /** Compute checkpoint. */
    function checkpoint() {
      undo.push({ pixels: new Uint8ClampedArray(pixels), mask: mask.slice(), dirty: dirty });
      if (undo.length > historyLimit) undo.shift();
      redo.length = 0;
    }
    /** Clear sliders. */
    function clearSliders() { exposure.value = saturation.value = '0'; }
    /** Compute preview. */
    function preview() {
      const rendered = adjustPixels(pixels, mask, Number(exposure.value), Number(saturation.value));
      ctx.putImageData(new ImageData(rendered, width, height), 0, 0);
      dialog.querySelector('[data-exposure-value]').textContent = exposure.value;
      dialog.querySelector('[data-saturation-value]').textContent = saturation.value;
    }
    /** Compute outline. */
    function outline() {
      count = 0;
      const scale = Math.min(1, 768 / Math.max(width, height));
      const w = Math.max(1, Math.round(width * scale)), h = Math.max(1, Math.round(height * scale));
      const small = new Uint8Array(w * h);
      for (let i = 0; i < mask.length; i++) if (mask[i]) count++;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) small[y * w + x] = mask[Math.min(height - 1, Math.floor(y / scale)) * width + Math.min(width - 1, Math.floor(x / scale))] >= 128 ? 1 : 0;
      let path = '';
      /** Compute edge. */
      function edge(x1, y1, x2, y2) { path += 'M' + (x1 / scale).toFixed(1) + ',' + (y1 / scale).toFixed(1) + 'L' + (x2 / scale).toFixed(1) + ',' + (y2 / scale).toFixed(1); }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (!small[y * w + x]) continue;
        if (!x || !small[y * w + x - 1]) edge(x, y, x, y + 1);
        if (x === w - 1 || !small[y * w + x + 1]) edge(x + 1, y, x + 1, y + 1);
        if (!y || !small[(y - 1) * w + x]) edge(x, y, x + 1, y);
        if (y === h - 1 || !small[(y + 1) * w + x]) edge(x, y + 1, x + 1, y + 1);
      }
      dialog.querySelector('.pls-outline').setAttribute('d', path);
      dialog.querySelector('.pls-ants').setAttribute('d', path);
      [exposure, saturation, dialog.querySelector('[data-action="adjust"]'), dialog.querySelector('[data-action="erase"]')].forEach(/** Update node.disabled from the current entry. */ function (node) { node.disabled = !count; });
      dialog.querySelector('[data-action="undo"]').disabled = !undo.length;
      dialog.querySelector('[data-action="redo"]').disabled = !redo.length;
      status.textContent = count ? Math.round(count / mask.length * 100) + '% selected · edits affect this area only.' : 'Draw a rectangle or lasso around the area you want to edit.';
    }
    /** Commit adjustment. */
    function commitAdjustment(erase) {
      if (!count || (!erase && !Number(exposure.value) && !Number(saturation.value))) return;
      checkpoint();
      pixels = adjustPixels(pixels, mask, Number(exposure.value), Number(saturation.value), erase);
      dirty = true;
      clearSliders(); preview(); outline();
    }
    /** Compute point. Returns an object containing x, y. */
    function point(event) {
      const rect = stage.getBoundingClientRect();
      return { x: Math.max(0, Math.min(width, (event.clientX - rect.left) * width / rect.width)), y: Math.max(0, Math.min(height, (event.clientY - rect.top) * height / rect.height)) };
    }
    stage.addEventListener('pointerdown', /** Handle pointerdown for stage; run event.preventDefault and commitAdjustment. */ function (event) {
      if (event.button !== 0 || busy) return;
      event.preventDefault();
      commitAdjustment(false);
      stage.setPointerCapture(event.pointerId);
      pointer = { id: event.pointerId, points: [point(event)], mode: event.altKey ? 'subtract' : event.shiftKey ? 'add' : dialog.querySelector('[data-mode]').value };
    });
    stage.addEventListener('pointermove', /** Handle pointermove for stage; run point and dialog.querySelector.setAttribute. */ function (event) {
      if (!pointer || pointer.id !== event.pointerId) return;
      const p = point(event), points = pointer.points;
      if (tool === 'rectangle') points[1] = p;
      else points.push(p);
      const start = points[0];
      const path = tool === 'rectangle' ? 'M' + start.x + ',' + start.y + 'H' + p.x + 'V' + p.y + 'H' + start.x + 'Z'
        : points.map(/** Complete points.map. */ function (v, i) { return (i ? 'L' : 'M') + v.x + ',' + v.y; }).join('') + 'Z';
      dialog.querySelector('.pls-draft').setAttribute('d', path);
    });
    stage.addEventListener('pointerup', /** Handle pointerup for stage; run dialog.querySelector.setAttribute and dialog.querySelector. */ function (event) {
      if (!pointer || pointer.id !== event.pointerId) return;
      const gesture = pointer; pointer = null;
      dialog.querySelector('.pls-draft').setAttribute('d', '');
      const end = point(event), start = gesture.points[0];
      if (Math.hypot(start.x - end.x, start.y - end.y) < 2 && gesture.points.length < 3) return;
      const selection = document.createElement('canvas'); selection.width = width; selection.height = height;
      const paint = selection.getContext('2d', { willReadFrequently: true });
      paint.fillStyle = '#fff';
      const feather = Math.max(0, Math.min(80, Number(dialog.querySelector('[data-feather]').value) || 0));
      if (feather) paint.filter = 'blur(' + feather + 'px)';
      if (tool === 'rectangle') paint.fillRect(Math.min(start.x, end.x), Math.min(start.y, end.y), Math.abs(end.x - start.x), Math.abs(end.y - start.y));
      else { paint.beginPath(); gesture.points.forEach(/** Apply paint.lineTo and paint.moveTo to this entry. */ function (p, i) { if (i) paint.lineTo(p.x, p.y); else paint.moveTo(p.x, p.y); }); paint.closePath(); paint.fill(); }
      const data = paint.getImageData(0, 0, width, height).data;
      const incoming = new Uint8ClampedArray(mask.length);
      for (let i = 0; i < incoming.length; i++) incoming[i] = data[i * 4 + 3];
      checkpoint(); mask = combineMask(mask, incoming, gesture.mode); outline();
    });
    stage.addEventListener('pointercancel', /** Handle pointercancel for stage; run dialog.querySelector.setAttribute and dialog.querySelector. */ function () { pointer = null; dialog.querySelector('.pls-draft').setAttribute('d', ''); });
    dialog.querySelector('[data-zoom]').addEventListener('change', fit);
    exposure.addEventListener('input', preview); saturation.addEventListener('input', preview);
    dialog.querySelectorAll('[data-tool]').forEach(/** Apply button.addEventListener to this entry. */ function (button) { button.addEventListener('click', /** Handle click for button; run dialog.querySelectorAll. */ function () { tool = button.dataset.tool; dialog.querySelectorAll('[data-tool]').forEach(/** Apply node.setAttribute and String to this entry. */ function (node) { node.setAttribute('aria-pressed', String(node === button)); }); }); });
    document.body.appendChild(dialog); dialog.showModal();
    fit(); outline();
    const observer = new ResizeObserver(fit); observer.observe(dialog.querySelector('.pls-viewport'));
    return new Promise(/** Connect completion and rejection for the open promise. */ function (resolve) {
      /** Close the supplied value. */
      function close() { if (!busy) dialog.close(); }
      dialog.addEventListener('cancel', /** Handle cancel for dialog; run event.preventDefault. */ function (event) { if (busy) event.preventDefault(); });
      dialog.addEventListener('close', /** Handle close for dialog; run observer.disconnect and dialog.remove. */ function () { observer.disconnect(); dialog.remove(); if (previousFocus && previousFocus.isConnected) previousFocus.focus(); resolve(); }, { once: true });
      dialog.addEventListener('keydown', /** Handle keydown for dialog; run event.stopPropagation and event.key.toLowerCase. */ function (event) { event.stopPropagation(); if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); dialog.querySelector('[data-action="' + (event.shiftKey ? 'redo' : 'undo') + '"]').click(); } });
      dialog.querySelectorAll('[data-action]').forEach(/** Apply button.addEventListener to this entry. */ function (button) { button.addEventListener('click', /** Handle click for button; run close and commitAdjustment. */ async function () {
        if (busy) return;
        const action = button.dataset.action;
        if (action === 'cancel') { close(); return; }
        if (action === 'adjust' || action === 'erase') { commitAdjustment(action === 'erase'); return; }
        if (action === 'undo' || action === 'redo') {
          const from = action === 'undo' ? undo : redo, to = action === 'undo' ? redo : undo;
          if (!from.length) return;
          to.push({ pixels: pixels, mask: mask, dirty: dirty });
          const state = from.pop(); pixels = state.pixels; mask = state.mask; dirty = state.dirty;
          clearSliders(); preview(); outline(); return;
        }
        if (action === 'all' || action === 'none' || action === 'invert') {
          commitAdjustment(false); checkpoint();
          mask = mask.map(/** Choose the value for the matching condition. */ function (v) { return action === 'all' ? 255 : action === 'none' ? 0 : 255 - v; });
          outline(); return;
        }
        if (action === 'apply') {
          commitAdjustment(false);
          if (!dirty) { close(); return; }
          busy = true; button.disabled = true; status.textContent = 'Applying photo…';
          try {
            const blob = await new Promise(/** Connect completion and rejection for the open promise. */ function (resolveBlob) { canvas.toBlob(resolveBlob, 'image/png'); });
            if (!blob) throw new Error('Could not create the edited photo');
            await options.onApply(blob);
            busy = false; close();
          } catch (error) { busy = false; button.disabled = false; status.textContent = error.message || 'Could not apply photo'; }
        }
      }); });
    });
  }

  global.PhotoLabSelection = { open: open, combineMask: combineMask, adjustPixels: adjustPixels };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.PhotoLabSelection;
})(typeof window !== 'undefined' ? window : globalThis);
