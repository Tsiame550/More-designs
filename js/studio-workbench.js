/* Contextual production tools for Studio. Uses the host's history, save and access checks. */
(function (global) {
  'use strict';
  const F = global.StudioFeatures, esc = F.escape;
  const fontOptions = ['Arial, sans-serif','Georgia, serif','Courier New, monospace','Verdana, sans-serif','Trebuchet MS, sans-serif'];
  const styleKeys = ['fontFamily','fontSize','fontWeight','fontStyle','lineHeight','letterSpacing','color','align'];
  function mount(app) {
    const $ = id => document.getElementById(id);
    let exportPreferenceFile=null,exportOutsideTouched=false;
    let checkTimer=null;
    let frame = 0, issues = [], versionsFile = '', kitsLoaded = false, kits = [], cropDialog = null;
    const imageSizes = new Map(), expandedSections = new Set();
    function rememberSections() { $('props').querySelectorAll('details[data-studio-extension]').forEach(node => { const title = node.querySelector('summary').textContent; if (node.open) expandedSections.add(title); else expandedSections.delete(title); }); }
    const creative = global.StudioCreative ? StudioCreative.mount(app, { dialog, uploadAsset }) : null;
    const workflows = global.StudioWorkflows ? StudioWorkflows.mount(app, { dialog, uploadAsset }) : null;
    const notify = error => app.status(error.message || String(error));
    function doc() { return app.document(); }
    function selected() { return app.selection(); }
    function block() { return selected()[0]; }
    function locked(b) { return !b || StudioLayers.layerState(app.page(), b).locked; }
    function add(type, props) {
      if (!doc()) { app.status('Create or open a design first.'); return; }
      const b = StudioData.createBlock(type, Object.assign({ x: 60, y: 60, zIndex: StudioData.nextZIndex(app.page()) }, props));
      app.page().blocks.push(b); app.select([b.id]); app.commit(); return b;
    }
    function dialog(title, content, setup) {
      const element = document.createElement('dialog'); element.className = 'studio-feature-dialog';
      element.innerHTML = '<div class="feature-dialog-head"><strong>' + esc(title) + '</strong><button type="button" data-close aria-label="Close">×</button></div><div class="feature-dialog-body">' + content + '</div>';
      const previous = document.activeElement;
      element.setAttribute('aria-label', title); document.body.appendChild(element); element.showModal();
      element.querySelector('[data-close]').onclick = () => element.close();
      element.addEventListener('keydown',event=>{if(event.key!=='Tab')return;const items=[...element.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,summary,[tabindex]:not([tabindex="-1"])')].filter(node=>!node.disabled&&node.getClientRects().length);const first=items[0],last=items[items.length-1];if(!first)return;if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}});
      element.addEventListener('close', () => { element.remove(); if (previous && previous.isConnected) previous.focus(); }, { once: true });
      if (setup) setup(element); return element;
    }
    function textStyles() {
      const styles = [{ id: 'title', name: 'Title', fontSize: 64, fontWeight: 700, lineHeight: 1.05 }, { id: 'subtitle', name: 'Subtitle', fontSize: 36, fontWeight: 600, lineHeight: 1.2 }, { id: 'body', name: 'Body', fontSize: 28, fontWeight: 400, lineHeight: 1.4 }, { id: 'caption', name: 'Caption', fontSize: 18, fontWeight: 400, lineHeight: 1.4 }].concat(doc() && doc().savedTextStyles || []);
      $('studio-text-styles').innerHTML = styles.map((style, index) => '<button data-style-index="' + index + '" title="' + esc(style.name) + '"><span style="font-family:' + esc(style.fontFamily || 'Arial, sans-serif') + ';font-weight:' + (style.fontWeight || 400) + ';font-size:' + Math.min(22, Math.max(13, style.fontSize / 2)) + 'px">' + esc(style.name) + '</span><small>' + style.fontSize + ' px</small></button>').join('');
      $('studio-text-styles').querySelectorAll('button').forEach(button => button.onclick = () => {
        const style = styles[Number(button.dataset.styleIndex)], patch = Object.fromEntries(styleKeys.filter(key => style[key] != null).map(key => [key, style[key]]));
        if (block() && F.textTypes.has(block().type)) app.patch(patch);
        else add('headline', Object.assign({ text: style.name, width: Math.min(600, app.page() ? app.page().width * .8 : 600), height: Math.max(80, style.fontSize * 2) }, patch));
      });
    }
    function loadFonts() {
      if (!doc()) return;
      StudioTypography.injectCustomFonts(doc());
      const select = $('tool-font');
      if (select) {
        const current = block() && block().fontFamily;
        const choices = fontOptions.map(value => ({ stack: value, label: value.split(',')[0] })).concat((doc().customFonts || []).map(font => ({ stack: font.stack, label: font.label })));
        choices.forEach(font => { let option = [...select.options].find(item => item.value === font.stack); if (!option) { option = new Option(font.label, font.stack); select.add(option); } option.textContent = font.label; option.style.fontFamily = font.stack; });
        select.value = current || 'Arial, sans-serif';
      }
      $('studio-font-previews').innerHTML = fontOptions.concat((doc().customFonts || []).map(font => font.stack)).map((font, index) => '<button data-font-index="' + index + '" style="font-family:' + esc(font) + '">' + esc(index < fontOptions.length ? font.split(',')[0].replace(/'/g, '') : doc().customFonts[index - fontOptions.length].label) + '<span>Aa</span></button>').join('');
      $('studio-font-previews').querySelectorAll('button').forEach(button => button.onclick = () => {
        const font = fontOptions.concat((doc().customFonts || []).map(item => item.stack))[Number(button.dataset.fontIndex)];
        if (block() && F.textTypes.has(block().type)) app.patch({ fontFamily: font }); else add('headline', { text: 'Your words, your style.', width: 550, height: 160, fontSize: 48, fontFamily: font });
      });
    }
    async function uploadAsset(file, name) {
      const data = new FormData(); data.append('file', file, name || file.name || 'image.png');
      return (await (await app.request('/assets', { method: 'POST', body: data })).json()).asset;
    }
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
    function menuEditor(b) {
      const details = document.createElement('div'); details.className = 'studio-menu-editor'; details.dataset.studioExtension = 'menu';
      details.innerHTML = '<label class="field">Menu / price rows<textarea id="studio-menu-rows" rows="8" aria-label="Menu rows">' + esc((b.tableData || []).map(row => row.join(' | ')).join('\n')) + '</textarea></label><p class="panel-note">One row per line: name | description | price. Prices stay aligned.</p><div class="field-row"><label class="field">Row height<input id="studio-menu-height" type="number" min="30" max="300" value="' + (b.menuRowHeight || 68) + '"></label><label class="field">Font size<input id="studio-menu-size" type="number" min="8" max="100" value="' + (b.fontSize || 22) + '"></label></div><button id="studio-update-menu">Update rows</button>';
      $('props').prepend(details);
      $('studio-update-menu').disabled = locked(b);
      $('studio-update-menu').onclick = () => {
        const rows = F.menuRows($('studio-menu-rows').value);
        if (!rows.length) { app.status('Add at least one menu row.'); return; }
        const height = Math.max(30, Math.min(300, Number($('studio-menu-height').value) || 68));
        app.patch({ tableData: rows, menuRowHeight: height, fontSize: Math.max(8, Math.min(100, Number($('studio-menu-size').value) || 22)), height: rows.length * height });
      };
    }
    async function crop(b) {
      if (locked(b)) return;
      const source = b.src, image = await moreImageOps.loadImage(source);
      const sw = image.naturalWidth, sh = image.naturalHeight;
      let zoom = 1, x = .5, y = .5, drag = null;
      if (b.crop) {
        const base = F.coverCrop(b, sw, sh, 1, .5, .5);
        zoom = Math.max(1, base.w / b.crop.w); x = b.crop.x / Math.max(.0001, 1 - b.crop.w); y = b.crop.y / Math.max(.0001, 1 - b.crop.h);
      }
      const width = Math.min(500, b.width), height = width * b.height / b.width;
      cropDialog = dialog('Reposition photo', '<p class="panel-note">Drag to move the photo inside its frame. The original image stays intact.</p><div class="studio-crop-preview" style="width:' + width + 'px;height:' + height + 'px;max-height:55vh;aspect-ratio:' + b.width + '/' + b.height + '"><canvas></canvas></div><label class="field">Zoom<input data-crop-zoom type="range" min="1" max="5" step=".01" value="' + zoom + '"></label><div class="feature-dialog-actions"><button data-crop-reset>Reset</button><button data-crop-apply class="primary">Apply crop</button></div>', element => {
        const canvas = element.querySelector('canvas'); canvas.width = Math.round(width * 2); canvas.height = Math.round(height * 2);
        function paint() { const c = F.coverCrop(b, sw, sh, zoom, x, y), ctx = canvas.getContext('2d'); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(image, c.x * sw, c.y * sh, c.w * sw, c.h * sh, 0, 0, canvas.width, canvas.height); }
        canvas.onpointerdown = event => { canvas.setPointerCapture(event.pointerId); drag = { px: event.clientX, py: event.clientY, x, y }; };
        canvas.onpointermove = event => { if (!drag) return; const rect = canvas.getBoundingClientRect(), c = F.coverCrop(b, sw, sh, zoom, x, y); x = Math.max(0, Math.min(1, drag.x - (event.clientX - drag.px) / rect.width * c.w / Math.max(.001, 1 - c.w))); y = Math.max(0, Math.min(1, drag.y - (event.clientY - drag.py) / rect.height * c.h / Math.max(.001, 1 - c.h))); paint(); };
        canvas.onpointerup = canvas.onpointercancel = () => { drag = null; };
        element.querySelector('[data-crop-zoom]').oninput = event => { zoom = Number(event.target.value); paint(); };
        element.querySelector('[data-crop-reset]').onclick = () => { zoom = 1; x = y = .5; element.querySelector('[data-crop-zoom]').value = 1; paint(); };
        element.querySelector('[data-crop-apply]').onclick = () => { if (b.src !== source) { app.status('The source photo changed. Reopen the crop editor.'); return; } app.patch({ crop: F.coverCrop(b, sw, sh, zoom, x, y), objectFit: 'cover', sourceWidth: sw, sourceHeight: sh }); element.close(); };
        paint();
      });
    }
    async function removeBackground(b) {
      if (locked(b)) return;
      const source = b.src, targetDoc = doc(), targetPage = app.page(); app.status('Removing background…');
      const result = await moreImageOps.removeBackground(source, 36, 2);
      const blob = await (await fetch(result)).blob(), asset = await uploadAsset(blob, 'cutout.png');
      if (doc() !== targetDoc || app.page() !== targetPage || !targetPage.blocks.includes(b) || b.src !== source || locked(b)) throw new Error('The photo or design changed while removing its background. Try again.');
      Object.assign(b, { src: asset.url, fill: 'transparent' }); app.commit();
    }
    function photoTools(b) {
      const tools = document.createElement('details'); tools.className = 'property-section'; tools.dataset.studioExtension = 'photo'; tools.open = true;
      tools.innerHTML = '<summary>Photo framing</summary><div class="studio-photo-actions"><button id="studio-replace-photo">Replace photo</button><input id="studio-replace-file" type="file" accept="image/*" hidden><button id="studio-select-subject">Select subject</button><button id="studio-reposition">Crop / reposition</button><button id="studio-remove-background">Remove solid backdrop</button></div><label class="field">Shape mask<select id="studio-photo-mask">' + StudioImages.MASK_PRESETS.map(mask => '<option value="' + mask.id + '">' + esc(mask.label) + '</option>').join('') + '</select></label><p class="property-status">Select subject for people and products, or remove a solid backdrop. Refine the result in Layer mask.</p>';
      $('props').appendChild(tools); tools.querySelectorAll('button,select').forEach(node => node.disabled = locked(b));
      $('studio-photo-mask').value = b.imageMask || '';
      $('studio-photo-mask').onchange = event => app.patch({ imageMask: event.target.value });
      $('studio-replace-photo').onclick=()=>$('studio-replace-file').click();
      $('studio-replace-file').onchange=async event=>{const file=event.target.files[0],targetDoc=doc(),targetPage=app.page(),source=b.src;event.target.value='';if(!file)return;try{if(!file.type.startsWith('image/')||file.size>24*1024*1024)throw new Error('Choose an image under 24 MB.');const asset=await uploadAsset(file),image=await moreImageOps.loadImage(asset.url);if(doc()!==targetDoc||app.page()!==targetPage||!targetPage.blocks.includes(b)||locked(b)||b.src!==source)throw new Error('The photo changed during upload. Try again.');Object.assign(b,{src:asset.url,sourceWidth:image.naturalWidth,sourceHeight:image.naturalHeight,sourceVector:file.type==='image/svg+xml',crop:null,layerMask:null,textMask:null,maskDisabled:false});app.commit();}catch(error){notify(error);}};
      $('studio-select-subject').onclick = () => creative.selectSubject(b);
      $('studio-reposition').onclick = () => crop(b).catch(notify);
      $('studio-remove-background').onclick = () => removeBackground(b).catch(notify);
    }
    function arrangement() {
      if (!block()) return;
      const details = document.createElement('details'); details.className = 'property-section'; details.dataset.studioExtension = 'align'; details.open = selected().length > 1;
      details.innerHTML = '<summary>Align &amp; space</summary><label class="field">Align to<select id="studio-align-reference"><option value="selection">Selection</option><option value="page">Page</option></select></label><div class="studio-align-grid">' + ['left','center','right','top','middle','bottom'].map(mode => '<button data-studio-align="' + mode + '">' + mode[0].toUpperCase() + mode.slice(1) + '</button>').join('') + '</div><div class="studio-align-grid"><button data-distribute="x">Equal horizontal gaps</button><button data-distribute="y">Equal vertical gaps</button></div>';
      $('props').appendChild(details);
      details.querySelectorAll('[data-studio-align]').forEach(button => button.onclick = () => { if (F.align(app.page(), app.ids(), button.dataset.studioAlign, $('studio-align-reference').value)) app.commit(); });
      details.querySelectorAll('[data-distribute]').forEach(button => { button.disabled = selected().length < 3; button.onclick = () => { if (F.distribute(app.page(), app.ids(), button.dataset.distribute)) app.commit(); }; });
    }
    function measureText(document, allPages) {
      const found = [], pages = allPages ? document.pages : [app.page()].filter(Boolean);
      const host = global.document.createElement('div'); host.style.cssText = 'position:fixed;left:-20000px;top:0;visibility:hidden;pointer-events:none;contain:layout';
      global.document.body.appendChild(host);
      pages.forEach(page => page.blocks.filter(b => F.textTypes.has(b.type) && !StudioLayers.layerState(page, b).hidden).forEach(b => {
        host.innerHTML = StudioEditor.renderBlockHtml(b, { doc: document, page });
        const node = host.firstElementChild; if (!node) return;
        node.style.transform = 'none'; node.style.left = node.style.top = '0px';
        if (node.scrollHeight > b.height + 2 || node.scrollWidth > b.width + 2) found.push({ page: page.id, block: b.id, code: 'text-overflow', message: (b.layerName || String(b.text).slice(0, 30)) + ': text does not fit its frame.' });
      }));
      host.remove(); return found;
    }
    function scheduleChecks() {
      clearTimeout(checkTimer);cancelAnimationFrame(frame);
      checkTimer=setTimeout(()=>{if(document.activeElement?.matches('#prop-text,.inline-editor'))return;frame = requestAnimationFrame(() => {
        if (!doc()) return;
        issues = F.productionChecks(doc()).concat(measureText(doc(), false));
        $('studio-checks').textContent = issues.length ? issues.length + (issues.length === 1 ? ' check' : ' checks') : 'Checks';
        $('studio-checks').classList.toggle('has-issues', !!issues.length);
        document.querySelectorAll('#page-stage .studio-overflow-warning').forEach(node => node.remove());
        issues.filter(issue => issue.code === 'text-overflow' && issue.page === app.page().id).forEach(issue => {
          const node = [...document.querySelectorAll('#page-stage .block')].find(node => node.dataset.id === issue.block);
          if (node) { const badge = document.createElement('button'); badge.className = 'studio-overflow-warning'; badge.textContent = 'Text overflow'; badge.title = 'Increase the frame size or reduce the font size'; badge.onclick = event => { event.stopPropagation(); app.select([issue.block]); app.render(); }; node.appendChild(badge); }
        });
      });},250);
    }
    async function allChecks() {
      if (!doc()) return [];
      await document.fonts.ready;
      await Promise.all(doc().pages.flatMap(page => page.blocks).filter(b => b.type === 'image' && b.src && !b.sourceWidth).map(async b => {
        try { let size = imageSizes.get(b.src); if (!size) { const image = await moreImageOps.loadImage(b.src); size = [image.naturalWidth, image.naturalHeight]; imageSizes.set(b.src, size); } b.sourceWidth = size[0]; b.sourceHeight = size[1]; } catch (_) { /* Unavailable images are reported separately below. */ }
      }));
      const checks = F.productionChecks(doc()).concat(measureText(doc(), true));
      await Promise.all((doc().customFonts || []).map(async font => { try { const faces = await document.fonts.load('16px ' + (font.stack || font.family || font.label)); if (!faces.length) throw new Error('missing'); } catch (_) { checks.push({ page: doc().pages[0].id, block: '', code: 'font', message: (font.label || 'Custom font') + ' could not be loaded; export may use a fallback font.' }); } }));
      doc().pages.forEach(page => page.blocks.filter(b => b.type === 'image' && b.src && !b.sourceWidth).forEach(b => checks.push({ page: page.id, block: b.id, code: 'missing-image', message: 'An image could not be loaded. Check its source before exporting.' })));
      return checks;
    }
    function showChecks() {
      allChecks().then(checks => dialog('Design checks', checks.length ? '<p class="panel-note">Review these before sharing or printing. Decorative artwork may intentionally extend beyond the canvas.</p><ul class="studio-check-list">' + checks.map(check => '<li><button data-check-block="' + esc(check.block) + '" data-check-page="' + esc(check.page) + '">' + esc(check.message) + '</button></li>').join('') + '</ul>' : '<p class="property-status">No frame overflow, off-canvas content, or known low-resolution photos found.</p>', element => element.querySelectorAll('[data-check-block]').forEach(button => button.onclick = () => { app.select([button.dataset.checkBlock], button.dataset.checkPage); app.render(); element.close(); }))).catch(notify);
    }
    async function loadKits() {
      if (kitsLoaded) return;
      kitsLoaded = true;
      try { const response = await (await app.request('/library')).json(); kits = (response.items || []).filter(item => item.kind === 'studio-brand-kit'); renderKits(); }
      catch (error) { kitsLoaded = false; $('studio-kit-status').textContent = 'Could not load saved kits. Reopen Brand to retry.'; }
    }
    function renderKits() {
      $('studio-brand-kits').innerHTML = '<option value="">Choose a saved kit</option>' + kits.map(kit => '<option value="' + esc(kit.id) + '">' + esc(kit.name) + '</option>').join('');
    }
    async function saveKit() {
      if (!doc()) throw new Error('Create or open a design first.');
      const brand = Object.assign({}, doc().brand, { contact: $('studio-brand-contact').value, website: $('studio-brand-website').value });
      const payload = { brand, fonts: doc().customFonts || [] };
      const result = await (await app.request('/library', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: brand.name || 'My brand kit', kind: 'studio-brand-kit', payload }) })).json();
      kits.push({ id: result.item.id, name: brand.name || 'My brand kit', payload }); renderKits(); app.status('Brand kit saved to your account for other projects.');
    }
    async function versions() {
      if (!app.fileId()) return;
      $('studio-versions-list').innerHTML = '<p class="property-status">Loading versions…</p>';
      try {
        const result = await (await app.request('/files/' + app.fileId() + '/versions')).json();
        $('studio-versions-list').innerHTML = (result.versions || []).map(version => '<button data-version="' + esc(version.id) + '"><strong>' + esc(version.label || 'Untitled version') + '</strong><small>' + esc(new Date(version.created_at).toLocaleString()) + '</small></button>').join('') || '<p class="property-status">No named versions yet.</p>';
        $('studio-versions-list').querySelectorAll('button').forEach(button => button.onclick = async () => {
          try {
            const result = await (await app.request('/files/' + app.fileId() + '/versions/' + button.dataset.version)).json();
            const data = result.version.data, restored = data.canvas || data;
            dialog('Restore version', '<p>' + esc(result.version.label || 'Saved version') + '</p><p class="panel-note">' + restored.pages.length + ' pages · ' + restored.pages.reduce((n, page) => n + page.blocks.length, 0) + ' layers. Restoring creates an undo step; current work is saved as a safety version first.</p><button data-restore-version class="primary">Restore this version</button>', element => element.querySelector('[data-restore-version]').onclick = async event => {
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
    function conflict() {
      if (document.querySelector('[data-studio-conflict]')) return;
      const element = dialog('A newer version was saved', '<p class="panel-note">Your edits are kept as a local draft. Save your version as a separate design, or review the latest server version. Nothing is overwritten automatically.</p><div class="feature-dialog-actions"><button data-conflict-copy class="primary">Save my draft as a copy</button><button data-conflict-review>Review latest version</button></div><p role="status"></p>');
      element.dataset.studioConflict = 'true';
      element.querySelector('[data-conflict-copy]').onclick = async event => {
        event.target.disabled = true;
        try { await app.saveCopy(); element.close(); } catch (error) { element.querySelector('[role=status]').textContent = error.message; event.target.disabled = false; }
      };
      element.querySelector('[data-conflict-review]').onclick = async () => {
        try {
          const result = await (await app.request('/files/' + app.fileId())).json(), latest = result.file.data.canvas || result.file.data;
          const description = latest.pages.length + ' pages · ' + latest.pages.reduce((n, page) => n + page.blocks.length, 0) + ' layers';
          const accepted = await MoreDialog.confirm('The latest saved design contains ' + description + '. Open it? Your current local draft will remain available in History.');
          if (accepted) { await app.reloadServer(); element.close(); }
        } catch (error) { element.querySelector('[role=status]').textContent = error.message; }
      };
    }
    function rememberOutside(value){try{localStorage.setItem('studio-export-outside:'+app.fileId(),value?'include':'crop');}catch(_){} }
    function setOutsideExport(value,remember){$('studio-export-outside').checked=value;$('studio-export-outside-controls').hidden=!value;if(value)$('studio-export-bleed').checked=false;if(remember){exportOutsideTouched=true;rememberOutside(value);}updateOutsideNote();}
    function exportPageIds(){return $('studio-export-scope').value==='all'?doc().pages.map(p=>p.id):$('studio-export-scope').value==='selected'?[...$('studio-export-page-list').querySelectorAll('input:checked')].map(n=>n.value):[app.page().id];}
    function updateOutsideNote(){if(!doc()||!global.StudioExportPolicy)return;const file=app.fileId();if(file!==exportPreferenceFile){exportPreferenceFile=file;let pref=null;try{pref=localStorage.getItem('studio-export-outside:'+file);}catch(_){}exportOutsideTouched=!!pref;$('studio-export-outside').checked=pref==='include';}
      const off=StudioExportPolicy.offPageArtwork(doc(),exportPageIds()).length>0;if(!exportOutsideTouched)$('studio-export-outside').checked=off;
      const note=$('studio-export-outside-note');note.hidden=!off;const message=$('studio-export-outside').checked?'Artwork extends outside the page. Full artwork export keeps it.':'Artwork extends outside the page. Page-only export will crop it.';if(note.textContent!==message)note.textContent=message;$('studio-export-outside-controls').hidden=!$('studio-export-outside').checked;
    }
    async function reviewExportBounds(settings,format){if(format==='html'||settings.outside||format==='pdf'&&settings.bleed||!global.StudioExportPolicy||!StudioExportPolicy.offPageArtwork(doc(),settings.ids).length)return true;
      const element=dialog('Keep the full artwork?','<p class="panel-note">Some objects extend outside the page. A page-only download will cut them off.</p><div class="feature-dialog-actions"><button data-export-keep class="primary">Include full artwork</button><button data-export-crop>Crop to page</button><button data-export-cancel>Cancel</button></div>');
      return new Promise(resolve=>{let result=false;element.addEventListener('close',()=>resolve(result),{once:true});element.querySelector('[data-export-keep]').onclick=()=>{setOutsideExport(true,true);settings.outside=true;settings.bleed=0;result=true;element.close();};element.querySelector('[data-export-crop]').onclick=()=>{settings.cropReviewed=true;result=true;element.close();};element.querySelector('[data-export-cancel]').onclick=()=>element.close();});
    }
    function exportSettings() {
      updateOutsideNote();
      const ids = $('studio-export-scope').value === 'all' ? doc().pages.map(page => page.id) : $('studio-export-scope').value === 'selected' ? [...$('studio-export-page-list').querySelectorAll('input:checked')].map(input => input.value) : [app.page().id];
      if (!ids.length) throw new Error('Choose at least one page to export.');
      if($('studio-export-outside').checked&&(!Number.isFinite(Number($('studio-export-outside-padding').value))||Number($('studio-export-outside-padding').value)<0||Number($('studio-export-outside-padding').value)>200))throw new Error('Choose extra space between 0 and 200 pixels.');
      return { ids, outside:$('studio-export-outside').checked,outsideBackground:$('studio-export-outside-background').value,outsideColor:$('studio-export-outside-color').value,outsidePadding:Number($('studio-export-outside-padding').value), scale: Number($('studio-export-scale').value), transparent: $('studio-export-transparent').checked, bleed: $('studio-export-bleed').checked ? Number($('studio-export-bleed-size').value) * 96 / 25.4 : 0 };
    }
    function render() {
      if (!doc()) return;
      loadFonts(); textStyles();
      if (!$('studio-export-page-list').matches(':focus-within')) {
        const checked = new Set([...$('studio-export-page-list').querySelectorAll('input:checked')].map(input => input.value));
        $('studio-export-page-list').innerHTML = doc().pages.map((page, index) => '<label><input type="checkbox" value="' + esc(page.id) + '"' + (checked.has(page.id) || !checked.size && page.id === app.page().id ? ' checked' : '') + '> ' + (index + 1) + ' · ' + esc(page.name) + '</label>').join('');
      }
      updateOutsideNote();
      const snap = !doc().editorSettings || doc().editorSettings.snap !== false;
      $('studio-snap-toggle').setAttribute('aria-pressed', String(snap));
      rememberSections();
      const expanded = expandedSections;
      $('props').querySelectorAll('[data-studio-extension]').forEach(node => node.remove());
      if (block()) {
        arrangement();
        if (block().type === 'image') photoTools(block());
        if (block().menuTable) { $('properties-title').textContent = 'Menu / price rows'; menuEditor(block()); }
      }
      if (!document.querySelector('[data-panel="history"]').hidden && versionsFile !== app.fileId()) { versionsFile = app.fileId(); versions(); }
      if (!document.querySelector('[data-panel="brand"]').hidden) {
        loadKits();
        const brand = doc().brand || {};
        ['contact','website'].forEach(key => { const node = $('studio-brand-' + key); if (document.activeElement !== node) node.value = brand[key] || ''; });
        $('studio-brand-logo-preview').src = brand.logo || ''; $('studio-brand-logo-preview').hidden = !brand.logo;
      }
      if (creative) creative.render();
      if (workflows) workflows.render();
      $('props').querySelectorAll('details[data-studio-extension]').forEach(node => { if (expanded.has(node.querySelector('summary').textContent)) node.open = true; });
      scheduleChecks();
    }
    // Build secondary controls only in the panels where they are relevant.
    document.querySelector('[data-panel="text"]').insertAdjacentHTML('beforeend', '<div class="studio-extra-section"><h3>Text styles</h3><div id="studio-text-styles"></div><button id="studio-save-text-style">Save selection as a style</button><h3>Font previews</h3><div id="studio-font-previews"></div><button id="studio-upload-font">Upload a font</button><input id="studio-font-file" type="file" accept=".woff,.woff2,.ttf,.otf" hidden></div>');
    document.querySelector('[data-panel="elements"]').insertAdjacentHTML('beforeend', '<div class="studio-extra-section"><button id="studio-add-menu">Add menu / price rows</button><p class="panel-note">Editable items, descriptions, and aligned prices.</p></div>');
    document.querySelector('[data-panel="resize"]').insertAdjacentHTML('beforeend', '<div class="studio-extra-section"><h3>Adapt this design</h3><label class="field">Layout<select id="studio-adapt-mode"><option value="fit">Fit artwork · keep proportions</option><option value="reflow">Reflow · fill target format</option></select></label><button id="studio-adapt-copy">Create adapted copy</button><p class="panel-note">Uses the width and height above. The original page is preserved. Check text after reflowing.</p></div>');
    document.querySelector('[data-panel="brand"]').insertAdjacentHTML('beforeend', '<div class="studio-extra-section"><h3>Brand assets</h3><img id="studio-brand-logo-preview" alt="Brand logo" hidden><button id="studio-upload-logo">Upload brand logo</button><button id="studio-place-logo">Place logo on canvas</button><input id="studio-logo-file" type="file" accept="image/*" hidden><label class="field">Contact details<input id="studio-brand-contact" placeholder="Phone, address, or email"></label><label class="field">Website<input id="studio-brand-website" placeholder="yourbrand.com"></label><button id="studio-place-contact">Place contact details</button><h3>Across your projects</h3><select id="studio-brand-kits" aria-label="Saved brand kits"><option value="">Choose a saved kit</option></select><button id="studio-save-kit">Save current brand kit</button><p id="studio-kit-status" class="property-status"></p></div>');
    document.querySelector('.studio-rail').insertAdjacentHTML('beforeend', '<button data-tab="history" aria-pressed="false" title="History"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 12a9 9 0 1 0 3-7M3 3v6h6M12 7v5l3 2"/></svg><span>History</span></button>');
    document.querySelector('.studio-sidebar').insertAdjacentHTML('beforeend', '<section data-panel="history" hidden><div class="panel-heading"><h2>History &amp; recovery</h2></div><div class="studio-extra-section"><label class="field">Version name<input id="studio-version-name" placeholder="Ready for review"></label><button id="studio-save-version">Save named version</button><button id="studio-refresh-versions">Refresh versions</button><div id="studio-versions-list"></div><h3>Local recovery</h3><button id="studio-recover-draft">Review local draft</button><button id="studio-download-backup">Download design backup</button><p class="panel-note">Unsaved edits stay in this browser. Named versions are saved to your account when supported by your plan.</p></div></section>');
    document.querySelector('[data-tab="history"]').onclick = () => app.panel('history');
    $('workspace-status').insertAdjacentHTML('beforeend', '<div class="studio-production-tools"><button id="studio-snap-toggle" title="Snap to smart guides" aria-pressed="true">Snap</button><button id="studio-checks">Checks</button></div>');
    $('download-menu').insertAdjacentHTML('beforeend', '<details class="studio-export-options"><summary>Pages &amp; output</summary><label class="field">Pages<select id="studio-export-scope"><option value="current">Current page</option><option value="all">All pages</option><option value="selected">Selected pages</option></select></label><div id="studio-export-page-list" hidden></div><label class="field">Image size<select id="studio-export-scale"><option value="1">1× · original size</option><option value="2">2× · high resolution</option><option value="3">3× · high resolution</option></select></label><label><input id="studio-export-transparent" type="checkbox"> Transparent PNG background</label><div id="studio-export-outside-controls" hidden><p class="panel-note">Keeps floating objects, overlaps and shadows in PNG, JPG and PDF downloads. Your saved page size stays unchanged.</p><label class="field">Outside-page background<select id="studio-export-outside-background"><option value="transparent">Transparent · PNG / PDF</option><option value="page">Match page background</option><option value="custom">Choose a color</option></select></label><label class="field" id="studio-export-outside-color-field" hidden>Outside color<input id="studio-export-outside-color" type="color" value="#ffffff"></label><label class="field">Extra space · px<input id="studio-export-outside-padding" type="number" min="0" max="200" value="16"></label><p class="panel-note">Outside background affects only added space. The transparent PNG checkbox also removes the page color. JPG uses white for transparent areas; PDF shows white paper. HTML keeps the original bounds.</p></div><label><input id="studio-export-bleed" type="checkbox"> PDF bleed and crop marks</label><label class="field">Bleed · mm<input id="studio-export-bleed-size" type="number" min="1" max="10" value="3"></label></details>');
    $('download-menu').querySelector('strong').insertAdjacentHTML('afterend','<div class="studio-export-full-art"><label><input id="studio-export-outside" type="checkbox"> Include artwork outside page</label><p id="studio-export-outside-note" class="panel-note" role="status" hidden>Artwork extends outside the page. Full artwork export is enabled to keep it.</p></div>');
    $('studio-export-outside').onchange=()=>setOutsideExport($('studio-export-outside').checked,true);
    $('studio-export-bleed').onchange=()=>{if($('studio-export-bleed').checked){$('studio-export-outside').checked=false;$('studio-export-outside-controls').hidden=true;exportOutsideTouched=true;rememberOutside(false);updateOutsideNote();}};
    $('studio-export-page-list').onchange=updateOutsideNote;
    $('studio-export-outside-background').onchange=()=>{$('studio-export-outside-color-field').hidden=$('studio-export-outside-background').value!=='custom';};
    $('studio-export-scope').onchange = event => { $('studio-export-page-list').hidden = event.target.value !== 'selected';updateOutsideNote(); };
    $('studio-checks').onclick = showChecks;
    $('studio-snap-toggle').onclick = () => { if (!doc()) return; doc().editorSettings = Object.assign({}, doc().editorSettings, { snap: doc().editorSettings && doc().editorSettings.snap === false }); app.commit(); };
    $('studio-upload-font').onclick = () => { if (doc()) $('studio-font-file').click(); else app.status('Open a design before uploading a font.'); };
    $('studio-font-file').onchange = event => { customFont(event.target.files[0]).catch(notify); event.target.value = ''; };
    $('studio-save-text-style').onclick = async () => {
      if (!block() || !F.textTypes.has(block().type)) { app.status('Select text to save a style.'); return; }
      const name = await MoreDialog.prompt('Text style name', 'My text style'); if (!name || !name.trim()) return;
      if (!doc().savedTextStyles) doc().savedTextStyles = [];
      doc().savedTextStyles.push(Object.assign({ id: crypto.randomUUID(), name: name.trim().slice(0, 60) }, Object.fromEntries(styleKeys.map(key => [key, block()[key]])))); app.commit();
    };
    $('studio-add-menu').onclick = () => add('table', { menuTable: true, tableHeader: false, tableData: [['Your item', 'A short description', '120'], ['Another item', 'Something worth trying', '180'], ['One more', 'Add your details', '90']], width: Math.min(600, app.page() ? app.page().width - 120 : 600), height: 204, menuRowHeight: 68, fontSize: 22, fontFamily: 'Arial, sans-serif', color: '#20211e' });
    $('studio-adapt-copy').onclick = () => {
      if (!doc()) return;
      try { const adapted = F.adaptPage(app.page(), Number($('resize-width').value), Number($('resize-height').value), $('studio-adapt-mode').value), copied = StudioData.clonePage(adapted); copied.name = app.page().name + ' · ' + copied.width + '×' + copied.height; doc().pages.push(copied); app.select([], copied.id); app.commit(); app.fit(); } catch (error) { notify(error); }
    };
    document.querySelector('[data-panel="resize"]').insertAdjacentHTML('beforeend','<div class="studio-extra-section"><h3>Campaign formats</h3><p class="panel-note">Create matching versions from the current page. Campaign templates use layouts designed for each format; other designs are fitted proportionally.</p>'+Object.entries(StudioCampaign.formats).map(([id,f])=>'<label class="studio-campaign-choice"><input type="checkbox" data-campaign-format="'+id+'"'+(['square','story','flyer'].includes(id)?' checked':'')+'> '+f.label+'</label>').join('')+'<button id="studio-create-campaign">Create matching formats</button></div>');
    $('studio-create-campaign').onclick=()=>{
      if(!doc())return;
      try{const formats=[...document.querySelectorAll('[data-campaign-format]:checked')].map(node=>node.dataset.campaignFormat);if(!formats.length)throw new Error('Choose at least one campaign format.');const source=app.page(),group=source.campaignGroup||crypto.randomUUID();const copies=formats.map(format=>{const page=StudioData.clonePage(StudioCampaign.variant(source,format));page.campaignGroup=group;page.name=source.name+' · '+StudioCampaign.formats[format].label;return page;});source.campaignGroup=group;doc().pages.push(...copies);app.commit();app.status('Matching formats created. Review design checks before export.');}catch(error){notify(error);}
    };
    $('studio-upload-logo').onclick = () => { if (doc()) $('studio-logo-file').click(); };
    $('studio-logo-file').onchange = async event => {
      const file = event.target.files[0], targetDoc = doc(); event.target.value = ''; if (!file || !targetDoc) return;
      try { const asset = await uploadAsset(file); if (doc() !== targetDoc) throw new Error('The design changed during upload. Upload the logo again.'); doc().brand = Object.assign({}, doc().brand, { logo: asset.url }); app.commit(); } catch (error) { notify(error); }
    };
    $('studio-place-logo').onclick = async () => {
      const src = doc() && doc().brand && doc().brand.logo; if (!src) { app.status('Upload or load a brand logo first.'); return; }
      try { const image = await moreImageOps.loadImage(src); add('image', { src, width: 200, height: 200 * image.naturalHeight / image.naturalWidth, sourceWidth: image.naturalWidth, sourceHeight: image.naturalHeight, objectFit: 'contain', layerName: 'Brand logo' }); } catch (error) { notify(error); }
    };
    ['contact','website'].forEach(key => $('studio-brand-' + key).onchange = event => { if (!doc()) return; doc().brand = Object.assign({}, doc().brand, { [key]: event.target.value }); app.commit(); });
    $('studio-place-contact').onclick = () => { const brand = doc() && doc().brand || {}; add('body', { text: [brand.contact, brand.website].filter(Boolean).join('\n') || 'Your contact details', fontFamily: brand.font || 'Arial, sans-serif', fontSize: 22, color: brand.color || '#20211e', width: 500, height: 100 }); };
    $('studio-save-kit').onclick = () => saveKit().catch(notify);
    $('studio-brand-kits').onchange = event => {
      const kit = kits.find(item => item.id === event.target.value); if (!kit || !doc()) return;
      doc().brand = F.clone(kit.payload.brand || {});
      doc().customFonts = (doc().customFonts || []).concat((kit.payload.fonts || []).filter(font => !(doc().customFonts || []).some(old => old.id === font.id)));
      app.commit(); app.status('Brand kit loaded into this project.');
    };
    $('studio-save-version').onclick = async () => {
      try { if (!await app.save()) throw new Error('Save current work before creating a version.'); await app.request('/files/' + app.fileId() + '/versions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ label: $('studio-version-name').value.trim() || 'Saved version' }) }); versions(); app.status('Named version saved.'); } catch (error) { notify(error); }
    };
    $('studio-refresh-versions').onclick = versions;
    $('studio-recover-draft').onclick = () => app.recoverDraft();
    $('studio-download-backup').onclick = () => {
      if (!doc()) return; const blob = new Blob([JSON.stringify(doc(), null, 2)], { type: 'application/json' }), url = URL.createObjectURL(blob), link = document.createElement('a'); link.href = url; link.download = 'studio-design-backup.json'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 4000);
    };
    return { render, rememberSections, conflict, exportSettings,reviewExportBounds,textChanged:scheduleChecks, checks: allChecks };
  }
  global.StudioWorkbench = { mount };
})(typeof window !== 'undefined' ? window : globalThis);
