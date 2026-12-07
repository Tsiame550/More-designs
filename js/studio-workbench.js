/* Contextual production tools for Studio. Uses the host's history, save and access checks. */
(/** Initialize the studio workbench module in its private scope. */ function (global) {
  'use strict';
  const F = global.StudioFeatures, esc = F.escape;
  const fontOptions = ['Arial, sans-serif','Georgia, serif','Courier New, monospace','Verdana, sans-serif','Trebuchet MS, sans-serif'];
  const styleKeys = ['fontFamily','fontSize','fontWeight','fontStyle','lineHeight','letterSpacing','color','align'];
  /** Mount app. Returns an object containing render, rememberSections, conflict, exportSettings, reviewExportBounds, textChanged. */
  function mount(app) {
    const $ = /** Find the DOM element matching the supplied selector. Returns the result of document.getElementById. */ id => document.getElementById(id);
    let exportPreferenceFile=null,exportOutsideTouched=false;
    let checkTimer=null;
    let frame = 0, issues = [], versionsFile = '', kitsLoaded = false, kits = [], cropDialog = null;
    const expandedSections = new Set();
    /** Compute remember sections. */
    function rememberSections() { $('props').querySelectorAll('details[data-studio-extension]').forEach(/** Apply node.querySelector and expandedSections.add to this entry. */ node => { const title = node.querySelector('summary').textContent; if (node.open) expandedSections.add(title); else expandedSections.delete(title); }); }
    const creative = global.StudioCreative ? StudioCreative.mount(app, { dialog, uploadAsset }) : null;
    const workflows = global.StudioWorkflows ? StudioWorkflows.mount(app, { dialog, uploadAsset }) : null;
    const notify = /** Notify error. Returns the result of app.status. */ error => app.status(error.message || String(error));
    /** Compute doc. Returns the result of app.document. */
    function doc() { return app.document(); }
    /** Compute selected. Returns the result of app.selection. */
    function selected() { return app.selection(); }
    /** Block the supplied value. Returns from selected. */
    function block() { return selected()[0]; }
    /** Compute locked. */
    function locked(b) { return !b || StudioLayers.layerState(app.page(), b).locked; }
    /** Add type and props. Returns b. */
    function add(type, props) {
      if (!doc()) { app.status('Create or open a design first.'); return; }
      const b = StudioData.createBlock(type, Object.assign({ x: 60, y: 60, zIndex: StudioData.nextZIndex(app.page()) }, props));
      app.page().blocks.push(b); app.select([b.id]); app.commit(); return b;
    }
    /** Compute dialog. Returns element. */
    function dialog(title, content, setup) {
      const element = document.createElement('dialog'); element.className = 'studio-feature-dialog';
      element.innerHTML = '<div class="feature-dialog-head"><strong>' + esc(title) + '</strong><button type="button" data-close aria-label="Close">×</button></div><div class="feature-dialog-body">' + content + '</div>';
      const previous = document.activeElement;
      element.setAttribute('aria-label', title); document.body.appendChild(element); element.showModal();
      element.querySelector('[data-close]').onclick = /** Compute element.query selector.onclick. Returns the result of element.close. */ () => element.close();
      element.addEventListener('keydown',/** Handle keydown for element; run filter and element.querySelectorAll. */ event=>{if(event.key!=='Tab')return;const items=[...element.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,summary,[tabindex]:not([tabindex="-1"])')].filter(/** Exclude node.disabled and select node.get client rects.length. */ node=>!node.disabled&&node.getClientRects().length);const first=items[0],last=items[items.length-1];if(!first)return;if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}});
      element.addEventListener('close', /** Handle close for element; run element.remove and previous.focus. */ () => { element.remove(); if (previous && previous.isConnected) previous.focus(); }, { once: true });
      if (setup) setup(element); return element;
    }
    /** Compute text styles. */
    function textStyles() {
      const styles = [{ id: 'title', name: 'Title', fontSize: 64, fontWeight: 700, lineHeight: 1.05 }, { id: 'subtitle', name: 'Subtitle', fontSize: 36, fontWeight: 600, lineHeight: 1.2 }, { id: 'body', name: 'Body', fontSize: 28, fontWeight: 400, lineHeight: 1.4 }, { id: 'caption', name: 'Caption', fontSize: 18, fontWeight: 400, lineHeight: 1.4 }].concat(doc() && doc().savedTextStyles || []);
      $('studio-text-styles').innerHTML = styles.map(/** Complete styles.map; run esc. */ (style, index) => '<button data-style-index="' + index + '" title="' + esc(style.name) + '"><span style="font-family:' + esc(style.fontFamily || 'Arial, sans-serif') + ';font-weight:' + (style.fontWeight || 400) + ';font-size:' + Math.min(22, Math.max(13, style.fontSize / 2)) + 'px">' + esc(style.name) + '</span><small>' + style.fontSize + ' px</small></button>').join('');
      $('studio-text-styles').querySelectorAll('button').forEach(/** Update button.onclick from $.querySelectorAll. */ button => button.onclick = /** Compute button.onclick. */ () => {
        const style = styles[Number(button.dataset.styleIndex)], patch = Object.fromEntries(styleKeys.filter(/** Complete styleKeys.filter. */ key => style[key] != null).map(/** Build a result tuple. */ key => [key, style[key]]));
        if (block() && F.textTypes.has(block().type)) app.patch(patch);
        else add('headline', Object.assign({ text: style.name, width: Math.min(600, app.page() ? app.page().width * .8 : 600), height: Math.max(80, style.fontSize * 2) }, patch));
      });
    }
    /** Load fonts. */
    function loadFonts() {
      if (!doc()) return;
      StudioTypography.injectCustomFonts(doc());
      const select = $('tool-font');
      if (select) {
        const current = block() && block().fontFamily;
        const choices = fontOptions.map(/** Build a result with stack, label. */ value => ({ stack: value, label: value.split(',')[0] })).concat((doc().customFonts || []).map(/** Build a result with stack, label. */ font => ({ stack: font.stack, label: font.label })));
        choices.forEach(/** Update option, option.textContent, option.style.fontFamily from choices. */ font => { let option = [...select.options].find(/** Match item.value to font.stack. */ item => item.value === font.stack); if (!option) { option = new Option(font.label, font.stack); select.add(option); } option.textContent = font.label; option.style.fontFamily = font.stack; });
        select.value = current || 'Arial, sans-serif';
      }
      $('studio-font-previews').innerHTML = fontOptions.concat((doc().customFonts || []).map(/** Select font.stack. */ font => font.stack)).map(/** Complete fontOptions.concat.map; run esc and doc. */ (font, index) => '<button data-font-index="' + index + '" style="font-family:' + esc(font) + '">' + esc(index < fontOptions.length ? font.split(',')[0].replace(/'/g, '') : doc().customFonts[index - fontOptions.length].label) + '<span>Aa</span></button>').join('');
      $('studio-font-previews').querySelectorAll('button').forEach(/** Update button.onclick from $.querySelectorAll. */ button => button.onclick = /** Compute button.onclick. */ () => {
        const font = fontOptions.concat((doc().customFonts || []).map(/** Select item.stack. */ item => item.stack))[Number(button.dataset.fontIndex)];
        if (block() && F.textTypes.has(block().type)) app.patch({ fontFamily: font }); else add('headline', { text: 'Your words, your style.', width: 550, height: 160, fontSize: 48, fontFamily: font });
      });
    }
    /** Upload asset. Returns asset from the supplied value. Performs a network request. */
    async function uploadAsset(file, name) {
      const data = new FormData(); data.append('file', file, name || file.name || 'image.png');
      return (await (await app.request('/assets', { method: 'POST', body: data })).json()).asset;
    }
    /** Compute custom font. */
    async function customFont(file) {
      if (!doc() || !file) return;
      if (!/\.(woff2?|ttf|otf)$/i.test(file.name) || file.size > 8 * 1024 * 1024) throw new Error('Choose a WOFF, WOFF2, TTF, or OTF font under 8 MB.');
      const targetDoc = doc(), targetId = block() && block().id;
      const label = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9 _-]/g, '').slice(0, 60) || 'Custom font';
      const family = 'StudioFont_' + crypto.randomUUID().replace(/-/g, '');
      const face = new FontFace(family, await file.arrayBuffer());
      await face.load();
      const asset = await uploadAsset(file);
      if (doc() !== targetDoc) throw new Error('The design changed during upload. Upload the font again.');
      document.fonts.add(face);
      const entry = { id: family, label, stack: '"' + family + '", sans-serif', dataUrl: asset.url, family };
      if (!doc().customFonts) doc().customFonts = [];
      doc().customFonts.push(entry); app.commit();
      if (block() && block().id === targetId && F.textTypes.has(block().type)) app.patch({ fontFamily: entry.stack });
      app.status('Font uploaded. Use it from the font picker or save it in a brand kit.');
    }
    /** Compute menu editor. */
    function menuEditor(b) {
      const details = document.createElement('div'); details.className = 'studio-menu-editor'; details.dataset.studioExtension = 'menu';
      details.innerHTML = '<label class="field">Menu / price rows<textarea id="studio-menu-rows" rows="8" aria-label="Menu rows">' + esc((b.tableData || []).map(/** Compute join. */ row => row.join(' | ')).join('\n')) + '</textarea></label><p class="panel-note">One row per line: name | description | price. Prices stay aligned.</p><div class="field-row"><label class="field">Row height<input id="studio-menu-height" type="number" min="30" max="300" value="' + (b.menuRowHeight || 68) + '"></label><label class="field">Font size<input id="studio-menu-size" type="number" min="8" max="100" value="' + (b.fontSize || 22) + '"></label></div><button id="studio-update-menu">Update rows</button>';
      $('props').prepend(details);
      $('studio-update-menu').disabled = locked(b);
      $('studio-update-menu').onclick = /** Compute $.onclick. */ () => {
        const rows = F.menuRows($('studio-menu-rows').value);
        if (!rows.length) { app.status('Add at least one menu row.'); return; }
        const height = Math.max(30, Math.min(300, Number($('studio-menu-height').value) || 68));
        app.patch({ tableData: rows, menuRowHeight: height, fontSize: Math.max(8, Math.min(100, Number($('studio-menu-size').value) || 22)), height: rows.length * height });
      };
    }
    let canvasCrop = null;

    function cancelCanvasCrop(restoreFocus = false) {
      const session = canvasCrop;
      if (!session) return;
      canvasCrop = null;
      session.events.abort();
      session.preview?.remove();
      session.controls?.remove();
      if (session.node.isConnected) session.node.style.visibility = session.visibility;
      if (restoreFocus) $('page-stage').focus({ preventScroll: true });
    }

    function cropSettings(block, width, height) {
      if (!block.crop) return { zoom: 1, x: .5, y: .5 };
      const base = F.coverCrop(block, width, height, 1, .5, .5);
      return {
        zoom: Math.max(1, Math.min(5, base.w / block.crop.w)),
        x: block.crop.x / Math.max(.0001, 1 - block.crop.w),
        y: block.crop.y / Math.max(.0001, 1 - block.crop.h),
      };
    }

    async function cropOnCanvas(photo, node) {
      if (!photo.src || locked(photo)) return;
      cancelCanvasCrop();
      const session = { events: new AbortController(), node, visibility: node.style.visibility };
      canvasCrop = session;
      const targetDoc = doc(), targetPage = app.page(), source = photo.src;
      const current = () => canvasCrop === session && doc() === targetDoc && app.page() === targetPage &&
        node.isConnected && block() === photo && targetPage.blocks.includes(photo) && photo.src === source && !locked(photo);
      const { signal } = session.events;
      const listen = (target, name, callback, options = {}) => target.addEventListener(name, callback, { ...options, signal });
      try {
        const image = await moreImageOps.loadImage(source);
        if (!current()) { if (canvasCrop === session) cancelCanvasCrop(); return; }
        const { naturalWidth: width, naturalHeight: height } = image;
        const state = cropSettings(photo, width, height);
        const originalCrop = photo.crop;
        const initial = { ...state };
        const renderedPhoto = StudioData.getEffectiveBlocks(targetPage, targetDoc).find(item => item.id === photo.id) || photo;
        const crop = () => F.coverCrop(photo, width, height, state.zoom, state.x, state.y);
        const preview = session.preview = document.createElement('div');
        preview.className = 'block image studio-crop-on-canvas';
        preview.setAttribute('aria-label', 'Reposition photo on canvas');
        preview.tabIndex = 0;
        preview.style.cssText = node.style.cssText;
        const controls = session.controls = document.createElement('div');
        controls.className = 'studio-crop-canvas-controls';
        controls.setAttribute('role', 'group');
        controls.setAttribute('aria-label', 'Crop controls');
        controls.innerHTML = '<label>Crop zoom <input type="range" min="1" max="5" step=".01" aria-label="Crop zoom"></label>' +
          '<button type="button" data-canvas-crop-reset>Reset</button>' +
          '<button type="button" data-canvas-crop-cancel>Cancel</button>' +
          '<button type="button" class="primary" data-canvas-crop-apply>Apply crop</button>';
        const zoom = controls.querySelector('input');
        zoom.value = state.zoom;
        node.after(preview);
        document.querySelector('.canvas-toolbar').prepend(controls);
        let drag = null, pendingFrame = 0;
        signal.addEventListener('abort', () => cancelAnimationFrame(pendingFrame), { once: true });
        function paint() {
          preview.innerHTML = StudioImages.renderImageHtml({ ...renderedPhoto, objectFit: 'cover', crop: crop() });
        }
        function queuePaint() {
          if (pendingFrame) return;
          pendingFrame = requestAnimationFrame(() => { pendingFrame = 0; paint(); });
        }
        function apply() {
          if (!current()) { cancelCanvasCrop(); return; }
          const next = crop();
          const unchanged = originalCrop && ['x', 'y', 'zoom'].every(key => initial[key] === state[key]);
          cancelCanvasCrop(true);
          if (unchanged) return;
          Object.assign(photo, { crop: next, objectFit: 'cover', sourceWidth: width, sourceHeight: height });
          app.commit();
        }
        function nudge(dx, dy, start = state) {
          const c = crop();
          const clamp = value => Math.max(0, Math.min(1, value));
          state.x = clamp(start.x - dx / photo.width * c.w / Math.max(.001, 1 - c.w));
          state.y = clamp(start.y - dy / photo.height * c.h / Math.max(.001, 1 - c.h));
          queuePaint();
        }
        function keydown(event) {
          if (event.key === 'Escape') cancelCanvasCrop(true);
          else if (event.key === 'Enter' && !event.target.closest('button')) apply();
          else if (event.target === preview && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
            const step = event.shiftKey ? 10 : 1;
            nudge(event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0,
              event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0);
          } else return;
          event.preventDefault();
          event.stopPropagation();
        }
        listen(preview, 'keydown', keydown);
        listen(controls, 'keydown', keydown);
        listen(preview, 'pointerdown', event => {
          if (event.button !== 0 || drag) return;
          event.preventDefault();
          event.stopPropagation();
          preview.focus({ preventScroll: true });
          preview.setPointerCapture(event.pointerId);
          const transform = getComputedStyle(preview).transform;
          drag = {
            id: event.pointerId, clientX: event.clientX, clientY: event.clientY, ...state,
            inverse: new DOMMatrixReadOnly(transform === 'none' ? undefined : transform).inverse(),
          };
        });
        listen(preview, 'pointermove', event => {
          if (event.pointerId !== drag?.id) return;
          const dx = (event.clientX - drag.clientX) / app.zoom();
          const dy = (event.clientY - drag.clientY) / app.zoom();
          nudge(drag.inverse.a * dx + drag.inverse.c * dy, drag.inverse.b * dx + drag.inverse.d * dy, drag);
        });
        for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
          listen(preview, type, event => { if (event.pointerId === drag?.id) drag = null; });
        }
        listen(document, 'pointerdown', event => {
          if (!preview.contains(event.target) && !controls.contains(event.target)) cancelCanvasCrop();
        }, { capture: true });
        listen(zoom, 'input', () => { state.zoom = Number(zoom.value); queuePaint(); });
        listen(controls.querySelector('[data-canvas-crop-reset]'), 'click', () => {
          Object.assign(state, { zoom: 1, x: .5, y: .5 });
          zoom.value = 1;
          queuePaint();
        });
        listen(controls.querySelector('[data-canvas-crop-cancel]'), 'click', () => cancelCanvasCrop(true));
        listen(controls.querySelector('[data-canvas-crop-apply]'), 'click', apply);
        paint();
        node.style.visibility = 'hidden';
        preview.focus({ preventScroll: true });
      } catch (error) {
        if (canvasCrop === session) { cancelCanvasCrop(); notify(error); }
      }
    }

    /** Compute crop. */
    async function crop(b) {
      if (locked(b)) return;
      const source = b.src, image = await moreImageOps.loadImage(source);
      const sw = image.naturalWidth, sh = image.naturalHeight;
      let { zoom, x, y } = cropSettings(b, sw, sh), drag = null;
      const width = Math.min(500, b.width), height = width * b.height / b.width;
      cropDialog = dialog('Reposition photo', '<p class="panel-note">Drag to move the photo inside its frame. The original image stays intact.</p><div class="studio-crop-preview" style="width:' + width + 'px;height:' + height + 'px;max-height:55vh;aspect-ratio:' + b.width + '/' + b.height + '"><canvas></canvas></div><label class="field">Zoom<input data-crop-zoom type="range" min="1" max="5" step=".01" value="' + zoom + '"></label><div class="feature-dialog-actions"><button data-crop-reset>Reset</button><button data-crop-apply class="primary">Apply crop</button></div>', /** Complete dialog; run element.querySelector and paint. */ element => {
        const canvas = element.querySelector('canvas'); canvas.width = Math.round(width * 2); canvas.height = Math.round(height * 2);
        /** Paint the supplied value. */
        function paint() { const c = F.coverCrop(b, sw, sh, zoom, x, y), ctx = canvas.getContext('2d'); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(image, c.x * sw, c.y * sh, c.w * sw, c.h * sh, 0, 0, canvas.width, canvas.height); }
        canvas.onpointerdown = /** Compute canvas.onpointerdown. */ event => { canvas.setPointerCapture(event.pointerId); drag = { px: event.clientX, py: event.clientY, x, y }; };
        canvas.onpointermove = /** Compute canvas.onpointermove. */ event => { if (!drag) return; const rect = canvas.getBoundingClientRect(), c = F.coverCrop(b, sw, sh, zoom, x, y); x = Math.max(0, Math.min(1, drag.x - (event.clientX - drag.px) / rect.width * c.w / Math.max(.001, 1 - c.w))); y = Math.max(0, Math.min(1, drag.y - (event.clientY - drag.py) / rect.height * c.h / Math.max(.001, 1 - c.h))); paint(); };
        canvas.onpointerup = canvas.onpointercancel = /** Compute canvas.onpointercancel. */ () => { drag = null; };
        element.querySelector('[data-crop-zoom]').oninput = /** Compute element.query selector.oninput. */ event => { zoom = Number(event.target.value); paint(); };
        element.querySelector('[data-crop-reset]').onclick = /** Compute element.query selector.onclick. */ () => { zoom = 1; x = y = .5; element.querySelector('[data-crop-zoom]').value = 1; paint(); };
        element.querySelector('[data-crop-apply]').onclick = /** Compute element.query selector.onclick. */ () => { if (b.src !== source) { app.status('The source photo changed. Reopen the crop editor.'); return; } app.patch({ crop: F.coverCrop(b, sw, sh, zoom, x, y), objectFit: 'cover', sourceWidth: sw, sourceHeight: sh }); element.close(); };
        paint();
      });
    }
    /** Remove background. Performs a network request. */
    async function removeBackground(b) {
      if (locked(b)) return;
      const source = b.src, targetDoc = doc(), targetPage = app.page(); app.status('Removing background…');
      const result = await moreImageOps.removeBackground(source, 36, 2);
      const blob = await (await fetch(result)).blob(), asset = await uploadAsset(blob, 'cutout.png');
      if (doc() !== targetDoc || app.page() !== targetPage || !targetPage.blocks.includes(b) || b.src !== source || locked(b)) throw new Error('The photo or design changed while removing its background. Try again.');
      Object.assign(b, { src: asset.url, fill: 'transparent' }); app.commit();
    }
    /** Compute photo tools. */
    function photoTools(b) {
      const tools = document.createElement('details'); tools.className = 'property-section'; tools.dataset.studioExtension = 'photo'; tools.open = true;
      tools.innerHTML = '<summary>Photo framing</summary><div class="studio-photo-actions"><button id="studio-replace-photo">Replace photo</button><input id="studio-replace-file" type="file" accept="image/*" hidden><button id="studio-select-subject">Select subject</button><button id="studio-fit-page">Fit whole photo to page</button><button id="studio-fill-page">Fill page with crop</button><button id="studio-crop-on-canvas" type="button">Crop on canvas</button><button id="studio-reposition">Crop / reposition</button><button id="studio-remove-background">Remove solid backdrop</button></div><label class="field">Shape mask<select id="studio-photo-mask">' + StudioImages.MASK_PRESETS.map(/** Complete StudioImages.MASK_PRESETS.map; run esc. */ mask => '<option value="' + mask.id + '">' + esc(mask.label) + '</option>').join('') + '</select></label><p class="property-status">Select subject for people and products, or remove a solid backdrop. Refine the result in Layer mask.</p>';
      $('props').appendChild(tools); tools.querySelectorAll('button,select').forEach(/** Update node.disabled from tools.querySelectorAll. */ node => node.disabled = locked(b));
      $('studio-photo-mask').value = b.imageMask || '';
      $('studio-photo-mask').onchange = /** Compute $.onchange. Returns the result of app.patch. */ event => app.patch({ imageMask: event.target.value });
      $('studio-replace-photo').onclick=/** Compute $.onclick. Returns the result of $.click. */ ()=>$('studio-replace-file').click();
      $('studio-replace-file').onchange = async event => {
        const file = event.target.files[0];
        event.target.value = '';
        if (!file || locked(b)) return;
        const targetDoc = doc(), targetPage = app.page(), source = b.src;
        const replace = $('studio-replace-photo');
        replace.disabled = true;
        replace.textContent = 'Replacing photo…';
        try {
          if (!file.type.startsWith('image/') || file.size > 24 * 1024 * 1024) {
            throw new Error('Choose an image under 24 MB.');
          }
          const asset = await uploadAsset(file);
          const image = await moreImageOps.loadImage(asset.url);
          if (doc() !== targetDoc || app.page() !== targetPage || block() !== b ||
              !targetPage.blocks.includes(b) || locked(b) || b.src !== source) {
            throw new Error('The selected photo changed during upload. Try again.');
          }
          Object.assign(b, StudioWorkflowData.photoPatch({
            src: asset.url, width: image.naturalWidth, height: image.naturalHeight,
            vector: file.type === 'image/svg+xml',
          }, b));
          app.commit();
        } catch (error) {
          notify(error);
        } finally {
          if (replace.isConnected) {
            replace.disabled = locked(b);
            replace.textContent = 'Replace photo';
          }
        }
      };
      $('studio-select-subject').onclick = /** Compute $.onclick. Returns the result of creative.selectSubject. */ () => creative.selectSubject(b);
      // Explicit framing actions discard an old zoom crop without changing the source photo.
      ['fit','fill'].forEach(mode => {
        $('studio-'+mode+'-page').onclick = () => {
          if(locked(b))return;
          const page=app.page();
          app.patch({x:0,y:0,width:page.width,height:page.height,rotation:0,crop:null,objectFit:mode==='fit'?'contain':'cover'});
          app.status(mode==='fit'?'Whole photo visible. Different proportions may leave space around it.':'Page filled. Use Crop / reposition to choose the visible area.');
        };
      });
      $('studio-crop-on-canvas').onclick = () => {
        const node = [...$('page-stage').querySelectorAll('.block[data-id]')].find(item => item.dataset.id === b.id);
        if (node) cropOnCanvas(b, node);
      };
      $('studio-reposition').onclick = /** Compute $.onclick. Returns the result of crop.catch. */ () => crop(b).catch(notify);
      $('studio-remove-background').onclick = /** Compute $.onclick. Returns the result of removeBackground.catch. */ () => removeBackground(b).catch(notify);
    }
    function openArrange() {
      const page = app.page(), document = doc();
      const layers = selected();
      const editable = layers.filter(layer => {
        const state = StudioLayers.layerState(page, layer);
        return !state.locked && !state.hidden && !layer.parentId && !layer.rotation &&
          !layer.photoLink && !layer.spreadSpan && !layer.clipTo &&
          !page.blocks.some(other => other.clipTo === layer.id) &&
          (F.textTypes.has(layer.type) || ['image', 'shape'].includes(layer.type));
      });
      if (!page || page.editLocked || editable.length < 2 || editable.length > 24) {
        app.status('Select 2–24 editable text, image, or shape layers.');
        return;
      }
      const snapshot = JSON.stringify(document);
      const ids = new Set(editable.map(layer => layer.id));
      const initialGap = Math.min(48, Math.round(Math.min(page.width, page.height) / 30));
      const canCopy = !page.blocks.some(layer => layer.spreadSpan) &&
        StudioData.getSpreadPair(document, page.id).length === 1;
      dialog('Arrange layers', `
        <div class="studio-arrange-controls">
          <label>Spacing <input data-gap type="range" min="0" max="160" value="${initialGap}"> <output>${initialGap} px</output></label>
          <details><summary>Keep layers in place</summary>${editable.map((layer, index) =>
            '<label><input type="checkbox" value="' + index + '"> ' +
            esc(StudioLayers.layerDisplayName(layer, StudioData.blockLabel)) + '</label>'
          ).join('')}</details>
        </div>
        <div class="studio-arrange-options" aria-label="Layout options"></div>
        <div class="studio-arrange-comparison">
          <figure><figcaption>Original</figcaption><div class="studio-arrange-preview" data-original></div></figure>
          <figure><figcaption>Preview</figcaption><div class="studio-arrange-preview" data-preview></div></figure>
        </div>
        <p role="status"></p>
        <div class="feature-dialog-actions">
          ${canCopy ? '<button type="button" data-copy disabled>Save as artboard</button>' : ''}
          <button type="button" data-apply disabled>Apply layout</button>
        </div>`, element => {
        element.classList.add('studio-arrange-dialog');
        const gap = element.querySelector('[data-gap]');
        const buttons = element.querySelector('.studio-arrange-options');
        const apply = element.querySelector('[data-apply]');
        const copy = element.querySelector('[data-copy]');
        const status = element.querySelector('[role="status"]');
        const preview = element.querySelector('[data-preview]');
        let choice = null, pending, timer;

        function paint(host, artboard) {
          const scale = Math.min(host.clientWidth / page.width, host.clientHeight / page.height);
          const canvas = host.ownerDocument.createElement('div');
          canvas.inert = true;
          Object.assign(canvas.style, {
            position: 'absolute', left: '50%', top: '50%',
            width: page.width + 'px', height: page.height + 'px',
            transform: 'translate(-50%, -50%) scale(' + scale + ')',
          });
          canvas.innerHTML = StudioEditor.renderPageInner(artboard, { doc: document, preview: true });
          host.replaceChildren(canvas);
        }
        function draft(option) {
          const changes = new Map(option.positions.map(position => [position.id, position]));
          return { ...page, blocks: page.blocks.map(layer => ({ ...layer, ...changes.get(layer.id) })) };
        }
        function choose(option) {
          choice = option;
          apply.disabled = !option;
          if (copy) copy.disabled = !option;
          if (option) paint(preview, draft(option));
          else preview.replaceChildren();
          for (const button of buttons.children) {
            button.setAttribute('aria-pressed', String(button.textContent === option?.label));
          }
        }
        function applyLayout(asCopy) {
          if (!choice || app.page() !== page || doc() !== document ||
              JSON.stringify(document) !== snapshot) {
            status.textContent = 'The artboard changed. Close Arrange and try again.';
            return;
          }
          const next = draft(choice);
          if (asCopy) {
            const branch = StudioData.clonePage(next);
            branch.name = page.name + ' · ' + choice.label;
            delete branch.campaignGroup;
            document.pages.splice(document.pages.indexOf(page) + 1, 0, branch);
            app.select([], branch.id);
          } else {
            const changes = new Map(choice.positions.map(position => [position.id, position]));
            for (const layer of page.blocks) {
              const position = changes.get(layer.id);
              if (position) Object.assign(layer, position);
            }
          }
          element.close();
          app.commit(asCopy ? [] : choice.positions.map(position => position.id));
        }
        async function refresh() {
          const controller = new AbortController();
          pending = controller;
          const pinned = new Set([...element.querySelectorAll('.studio-arrange-controls input:checked')].map(input => editable[input.value].id));
          const moves = editable.filter(layer => !pinned.has(layer.id));
          if (moves.length < 2) {
            status.textContent = 'Leave at least two layers available to arrange.';
            return;
          }
          const bounds = layer => {
            const { x, y, width, height } = layer;
            const angle = (layer.rotation || 0) * Math.PI / 180;
            const w = Math.abs(Math.cos(angle)) * width + Math.abs(Math.sin(angle)) * height;
            const h = Math.abs(Math.sin(angle)) * width + Math.abs(Math.cos(angle)) * height;
            return { x: x + (width - w) / 2, y: y + (height - h) / 2, width: w, height: h };
          };
          const obstacles = StudioData.getEffectiveBlocks(page, document).filter(layer => {
            if ((ids.has(layer.id) && !pinned.has(layer.id)) ||
                StudioLayers.layerState(page, layer).hidden || layer.type === 'group') return false;
            const coversArtboard = layer.x <= 0 && layer.y <= 0 &&
              layer.x + layer.width >= page.width && layer.y + layer.height >= page.height;
            return pinned.has(layer.id) || !coversArtboard;
          }).map(bounds).filter(box => box.width > 0 && box.height > 0);
          try {
            const response = await app.request('/studio/arrange', {
              method: 'POST', signal: controller.signal, headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                width: page.width, height: page.height, gap: Number(gap.value), obstacles,
                layers: moves.map(layer => ({
                  ...bounds(layer), id: layer.id, fontSize: layer.fontSize,
                  role: ['headline', 'masthead'].includes(layer.type) ? 'heading' :
                    F.textTypes.has(layer.type) ? 'text' : 'visual',
                })),
              }),
            });
            const { options } = await response.json();
            if (controller.signal.aborted || !element.open) return;
            for (const option of options) {
              const button = element.ownerDocument.createElement('button');
              button.type = 'button';
              button.textContent = option.label;
              button.onclick = () => choose(option);
              buttons.appendChild(button);
            }
            choose(options[0]);
            status.textContent = options.length ? '' : 'No layout fits here. Try a smaller gap or fewer layers.';
          } catch (error) {
            if (!controller.signal.aborted) status.textContent = error.message;
          }
        }
        function schedule() {
          pending?.abort();
          clearTimeout(timer);
          choose(null);
          buttons.replaceChildren();
          element.querySelector('output').textContent = gap.value + ' px';
          status.textContent = 'Finding layouts…';
          timer = setTimeout(refresh, 160);
        }
        element.addEventListener('input', schedule);
        element.addEventListener('close', () => { clearTimeout(timer); pending?.abort(); });
        apply.onclick = () => applyLayout(false);
        if (copy) copy.onclick = () => applyLayout(true);
        const observer = new ResizeObserver(() => {
          if (!element.open) return;
          paint(element.querySelector('[data-original]'), page);
          if (choice) paint(preview, draft(choice));
        });
        observer.observe(preview);
        element.addEventListener('close', () => observer.disconnect(), { once: true });
        schedule();
      });
    }

    /** Compute arrangement. */
    function arrangement() {
      if (!block()) return;
      const details = document.createElement('details'); details.className = 'property-section'; details.dataset.studioExtension = 'align'; details.open = selected().length > 1;
      details.innerHTML = '<summary>Align &amp; space</summary><label class="field">Align to<select id="studio-align-reference"><option value="selection">Selection</option><option value="page">Page</option><option value="margin">Page margins</option></select></label><div class="studio-align-grid">' + ['left','center','right','top','middle','bottom'].map(/** Complete map; run mode.toUpperCase. */ mode => '<button data-studio-align="' + mode + '">' + mode[0].toUpperCase() + mode.slice(1) + '</button>').join('') + '</div><div class="studio-align-grid"><button data-distribute="x">Equal horizontal gaps</button><button data-distribute="y">Equal vertical gaps</button></div>';
      $('props').appendChild(details);
      details.querySelectorAll('[data-studio-align]').forEach(/** Update button.onclick from details.querySelectorAll. */ button => button.onclick = /** Compute button.onclick. */ () => { if (F.align(app.page(), app.ids(), button.dataset.studioAlign, $('studio-align-reference').value)) app.commit(); });
      details.querySelectorAll('[data-distribute]').forEach(/** Update button.disabled, button.onclick from details.querySelectorAll. */ button => { button.disabled = selected().length < 3; button.onclick = /** Compute button.onclick. */ () => { if (F.distribute(app.page(), app.ids(), button.dataset.distribute)) app.commit(); }; });
    }
    function previewAdaptation() {
      app.flushActiveText();
      const document = doc(), source = app.page();
      if (!source) return;
      const mode = $('studio-adapt-mode').value;
      const adapted = F.adaptPage(source, Number($('resize-width').value), Number($('resize-height').value), mode);
      adapted.name = source.name + ' · ' + adapted.width + '×' + adapted.height;
      adapted.spreadRole = 'single';
      delete adapted.campaignGroup;

      const visible = () => StudioData.getEffectiveBlocks(adapted, document)
        .filter(layer => !layer.layerHidden && layer.opacity !== 0 && !['group', 'adjustment'].includes(layer.type));
      const name = layer => StudioLayers.layerDisplayName(layer, StudioData.blockLabel);
      const issues = [];
      const localLayers = new Map(adapted.blocks.map(layer => [layer.id, layer]));
      for (const layer of visible()) {
        if (!F.textTypes.has(layer.type)) continue;
        const metrics = StudioEditor.measureTextFrame(layer, document, adapted);
        if (!metrics) continue;
        if (!layer.fromMaster && !StudioLayers.layerState(adapted, layer).locked &&
            StudioEditor.canFitText(layer) && (mode === 'reflow' || layer.textHeightMode === 'auto')) {
          localLayers.get(layer.id).height = metrics.height;
          layer.height = metrics.height;
        }
        if (metrics.horizontal || metrics.height > layer.height + 1) {
          issues.push({ message: name(layer) + ': text may clip.', ids: [layer.id] });
        }
      }
      StudioLayers.syncGroupBounds(adapted);

      const boxes = visible().map(layer => ({ layer, ...F.bounds(layer) }));
      const foreground = boxes.filter(box => {
        const { x, y, width, height, layer } = box;
        if (x < -1 || y < -1 || x + width > adapted.width + 1 || y + height > adapted.height + 1) {
          issues.push({ message: name(layer) + ': extends beyond the artboard.', ids: [layer.id] });
        }
        return !(['shape', 'image', 'divider'].includes(layer.type) && !layer.text &&
          x <= 1 && y <= 1 && x + width >= adapted.width - 1 && y + height >= adapted.height - 1);
      });
      for (let i = 0; i < foreground.length && issues.length < 12; i += 1) {
        const a = foreground[i];
        for (let j = i + 1; j < foreground.length && issues.length < 12; j += 1) {
          const b = foreground[j];
          if (Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > 1 &&
              Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > 1) {
            issues.push({ message: name(a.layer) + ' and ' + name(b.layer) + ' may overlap.', ids: [a.layer.id, b.layer.id] });
          }
        }
      }

      dialog('Preview adapted artboard', `
        <div class="studio-arrange-comparison">
          <figure><figcaption>Original · ${source.width} × ${source.height}</figcaption><div class="studio-arrange-preview" data-original></div></figure>
          <figure><figcaption>Adapted · ${adapted.width} × ${adapted.height}</figcaption><div class="studio-arrange-preview studio-adapt-preview" data-adapted></div></figure>
        </div>
        ${issues.length ? '<details class="studio-adapt-checks" open><summary>Review clipping and overlaps</summary><ul>' +
          issues.slice(0, 12).map((issue, index) => '<li><button type="button" data-issue="' + index + '" aria-pressed="false">' + esc(issue.message) + '</button></li>').join('') + '</ul></details>' :
          '<p class="studio-adapt-checks">No clipping or overlaps detected.</p>'}
        <div class="feature-dialog-actions"><button type="button" data-create-adapted>Create adapted copy</button></div>`, element => {
        element.classList.add('studio-arrange-dialog');
        const buttons = [...element.querySelectorAll('[data-issue]')];
        let active = null;
        function highlight() {
          const ids = issues[active]?.ids || [];
          for (const layer of element.querySelectorAll('[data-adapted] .block[data-id]')) {
            layer.classList.toggle('studio-adapt-highlight', ids.includes(layer.dataset.id));
          }
          buttons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === active)));
        }
        buttons.forEach((button, index) => {
          button.onclick = () => {
            active = active === index ? null : index;
            highlight();
          };
        });
        const observer = new ResizeObserver(() => {
          for (const [selector, page] of [['[data-original]', source], ['[data-adapted]', adapted]]) {
            const host = element.querySelector(selector);
            host.inert = true;
            const scale = Math.min(host.clientWidth / page.width, host.clientHeight / page.height);
            if (scale > 0) host.style.setProperty('--adapt-outline', 2 / scale + 'px');
            host.innerHTML = app.previewMarkup(page, document, host.clientWidth, host.clientHeight);
          }
          highlight();
        });
        observer.observe(element.querySelector('[data-adapted]'));
        element.addEventListener('close', () => observer.disconnect(), { once: true });
        element.querySelector('[data-create-adapted]').onclick = () => {
          if (doc() !== document || app.page() !== source) { element.close(); return; }
          const copied = StudioData.clonePage(adapted);
          document.pages.push(copied);
          app.select([], copied.id);
          element.close();
          app.commit([]);
          app.fit();
        };
      });
    }

    /** Measure text. Returns found. */
    function measureText(document, allPages) {
      const found = [], pages = allPages ? document.pages : [app.page()].filter(Boolean);
      pages.forEach(page => page.blocks.filter(b => F.textTypes.has(b.type) && !StudioLayers.layerState(page, b).hidden).forEach(b => {
        const metrics = StudioEditor.measureTextFrame(b, document, page);
        if (metrics && (metrics.horizontal || metrics.height > b.height + 1)) {
          found.push({ page: page.id, block: b.id, code: 'text-overflow', message: (b.layerName || String(b.text).slice(0, 30)) + ': text does not fit its frame.' });
        }
      }));
      return found;
    }
    /** Schedule checks. */
    function scheduleChecks() {
      clearTimeout(checkTimer);cancelAnimationFrame(frame);
      checkTimer=setTimeout(/** Defer requestAnimationFrame until this scheduled callback. */ ()=>{if(document.activeElement?.matches('#prop-text,.inline-editor'))return;frame = requestAnimationFrame(/** Defer doc and F.productionChecks.concat until this scheduled callback. */ () => {
        if (!doc()) return;
        issues = F.productionChecks(doc()).concat(measureText(doc(), false));
        $('studio-checks').textContent = issues.length ? issues.length + (issues.length === 1 ? ' check' : ' checks') : 'Checks';
        $('studio-checks').classList.toggle('has-issues', !!issues.length);
        const clipped = new Set(issues.filter(issue => issue.code === 'text-overflow' && issue.page === app.page()?.id).map(issue => issue.block));
        for (const node of document.querySelectorAll('#page-stage .block')) StudioEditor.showTextClipped(node, clipped.has(node.dataset.id));
      });},250);
    }
    /** Compute all checks. Returns checks. */
    async function allChecks(printBleed = null) {
      const design = doc();
      if (!design) return [];
      await document.fonts.ready;
      const sources = new Map();
      const missing = [];
      await Promise.all(design.pages.flatMap(page => {
        const byId = new Map(page.blocks.map(block => [block.id, block]));
        return page.blocks.filter(block => block.type === 'image' && block.src &&
          !StudioLayers.layerState(page, block, byId).hidden).map(async block => {
          const src = block.src;
          if (!sources.has(src)) sources.set(src, moreImageOps.loadImage(src));
          try {
            const image = await sources.get(src);
            if (block.src === src && (!block.sourceWidth || !block.sourceHeight)) {
              block.sourceWidth = image.naturalWidth;
              block.sourceHeight = image.naturalHeight;
            }
          } catch (_) {
            if (block.src === src) missing.push({ page: page.id, block: block.id, code: 'missing-image', message: 'An image could not be loaded. Check its source before exporting.' });
          }
        });
      }));
      const checks = F.productionChecks(design).concat(measureText(design, true), missing);
      if (printBleed !== null) checks.push(...F.printChecks(design, printBleed));
      await Promise.all((design.customFonts || []).map(async font => {
        try {
          const faces = await document.fonts.load('16px ' + (font.stack || font.family || font.label));
          if (!faces.length) throw new Error('missing');
        } catch (_) {
          checks.push({ page: design.pages[0].id, block: '', code: 'font', message: (font.label || 'Custom font') + ' could not be loaded; export may use a fallback font.' });
        }
      }));
      return checks;
    }
    /** Show checks. */
    function showChecks() {
      allChecks(Number($('studio-export-bleed-size').value || 0) * F.pxPerMm).then(/** Compute dialog. */ checks => dialog('Design checks', checks.length ? '<p class="panel-note">Review these before sharing or printing. Decorative artwork may intentionally extend beyond the canvas.</p><ul class="studio-check-list">' + checks.map(/** Complete checks.map; run esc. */ check => '<li><button data-check-block="' + esc(check.block) + '" data-check-page="' + esc(check.page) + '">' + esc(check.message) + '</button></li>').join('') + '</ul>' : '<p class="property-status">No frame overflow, off-canvas content, or known low-resolution photos found.</p>', /** Complete dialog; compute for each. */ element => element.querySelectorAll('[data-check-block]').forEach(/** Update button.onclick from element.querySelectorAll. */ button => button.onclick = /** Compute button.onclick. */ () => { app.select([button.dataset.checkBlock], button.dataset.checkPage); app.render(); element.close(); }))).catch(notify);
    }
    /** Load kits. Performs a network request. */
    async function loadKits() {
      if (kitsLoaded) return;
      kitsLoaded = true;
      try { const response = await (await app.request('/library')).json(); kits = (response.items || []).filter(/** Check item.kind against studio-brand-kit. */ item => item.kind === 'studio-brand-kit'); renderKits(); }
      catch (error) { kitsLoaded = false; $('studio-kit-status').textContent = 'Could not load saved kits. Reopen Brand to retry.'; }
    }
    /** Render kits. */
    function renderKits() {
      $('studio-brand-kits').innerHTML = '<option value="">Choose a saved kit</option>' + kits.map(/** Complete kits.map; run esc. */ kit => '<option value="' + esc(kit.id) + '">' + esc(kit.name) + '</option>').join('');
    }
    /** Save kit. Performs a network request. */
    async function saveKit() {
      if (!doc()) throw new Error('Create or open a design first.');
      const brand = Object.assign({}, doc().brand, { contact: $('studio-brand-contact').value, website: $('studio-brand-website').value });
      const payload = { brand, fonts: doc().customFonts || [] };
      const result = await (await app.request('/library', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: brand.name || 'My brand kit', kind: 'studio-brand-kit', payload }) })).json();
      kits.push({ id: result.item.id, name: brand.name || 'My brand kit', payload }); renderKits(); app.status('Brand kit saved to your account for other projects.');
    }
    /** Compute versions. Performs a network request. */
    async function versions() {
      if (!app.fileId()) return;
      $('studio-versions-list').innerHTML = '<p class="property-status">Loading versions…</p>';
      try {
        const result = await (await app.request('/files/' + app.fileId() + '/versions')).json();
        $('studio-versions-list').innerHTML = (result.versions || []).map(/** Complete map; run esc and toLocaleString. */ version => '<button data-version="' + esc(version.id) + '"><strong>' + esc(version.label || 'Untitled version') + '</strong><small>' + esc(new Date(version.created_at).toLocaleString()) + '</small></button>').join('') || '<p class="property-status">No named versions yet.</p>';
        $('studio-versions-list').querySelectorAll('button').forEach(/** Update button.onclick from $.querySelectorAll. */ button => button.onclick = /** Compute button.onclick. Performs a network request. */ async () => {
          try {
            const result = await (await app.request('/files/' + app.fileId() + '/versions/' + button.dataset.version)).json();
            const data = result.version.data, restored = data.canvas || data;
            dialog('Restore version', '<p>' + esc(result.version.label || 'Saved version') + '</p><p class="panel-note">' + restored.pages.length + ' pages · ' + restored.pages.reduce(/** Combine n and page.blocks.length. */ (n, page) => n + page.blocks.length, 0) + ' layers. Restoring creates an undo step; current work is saved as a safety version first.</p><button data-restore-version class="primary">Restore this version</button>', /** Complete dialog; run element.querySelector. */ element => element.querySelector('[data-restore-version]').onclick = /** Compute element.query selector.onclick. Performs a network request. */ async event => {
              event.target.disabled = true;
              try {
                if (!await app.save()) throw new Error('Save current work before restoring a version.');
                await app.request('/files/' + app.fileId() + '/versions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ label: 'Before restoring ' + (result.version.label || 'version'), is_auto: true }) });
                app.replace(restored); element.close(); versions();
              } catch (error) { notify(error); event.target.disabled = false; }
            });
          } catch (error) { notify(error); }
        });
      } catch (error) { $('studio-versions-list').textContent = error.message; }
    }
    /** Compute conflict. */
    function conflict() {
      if (document.querySelector('[data-studio-conflict]')) return;
      const element = dialog('A newer version was saved', '<p class="panel-note">Your edits are kept as a local draft. Save your version as a separate design, or review the latest server version. Nothing is overwritten automatically.</p><div class="feature-dialog-actions"><button data-conflict-copy class="primary">Save my draft as a copy</button><button data-conflict-review>Review latest version</button></div><p role="status"></p>');
      element.dataset.studioConflict = 'true';
      element.querySelector('[data-conflict-copy]').onclick = /** Compute element.query selector.onclick. */ async event => {
        event.target.disabled = true;
        try { await app.saveCopy(); element.close(); } catch (error) { element.querySelector('[role=status]').textContent = error.message; event.target.disabled = false; }
      };
      element.querySelector('[data-conflict-review]').onclick = /** Compute element.query selector.onclick. Performs a network request. */ async () => {
        try {
          const result = await (await app.request('/files/' + app.fileId())).json(), latest = result.file.data.canvas || result.file.data;
          const description = latest.pages.length + ' pages · ' + latest.pages.reduce(/** Combine n and page.blocks.length. */ (n, page) => n + page.blocks.length, 0) + ' layers';
          const accepted = await MoreDialog.confirm('The latest saved design contains ' + description + '. Open it? Your current local draft will remain available in History.');
          if (accepted) { await app.reloadServer(); element.close(); }
        } catch (error) { element.querySelector('[role=status]').textContent = error.message; }
      };
    }
    /** Compute remember outside. Updates browser storage. */
    function rememberOutside(value){try{localStorage.setItem('studio-export-outside:'+app.fileId(),value?'include':'crop');}catch(_){} }
    /** Set outside export. */
    function setOutsideExport(value,remember){$('studio-export-outside').checked=value;$('studio-export-outside-controls').hidden=!value;if(value)$('studio-export-bleed').checked=false;if(remember){exportOutsideTouched=true;rememberOutside(value);}updateOutsideNote();}
    /** Export page ids. Returns the value selected by the condition. */
    function exportPageIds(){return $('studio-export-scope').value==='all'?doc().pages.map(/** Select p.id. */ p=>p.id):$('studio-export-scope').value==='selected'?[...$('studio-export-page-list').querySelectorAll('input:checked')].map(/** Select n.value. */ n=>n.value):[app.page().id];}
    /** Update outside note. */
    function updateOutsideNote(){if(!doc()||!global.StudioExportPolicy)return;const file=app.fileId();if(file!==exportPreferenceFile){exportPreferenceFile=file;let pref=null;try{pref=localStorage.getItem('studio-export-outside:'+file);}catch(_){}exportOutsideTouched=!!pref;$('studio-export-outside').checked=pref==='include';}
      const off=StudioExportPolicy.offPageArtwork(doc(),exportPageIds()).length>0;if(!exportOutsideTouched)$('studio-export-outside').checked=off;
      const note=$('studio-export-outside-note');note.hidden=!off;const message=$('studio-export-outside').checked?'Artwork extends outside the page. Full artwork export keeps it.':'Artwork extends outside the page. Page-only export will crop it.';if(note.textContent!==message)note.textContent=message;$('studio-export-outside-controls').hidden=!$('studio-export-outside').checked;
    }
    /** Compute review export bounds. Returns a new Promise value. */
    async function reviewExportBounds(settings,format){if(format==='html'||settings.outside||format==='pdf'&&settings.bleed||!global.StudioExportPolicy||!StudioExportPolicy.offPageArtwork(doc(),settings.ids).length)return true;
      const element=dialog('Keep the full artwork?','<p class="panel-note">Some objects extend outside the page. A page-only download will cut them off.</p><div class="feature-dialog-actions"><button data-export-keep class="primary">Include full artwork</button><button data-export-crop>Crop to page</button><button data-export-cancel>Cancel</button></div>');
      return new Promise(/** Connect completion and rejection for the review export bounds promise. */ resolve=>{let result=false;element.addEventListener('close',/** Handle close for element; run resolve. */ ()=>resolve(result),{once:true});element.querySelector('[data-export-keep]').onclick=/** Compute element.query selector.onclick. */ ()=>{setOutsideExport(true,true);settings.outside=true;settings.bleed=0;result=true;element.close();};element.querySelector('[data-export-crop]').onclick=/** Compute element.query selector.onclick. */ ()=>{settings.cropReviewed=true;result=true;element.close();};element.querySelector('[data-export-cancel]').onclick=/** Compute element.query selector.onclick. Returns the result of element.close. */ ()=>element.close();});
    }
    /** Export settings. Returns an object containing ids, outside, outsideBackground, outsideColor, outsidePadding, scale. */
    function exportSettings() {
      updateOutsideNote();
      const ids = $('studio-export-scope').value === 'all' ? doc().pages.map(/** Select page.id. */ page => page.id) : $('studio-export-scope').value === 'selected' ? [...$('studio-export-page-list').querySelectorAll('input:checked')].map(/** Select input.value. */ input => input.value) : [app.page().id];
      if (!ids.length) throw new Error('Choose at least one page to export.');
      if($('studio-export-outside').checked&&(!Number.isFinite(Number($('studio-export-outside-padding').value))||Number($('studio-export-outside-padding').value)<0||Number($('studio-export-outside-padding').value)>200))throw new Error('Choose extra space between 0 and 200 pixels.');
      return { ids, outside:$('studio-export-outside').checked,outsideBackground:$('studio-export-outside-background').value,outsideColor:$('studio-export-outside-color').value,outsidePadding:Number($('studio-export-outside-padding').value), scale: Number($('studio-export-scale').value), transparent: $('studio-export-transparent').checked, bleed: $('studio-export-bleed').checked ? Number($('studio-export-bleed-size').value) * 96 / 25.4 : 0 };
    }
    /** Render the supplied value. */
    function render() {
      $('studio-arrange').hidden = $('studio-stack').hidden = selected().length < 2;
      if (!doc()) return;
      loadFonts(); textStyles();
      if (!$('studio-export-page-list').matches(':focus-within')) {
        const checked = new Set([...$('studio-export-page-list').querySelectorAll('input:checked')].map(/** Select input.value. */ input => input.value));
        $('studio-export-page-list').innerHTML = doc().pages.map(/** Complete doc.pages.map; run esc and app.page. */ (page, index) => '<label><input type="checkbox" value="' + esc(page.id) + '"' + (checked.has(page.id) || !checked.size && page.id === app.page().id ? ' checked' : '') + '> ' + (index + 1) + ' · ' + esc(page.name) + '</label>').join('');
      }
      updateOutsideNote();
      const snap = !doc().editorSettings || doc().editorSettings.snap !== false;
      $('studio-snap-toggle').setAttribute('aria-pressed', String(snap));
      rememberSections();
      const expanded = expandedSections;
      $('props').querySelectorAll('[data-studio-extension]').forEach(/** Apply node.remove to this entry. */ node => node.remove());
      if (block()) {
        arrangement();
        if (block().type === 'image') photoTools(block());
        if (block().menuTable) { $('properties-title').textContent = 'Menu / price rows'; menuEditor(block()); }
      }
      if (!document.querySelector('[data-panel="history"]').hidden && versionsFile !== app.fileId()) { versionsFile = app.fileId(); versions(); }
      if (!document.querySelector('[data-panel="brand"]').hidden) {
        loadKits();
        const brand = doc().brand || {};
        ['contact','website'].forEach(/** Update node.value from the current entry. */ key => { const node = $('studio-brand-' + key); if (document.activeElement !== node) node.value = brand[key] || ''; });
        $('studio-brand-logo-preview').src = brand.logo || ''; $('studio-brand-logo-preview').hidden = !brand.logo;
      }
      if (creative) creative.render();
      if (workflows) workflows.render();
      $('props').querySelectorAll('details[data-studio-extension]').forEach(/** Update node.open from $.querySelectorAll. */ node => { if (expanded.has(node.querySelector('summary').textContent)) node.open = true; });
      scheduleChecks();
    }
    // Build secondary controls only in the panels where they are relevant.
    document.querySelector('[data-panel="text"]').insertAdjacentHTML('beforeend', '<div class="studio-extra-section"><h3>Text styles</h3><div id="studio-text-styles"></div><button id="studio-save-text-style">Save selection as a style</button><h3>Font previews</h3><div id="studio-font-previews"></div><button id="studio-upload-font">Upload a font</button><input id="studio-font-file" type="file" accept=".woff,.woff2,.ttf,.otf" hidden></div>');
    document.querySelector('[data-panel="elements"]').insertAdjacentHTML('beforeend', '<div class="studio-extra-section"><button id="studio-add-menu">Add menu / price rows</button><p class="panel-note">Editable items, descriptions, and aligned prices.</p></div>');
    document.querySelector('[data-panel="resize"]').insertAdjacentHTML('beforeend', '<div class="studio-extra-section"><h3>Adapt this design</h3><label class="field">Layout<select id="studio-adapt-mode"><option value="fit">Fit artwork · keep proportions</option><option value="reflow">Reflow · fill target format</option></select></label><button type="button" id="studio-adapt-story">Story · 1080 × 1920</button><button id="studio-adapt-copy">Preview adaptation</button><p class="panel-note">Preview the width and height above before creating a separate artboard.</p></div>');
    document.querySelector('[data-panel="brand"]').insertAdjacentHTML('beforeend', '<div class="studio-extra-section"><h3>Brand assets</h3><img id="studio-brand-logo-preview" alt="Brand logo" hidden><button id="studio-upload-logo">Upload brand logo</button><button id="studio-place-logo">Place logo on canvas</button><input id="studio-logo-file" type="file" accept="image/*" hidden><label class="field">Contact details<input id="studio-brand-contact" placeholder="Phone, address, or email"></label><label class="field">Website<input id="studio-brand-website" placeholder="yourbrand.com"></label><button id="studio-place-contact">Place contact details</button><h3>Across your projects</h3><select id="studio-brand-kits" aria-label="Saved brand kits"><option value="">Choose a saved kit</option></select><button id="studio-save-kit">Save current brand kit</button><p id="studio-kit-status" class="property-status"></p></div>');
    document.querySelector('.studio-rail').insertAdjacentHTML('beforeend', '<button data-tab="history" aria-pressed="false" title="History"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 12a9 9 0 1 0 3-7M3 3v6h6M12 7v5l3 2"/></svg><span>History</span></button>');
    document.querySelector('.studio-sidebar').insertAdjacentHTML('beforeend', '<section data-panel="history" hidden><div class="panel-heading"><h2>History &amp; recovery</h2></div><div class="studio-extra-section"><label class="field">Version name<input id="studio-version-name" placeholder="Ready for review"></label><button id="studio-save-version">Save named version</button><button id="studio-refresh-versions">Refresh versions</button><div id="studio-versions-list"></div><h3>Local recovery</h3><button id="studio-recover-draft">Review local draft</button><button id="studio-download-backup">Download design backup</button><p class="panel-note">Unsaved edits stay in this browser. Named versions are saved to your account when supported by your plan.</p></div></section>');
    document.querySelector('[data-tab="history"]').onclick = /** Compute document.query selector.onclick. Returns the result of app.panel. */ () => app.panel('history');
    $('workspace-status').insertAdjacentHTML('beforeend', '<div class="studio-production-tools"><button id="studio-snap-toggle" title="Snap to smart guides" aria-pressed="true">Snap</button><button type="button" id="studio-arrange" hidden>Arrange</button><button type="button" id="studio-stack" hidden title="Create a vertical layout group">Stack vertically</button><button id="studio-checks">Checks</button></div>');
    $('download-menu').insertAdjacentHTML('beforeend', '<details class="studio-export-options"><summary>Pages &amp; output</summary><label class="field">Pages<select id="studio-export-scope"><option value="current">Current page</option><option value="all">All pages</option><option value="selected">Selected pages</option></select></label><div id="studio-export-page-list" hidden></div><label class="field">Image size<select id="studio-export-scale"><option value="1">1× · original size</option><option value="2">2× · high resolution</option><option value="3">3× · high resolution</option></select></label><label><input id="studio-export-transparent" type="checkbox"> Transparent PNG background</label><div id="studio-export-outside-controls" hidden><p class="panel-note">Keeps floating objects, overlaps and shadows in PNG, JPG and PDF downloads. Your saved page size stays unchanged.</p><label class="field">Outside-page background<select id="studio-export-outside-background"><option value="transparent">Transparent · PNG / PDF</option><option value="page">Match page background</option><option value="custom">Choose a color</option></select></label><label class="field" id="studio-export-outside-color-field" hidden>Outside color<input id="studio-export-outside-color" type="color" value="#ffffff"></label><label class="field">Extra space · px<input id="studio-export-outside-padding" type="number" min="0" max="200" value="16"></label><p class="panel-note">Outside background affects only added space. The transparent PNG checkbox also removes the page color. JPG uses white for transparent areas; PDF shows white paper. HTML keeps the original bounds.</p></div><label><input id="studio-export-bleed" type="checkbox"> PDF bleed and crop marks</label><label class="field">Bleed · mm<input id="studio-export-bleed-size" type="number" min="1" max="10" value="3"></label></details>');
    $('download-menu').querySelector('strong').insertAdjacentHTML('afterend','<div class="studio-export-full-art"><label><input id="studio-export-outside" type="checkbox"> Include artwork outside page</label><p id="studio-export-outside-note" class="panel-note" role="status" hidden>Artwork extends outside the page. Full artwork export is enabled to keep it.</p></div>');
    $('studio-export-outside').onchange=/** Compute $.onchange. Returns the result of setOutsideExport. */ ()=>setOutsideExport($('studio-export-outside').checked,true);
    $('studio-export-bleed').onchange=/** Compute $.onchange. */ ()=>{if($('studio-export-bleed').checked){$('studio-export-outside').checked=false;$('studio-export-outside-controls').hidden=true;exportOutsideTouched=true;rememberOutside(false);updateOutsideNote();}};
    $('studio-export-page-list').onchange=updateOutsideNote;
    $('studio-export-outside-background').onchange=/** Compute $.onchange. */ ()=>{$('studio-export-outside-color-field').hidden=$('studio-export-outside-background').value!=='custom';};
    $('studio-export-scope').onchange = /** Compute $.onchange. */ event => { $('studio-export-page-list').hidden = event.target.value !== 'selected';updateOutsideNote(); };
    $('studio-checks').onclick = showChecks;
    $('studio-arrange').onclick = openArrange;
    $('studio-stack').onclick = app.stackSelection;
    $('studio-snap-toggle').onclick = /** Compute $.onclick. */ () => { if (!doc()) return; doc().editorSettings = Object.assign({}, doc().editorSettings, { snap: doc().editorSettings && doc().editorSettings.snap === false }); app.commit(); };
    $('studio-upload-font').onclick = /** Compute $.onclick. */ () => { if (doc()) $('studio-font-file').click(); else app.status('Open a design before uploading a font.'); };
    $('studio-font-file').onchange = /** Compute $.onchange. */ event => { customFont(event.target.files[0]).catch(notify); event.target.value = ''; };
    $('studio-save-text-style').onclick = /** Compute $.onclick. */ async () => {
      if (!block() || !F.textTypes.has(block().type)) { app.status('Select text to save a style.'); return; }
      const name = await MoreDialog.prompt('Text style name', 'My text style'); if (!name || !name.trim()) return;
      if (!doc().savedTextStyles) doc().savedTextStyles = [];
      doc().savedTextStyles.push(Object.assign({ id: crypto.randomUUID(), name: name.trim().slice(0, 60) }, Object.fromEntries(styleKeys.map(/** Build a result tuple. */ key => [key, block()[key]])))); app.commit();
    };
    $('studio-add-menu').onclick = /** Compute $.onclick. Returns the result of add. */ () => add('table', { menuTable: true, tableHeader: false, tableData: [['Your item', 'A short description', '120'], ['Another item', 'Something worth trying', '180'], ['One more', 'Add your details', '90']], width: Math.min(600, app.page() ? app.page().width - 120 : 600), height: 204, menuRowHeight: 68, fontSize: 22, fontFamily: 'Arial, sans-serif', color: '#20211e' });
    $('studio-adapt-copy').onclick = () => {
      try { previewAdaptation(); } catch (error) { notify(error); }
    };
    $('studio-adapt-story').onclick = () => {
      $('resize-width').value = 1080;
      $('resize-height').value = 1920;
      $('studio-adapt-mode').value = 'reflow';
      $('studio-adapt-copy').click();
    };
    document.querySelector('[data-panel="resize"]').insertAdjacentHTML('beforeend','<div class="studio-extra-section"><h3>Campaign formats</h3><p class="panel-note">Create matching versions from the current page. Campaign templates use layouts designed for each format; other designs are fitted proportionally.</p>'+Object.entries(StudioCampaign.formats).map(/** Complete Object.entries.map; run includes. */ ([id,f])=>'<label class="studio-campaign-choice"><input type="checkbox" data-campaign-format="'+id+'"'+(['square','story','flyer'].includes(id)?' checked':'')+'> '+f.label+'</label>').join('')+'<button id="studio-create-campaign">Create matching formats</button></div>');
    $('studio-create-campaign').onclick=/** Compute $.onclick. */ ()=>{
      if(!doc())return;
      try{const formats=[...document.querySelectorAll('[data-campaign-format]:checked')].map(/** Select node.dataset.campaign format. */ node=>node.dataset.campaignFormat);if(!formats.length)throw new Error('Choose at least one campaign format.');const source=app.page(),group=source.campaignGroup||crypto.randomUUID();const copies=formats.map(/** Reuse page. */ format=>{const page=StudioData.clonePage(StudioCampaign.variant(source,format));page.campaignGroup=group;page.name=source.name+' · '+StudioCampaign.formats[format].label;return page;});source.campaignGroup=group;doc().pages.push(...copies);app.commit();app.status('Matching formats created. Review design checks before export.');}catch(error){notify(error);}
    };
    $('studio-upload-logo').onclick = /** Compute $.onclick. */ () => { if (doc()) $('studio-logo-file').click(); };
    $('studio-logo-file').onchange = /** Compute $.onchange. */ async event => {
      const file = event.target.files[0], targetDoc = doc(); event.target.value = ''; if (!file || !targetDoc) return;
      try { const asset = await uploadAsset(file); if (doc() !== targetDoc) throw new Error('The design changed during upload. Upload the logo again.'); doc().brand = Object.assign({}, doc().brand, { logo: asset.url }); app.commit(); } catch (error) { notify(error); }
    };
    $('studio-place-logo').onclick = /** Compute $.onclick. */ async () => {
      const src = doc() && doc().brand && doc().brand.logo; if (!src) { app.status('Upload or load a brand logo first.'); return; }
      try { const image = await moreImageOps.loadImage(src); add('image', { src, width: 200, height: 200 * image.naturalHeight / image.naturalWidth, sourceWidth: image.naturalWidth, sourceHeight: image.naturalHeight, objectFit: 'contain', layerName: 'Brand logo' }); } catch (error) { notify(error); }
    };
    ['contact','website'].forEach(/** Update $.onchange from the current entry. */ key => $('studio-brand-' + key).onchange = /** Compute $.onchange. */ event => { if (!doc()) return; doc().brand = Object.assign({}, doc().brand, { [key]: event.target.value }); app.commit(); });
    $('studio-place-contact').onclick = /** Compute $.onclick. */ () => { const brand = doc() && doc().brand || {}; add('body', { text: [brand.contact, brand.website].filter(Boolean).join('\n') || 'Your contact details', fontFamily: brand.font || 'Arial, sans-serif', fontSize: 22, color: brand.color || '#20211e', width: 500, height: 100 }); };
    $('studio-save-kit').onclick = /** Compute $.onclick. Returns the result of saveKit.catch. */ () => saveKit().catch(notify);
    $('studio-brand-kits').onchange = /** Compute $.onchange. */ event => {
      const kit = kits.find(/** Match item.id to event.target.value. */ item => item.id === event.target.value); if (!kit || !doc()) return;
      doc().brand = F.clone(kit.payload.brand || {});
      doc().customFonts = (doc().customFonts || []).concat((kit.payload.fonts || []).filter(/** Exclude some. */ font => !(doc().customFonts || []).some(/** Match old.id to font.id. */ old => old.id === font.id)));
      app.commit(); app.status('Brand kit loaded into this project.');
    };
    $('studio-save-version').onclick = /** Compute $.onclick. Performs a network request. */ async () => {
      try { if (!await app.save()) throw new Error('Save current work before creating a version.'); await app.request('/files/' + app.fileId() + '/versions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ label: $('studio-version-name').value.trim() || 'Saved version' }) }); versions(); app.status('Named version saved.'); } catch (error) { notify(error); }
    };
    $('studio-refresh-versions').onclick = versions;
    $('studio-recover-draft').onclick = /** Compute $.onclick. Returns the result of app.recoverDraft. */ () => app.recoverDraft();
    $('studio-download-backup').onclick = /** Compute $.onclick. */ () => {
      if (!doc()) return; const blob = new Blob([JSON.stringify(doc(), null, 2)], { type: 'application/json' }), url = URL.createObjectURL(blob), link = document.createElement('a'); link.href = url; link.download = 'studio-design-backup.json'; link.click(); setTimeout(/** Defer URL.revokeObjectURL until this scheduled callback. */ () => URL.revokeObjectURL(url), 4000);
    };
    return { cropOnCanvas, cancelCanvasCrop, editImage: b => creative && creative.maskEditor(b), render, rememberSections, conflict, exportSettings,reviewExportBounds,textChanged:scheduleChecks, checks: allChecks };
  }
  global.StudioWorkbench = { mount };
})(typeof window !== 'undefined' ? window : globalThis);
