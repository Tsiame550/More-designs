/* Studio — a general canvas for print and social designs. */
(/** Initialize the studio module in its private scope. */ function () {
  'use strict';
  const $ = /** Find the DOM element matching the supplied selector. Returns the result of document.getElementById. */ id => document.getElementById(id);
  const esc = StudioEditor.esc;
  const icons = {"home": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z\"/></svg>", "grid": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3\" y=\"3\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"14\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\"/></svg>", "text": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M4 5h16M12 5v15M8 20h8M4 5v3M20 5v3\"/></svg>", "shapes": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"m7 3 4 7H3z\"/><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\"/><circle cx=\"17\" cy=\"16\" r=\"5\"/></svg>", "image": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"3\"/><circle cx=\"8\" cy=\"8\" r=\"1.5\"/><path d=\"m3 17 5-5 4 4 4-5 5 6\"/></svg>", "brand": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 0-4h-1a2 2 0 0 1 0-4h4a5 5 0 0 0 0-10z\"/><circle cx=\"7\" cy=\"10\" r=\".5\"/><circle cx=\"11\" cy=\"7\" r=\".5\"/><circle cx=\"16\" cy=\"7\" r=\".5\"/></svg>", "resize": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M4 4l6 6M20 4l-6 6M20 20l-6-6M4 20l6-6\"/></svg>", "layers": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"m12 3 10 6-10 6L2 9zM2 13l10 6 10-6M2 17l10 6 10-6\"/></svg>", "download": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5\"/></svg>", "undo": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M8 5 3 10l5 5M3 10h11a6 6 0 0 1 0 12\"/></svg>", "redo": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"m16 5 5 5-5 5m5-5H10a6 6 0 0 0 0 12\"/></svg>", "plus": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 4v16M4 12h16\"/></svg>", "profile": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4 21a8 8 0 0 1 16 0\"/></svg>", "copy": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"8\" y=\"8\" width=\"13\" height=\"13\" rx=\"2\"/><path d=\"M16 4H5a1 1 0 0 0-1 1v11\"/></svg>", "trash": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7\"/></svg>", "lock": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"5\" y=\"10\" width=\"14\" height=\"11\" rx=\"2\"/><path d=\"M8 10V6a4 4 0 0 1 8 0v4\"/></svg>", "up": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"m6 15 6-6 6 6\"/></svg>", "down": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"m6 9 6 6 6-6\"/></svg>"};
  const api = typeof moreApiBase === 'function' ? moreApiBase() : location.origin;
  const token = localStorage.getItem('more_api_token') || '';
  let doc = null, shell = null, fileId = '', pageId = '', selected = [], revision = 1, zoom = 1;
  let history = [], historyIndex = -1, timer = null, saving = false, dirty = false, conflicted = false;
  let chosenFormat = 'square', chosenTemplate = 'blank', binding = null, publishedTemplates = [], templateListLoaded = false, openingDesign = false;
  let activeTab = 'templates', templateCategory = 'All', exporting = false, workbench = null, activeSave = null, draftStorageFailed = false;
  let focusedCanvasPage = '', focusedCanvasBounds = null;
  let duplicateMoveTransaction = null;
  const currentPage = /** Compute current page. */ () => doc && doc.pages.find(/** Match page.id to page id. */ page => page.id === pageId);
  const selectedBlock = /** Compute selected block. */ () => currentPage() && currentPage().blocks.find(/** Match block.id to selected. */ block => block.id === selected[0]);
  /** Compute status. */
  function status(message) { $('save-status').textContent = message; }
  /** Request path and options. Returns response. Performs a network request. */
  async function request(path, options) {
    const response = await fetch(api + path, Object.assign({}, options, { headers: Object.assign({ Authorization: 'Bearer ' + token }, options && options.headers) }));
    if (!response.ok) {
      const error = await response.json().catch(/** Handle a rejected request operation. */ () => ({}));
      throw Object.assign(new Error(error.error || 'Could not complete the request'), { status: response.status });
    }
    return response;
  }
  // Keep keystrokes local to one layer; snapshot and save only after a pause.
  let textEdit = null, textEditTimer = null, textPaintFrame = null, textSettleTimer = null;
  const textPaints = new Map();
  function measureAndFit(block, fit = block.textHeightMode === 'auto', page = currentPage()) {
    if (!StudioEditor.canFitText(block)) return null;
    const metrics = StudioEditor.measureTextFrame(block, doc, page);
    if (fit && metrics) block.height = metrics.height;
    return metrics;
  }
  /** Paint text changes. */
  function paintTextChanges() {
    if (textPaintFrame) { cancelAnimationFrame(textPaintFrame); textPaintFrame = null; }
    for (const item of textPaints.values()) {
      if (item.doc === doc && item.page === currentPage() && binding) {
        const metrics = measureAndFit(item.block);
        const node = binding.updateTextBlock(item.block);
        const parent = item.page.blocks.find(layer => layer.id === item.block.parentId);
        if (parent?.autoLayout === 'vertical') {
          StudioLayers.syncGroupBounds(item.page);
          binding.updateLayerPositions(item.page.blocks.filter(layer =>
            layer.id === parent.id || layer.parentId === parent.id));
        }
        if (metrics) StudioEditor.showTextClipped(node, metrics.horizontal || metrics.height > item.block.height);
      }
    }
    textPaints.clear();
  }
  /** Compute settle text changes. */
  function settleTextChanges() {
    clearTimeout(textSettleTimer);
    textSettleTimer = setTimeout(/** Defer renderPageList and renderLayers until this scheduled callback. */ () => {
      if (textEdit) return;
      renderPageList(); renderLayers();
      if (workbench) workbench.textChanged();
    }, 100);
  }
  /** Flush text edit. */
  function flushTextEdit() {
    clearTimeout(textEditTimer); textEditTimer = null; paintTextChanges();
    if (!textEdit) return;
    const edit = textEdit; textEdit = null;
    if (edit.doc !== doc || !edit.page.blocks.includes(edit.block)) return;
    if (edit.block.textHeightMode === 'auto' && edit.block.parentId) StudioLayers.syncGroupBounds(edit.page);
    pushHistory(); scheduleSave(); settleTextChanges();
  }
  /** Compute preview text. */
  function previewText(block, value, runs) {
    const page = currentPage();
    if (!page || !page.blocks.includes(block) || StudioLayers.layerState(page, block).locked) return;
    const previous = block.text;
    if (runs === undefined && previous === value) return;
    if (runs !== undefined && previous === value && JSON.stringify(StudioTypography.inlineRuns(block)) === JSON.stringify(runs)) return;
    if (textEdit && textEdit.block !== block) flushTextEdit();
    if (!textEdit) textEdit = { doc, page, block };
    if (runs === undefined) runs = StudioTypography.retainInlineRuns(block, value);
    block.text = value;
    if (runs.length) block.inlineText = { source: value, runs };
    else delete block.inlineText;
    dirty = true; clearTimeout(timer); clearTimeout(textSettleTimer);
    status(navigator.onLine === false ? 'Offline · draft kept in this browser' : 'Editing text…');
    textPaints.set(block.id, { doc, page, block });
    if (!textPaintFrame) textPaintFrame = requestAnimationFrame(paintTextChanges);
    const field = $('prop-text');
    if (field && field.dataset.blockId === block.id && field !== document.activeElement) field.value = value;
    clearTimeout(textEditTimer); textEditTimer = setTimeout(flushTextEdit, 600);
  }
  /** Flush active text. */
  function flushActiveText() {
    if (binding?.finishEditing) binding.finishEditing(true);
    const field = $('prop-text'), block = selectedBlock();
    if (field === document.activeElement && block && field?.dataset.blockId === block.id) previewText(block, field.value);
    flushTextEdit();
  }
  /** Compute remember draft. Updates browser storage. */
  function rememberDraft() {
    if (!fileId || !doc || !dirty || duplicateMoveTransaction) return;
    try { localStorage.setItem('studio-draft:' + fileId, JSON.stringify({ doc, revision, name: $('doc-title').value })); draftStorageFailed = false; } catch (_) { draftStorageFailed = true; status('Recovery storage full. Download a backup from History.'); }
  }
  /** Push history. */
  function pushHistory() {
    if(duplicateMoveTransaction)return;
    const value = JSON.stringify(doc);
    if (history[historyIndex] === value) return;
    history = history.slice(0, historyIndex + 1); history.push(value);
    if (history.length > 60) history.shift();
    historyIndex = history.length - 1;
    $('btn-undo').disabled = historyIndex <= 0; $('btn-redo').disabled = true;
  }
  /** Schedule save. */
  function scheduleSave() { dirty = true; rememberDraft(); clearTimeout(timer); if (!conflicted) { if (!draftStorageFailed) status(navigator.onLine === false ? 'Offline · draft kept in this browser' : 'Saving…'); if (navigator.onLine !== false) timer = setTimeout(save, 900); } }
  /** Save the supplied value. Returns active save. */
  function save() {
    if(duplicateMoveTransaction)return Promise.resolve(false);
    flushActiveText();
    if (activeSave) return activeSave.then(/** Save the supplied value or reuse result. */ result => result && dirty && !conflicted ? save() : result);
    activeSave = performSave().finally(/** Finish the save operation; reset activeSave. */ () => { activeSave = null; });
    return activeSave;
  }
  /** Compute perform save. Updates browser storage. */
  async function performSave() {
    if (!fileId || !doc || conflicted || duplicateMoveTransaction) return false;
    if (saving) return false;
    saving = true;
    const serialized = JSON.stringify(doc), name = $('doc-title').value.trim() || 'Untitled design';
    if (!$('doc-title').value.trim()) $('doc-title').value = name;
    const payload = shell ? Object.assign({}, shell, { canvas: JSON.parse(serialized) }) : JSON.parse(serialized);
    try {
      const response = await request('/files/' + encodeURIComponent(fileId), { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Canvas-Revision': String(revision) }, body: JSON.stringify({ data: payload, name, revision }) });
      const result = await response.json(); revision = result.revision || (result.file && result.file.revision) || revision + 1;
      if (JSON.stringify(doc) === serialized && $('doc-title').value.trim() === name) {
        dirty = false; try { localStorage.removeItem('studio-draft:' + fileId); } catch (_) {} status('Saved');
      } else scheduleSave();
      return true;
    } catch (error) {
      if (error.status === 409) { conflicted = true; rememberDraft(); status('Newer version exists. Your draft is kept locally.'); if (workbench) workbench.conflict(); }
      else status('Could not save. Your draft is kept locally.');
      return false;
    } finally { saving = false; }
  }
  /** Commit the supplied value. */
  function commit(changedIds = selected) {
    if (!doc) return;
    flushActiveText();
    let blockedLink=false;if(window.StudioCompositing)doc.pages.forEach(/** Update blockedLink from doc.pages. */ page=>{if(StudioCompositing.sync(page,page===currentPage()?(Array.isArray(changedIds)?changedIds:selected):[]))blockedLink=true;});
    doc.pages.forEach(StudioLayers.syncGroupBounds);
    pushHistory(); render(); scheduleSave();if(blockedLink)status('Unlock all linked copies to move them. Photos stayed aligned.');
  }
  /** Compute undo. */
  function undo(direction) {
    flushActiveText();
    const next = historyIndex + direction;
    if (next < 0 || next >= history.length) return;
    historyIndex = next; doc = JSON.parse(history[next]);
    if (!currentPage()) pageId = doc.pages[0].id;
    selected = selected.filter(/** Compute some. */ id => currentPage().blocks.some(/** Match b.id to id. */ b => b.id === id));
    render(); scheduleSave();
    $('btn-undo').disabled = next <= 0; $('btn-redo').disabled = next >= history.length - 1;
  }
  /** Choose id and additive. */
  function choose(id, additive) {
    if (Array.isArray(id)) selected = id;
    else if (!id) selected = [];
    else if (additive) selected = selected.includes(id) ? selected.filter(/** Exclude matching value and id. */ value => value !== id) : selected.concat(id);
    else selected = [id];
  }
  /** Set zoom. */
  function setZoom(value) { zoom = Math.max(.1, Math.min(4, value)); renderCanvas(); }
  /** Visible selection rectangles already account for rotation, crop framing and fitted photo bounds. */
  function visibleSelectionRects() {
    const page=currentPage();if(!page)return [];
    const nodes=new Map([...$('page-stage').querySelectorAll('.block[data-id]')].map(node=>[node.dataset.id,node]));
    return StudioLayers.descendants(page,selected).filter(block=>!StudioLayers.layerState(page,block).hidden).map(block=>{
      const node=nodes.get(block.id);return node && (node.querySelector('.image-selection-bounds') || node).getBoundingClientRect();
    }).filter(rect=>rect && rect.width>0 && rect.height>0);
  }
  /** Frame a selection using view offsets only; off-page artwork never has to be moved into the page. */
  function zoomToSelection() {
    const page=currentPage(),rects=visibleSelectionRects();if(!page || !rects.length)return;
    const before=$('page-stage').getBoundingClientRect(),viewport=$('canvas-scroll');
    const left=(Math.min(...rects.map(r=>r.left))-before.left)/zoom;
    const top=(Math.min(...rects.map(r=>r.top))-before.top)/zoom;
    const right=(Math.max(...rects.map(r=>r.right))-before.left)/zoom;
    const bottom=(Math.max(...rects.map(r=>r.bottom))-before.top)/zoom;
    zoom=Math.max(.1,Math.min(4,(viewport.clientWidth-96)/Math.max(1,right-left),(viewport.clientHeight-96)/Math.max(1,bottom-top)));
    // Extra scroll space permits centering near the page edges and at negative coordinates.
    focusedCanvasPage=fileId+':'+page.id;
    focusedCanvasBounds={left,top,right,bottom};
    renderCanvas();
    const stage=$('page-stage').getBoundingClientRect(),view=viewport.getBoundingClientRect();
    viewport.scrollLeft+=stage.left+(left+right)/2*zoom-view.left-viewport.clientLeft-viewport.clientWidth/2;
    viewport.scrollTop+=stage.top+(top+bottom)/2*zoom-view.top-viewport.clientTop-viewport.clientHeight/2;
  }
  /** Compute fit. */
  function fit() {
    const page = currentPage(); if (!page) return;
    focusedCanvasPage='';focusedCanvasBounds=null;$('stage-wrap').style.margin='';
    zoom = Math.max(.1, Math.min(1, ($('canvas-scroll').clientWidth - 92) / page.width, ($('canvas-scroll').clientHeight - 92) / page.height)); renderCanvas();
  }
  function updateStoryWarnings(changed) {
    const page = currentPage();
    const zone = page?.safeZone === 'story' ? StudioFeatures.storySafeZone(page) : null;
    if (!zone) return;
    const stage = $('page-stage');
    const nodes = new Map([...stage.querySelectorAll('.block[data-id]')].map(node => [node.dataset.id, node]));
    for (const block of changed || page.blocks) {
      const node = nodes.get(block.id);
      if (!node) continue;
      const overlap = !StudioLayers.layerState(page, block).hidden && StudioFeatures.storySafeZoneOverlap(page, block, zone);
      node.toggleAttribute('data-story-unsafe', overlap);
    }
    const count = stage.querySelectorAll('[data-story-unsafe]').length;
    const warning = stage.querySelector('.studio-story-warning');
    const message = count === 1 ? '1 layer overlaps a Story interface area' : count ? count + ' layers overlap Story interface areas' : 'Story safe zone';
    if (warning && warning.textContent !== message) warning.textContent = message;
  }

  function renderStoryGuide(page) {
    const zone = page.safeZone === 'story' ? StudioFeatures.storySafeZone(page) : null;
    if (!zone) return;
    const guide = document.createElement('div');
    guide.className = 'studio-story-guide';
    guide.style.setProperty('--story-top', zone.top + 'px');
    guide.style.setProperty('--story-bottom', (page.height - zone.bottom) + 'px');
    guide.style.setProperty('--story-label-scale', String(1 / zoom));
    guide.innerHTML = '<div class="studio-story-top"></div><div class="studio-story-bottom"></div>' +
      '<span class="studio-story-warning" role="status"></span>';
    $('page-stage').appendChild(guide);
    updateStoryWarnings();
  }

  /** Render canvas. */
  function renderCanvas() {
    workbench?.cancelCanvasCrop();
    const page = currentPage();
    $('studio-blank-actions').hidden = !isBlankPage(page);
    $('empty-canvas').hidden = !!page; $('stage-wrap').hidden = !page;
    if (!page) return;
    if(focusedCanvasPage && focusedCanvasPage!==fileId+':'+page.id){focusedCanvasPage='';focusedCanvasBounds=null;$('stage-wrap').style.margin='';}
    $('page-stage').style.width = page.width + 'px'; $('page-stage').style.height = page.height + 'px';
    $('page-stage').style.transform = 'scale(' + zoom + ')';
    $('stage-wrap').style.width = page.width * zoom + 'px'; $('stage-wrap').style.height = page.height * zoom + 'px';
    if(focusedCanvasBounds){
      const viewport=$('canvas-scroll'),{left,top,right,bottom}=focusedCanvasBounds;
      $('stage-wrap').style.margin=[viewport.clientHeight/2+Math.max(0,-top*zoom),viewport.clientWidth/2+Math.max(0,(right-page.width)*zoom),viewport.clientHeight/2+Math.max(0,(bottom-page.height)*zoom),viewport.clientWidth/2+Math.max(0,-left*zoom)].map(value=>value+'px').join(' ');
    }

    $('page-stage').innerHTML = StudioEditor.renderPageInner(page, { doc, selectedIds: selected, selectedId: selected[0] });
    if (binding) binding.bindBlocks();
    renderStoryGuide(page);
    if ($('studio-print-guides').checked && StudioFeatures.a5Trim(page)) {
      const guide = document.createElement('div');
      guide.className = 'studio-print-guides';
      guide.setAttribute('aria-hidden', 'true');
      guide.style.setProperty('--safe', 5 * StudioFeatures.pxPerMm + 'px');
      guide.style.setProperty('--bleed', Number($('studio-export-bleed-size').value || 0) * StudioFeatures.pxPerMm + 'px');
      $('page-stage').appendChild(guide);
    }
    $('zoom-label').textContent = Math.round(zoom * 100) + '%';
    $('canvas-label').textContent = page.name + ' · ' + Math.round(page.width) + ' × ' + Math.round(page.height);
    const formatName = Object.values(StudioCatalog.FORMATS).find(/** Match format.width to page.width and match format.height to page.height. */ format => format.width === page.width && format.height === page.height);
    $('format-badge').textContent = (formatName ? formatName.label : 'Custom') + ' · ' + Math.round(page.width) + ' × ' + Math.round(page.height);
  }
  /** Bind canvas. */
  function bindCanvas() {
    if (binding) binding.destroy();
    binding = StudioEditor.attachStage({
      multiTransform: true, spacingGuides: true, inlineFormatting: true, historyOnDragEnd: true, stageEl: $('page-stage'), getPage: currentPage, getPages: /** Read pages. Returns an array. */ () => [currentPage()], getDoc: /** Read doc. Returns doc. */ () => doc,
      getSelectedIds: /** Read selected ids. Returns selected. */ () => selected, getSelectedId: /** Read selected id. Returns from selected. */ () => selected[0], getZoom: /** Read zoom. Returns zoom. */ () => zoom, getSnapEnabled: /** Read snap enabled. */ () => !doc.editorSettings || doc.editorSettings.snap !== false, getGridSize: /** Read grid size. */ () => 1,
      isPageEditLocked: /** Check whether page edit locked. */ () => false, getTool: /** Read tool. */ () => 'select',
      onSelect: /** Handle select. */ (id, opts) => { $('page-stage').focus({ preventScroll: true }); choose(id, opts && opts.additive); binding.syncSelection(); renderProps(); renderLayers(); if (workbench) workbench.render(); },
      onDuplicateDragStart: beginDuplicateMove,
      onDuplicateDragCancel: transaction => finishDuplicateMove(transaction,true),
      onDuplicateDragFinish: transaction => finishDuplicateMove(transaction,false),
      onStackGap: setStackGap,
      onHistoryPush: pushHistory,
      onGeometryPreview: updateStoryWarnings,
      onDragEnd: gesture => {
        const ids = gesture.mode === 'selection-transform' ? gesture.originals.map(item => item.block.id) : selected;
        if (gesture.mode === 'resize' || gesture.mode === 'selection-transform') {
          for (const block of StudioLayers.descendants(currentPage(), ids)) {
            if (block.textHeightMode === 'auto' && !StudioLayers.layerState(currentPage(), block).locked) measureAndFit(block);
          }
        }
        commit(ids);
      },
      onSave:save,
      onPhotoCrop: (block, node) => {
        if (selected.length !== 1 || selected[0] !== block.id) {
          choose(block.id);
          binding.syncSelection();
          renderProps();
          renderLayers();
        }
        workbench?.cropOnCanvas(block, node);
      },
      onTextCommit:/** Handle text commit. */ (block,text,runs)=>{previewText(block,text,runs);flushTextEdit();},
      onBlockChange: /** Handle block change. */ (block, full) => { if (full) { pushHistory(); render(); } scheduleSave(); },
    });
  }
  /** Render layers. */
  function renderLayers() {
    const page = currentPage();
    if (!page) { $('layer-list').innerHTML = ''; return; }
    const active = document.activeElement, oldRow = active && active.closest && active.closest('.layer-item');
    const focusId = oldRow && oldRow.dataset.id, action = active && active.dataset.layer;
    $('layer-list').innerHTML = StudioLayers.renderLayerListHtml(page, { selectedIds: selected, search: $('sb-search').value, blockLabelFn: StudioData.blockLabel });
    StudioLayers.bindLayerList($('layer-list'), page, {
      getSelectedIds: () => selected.slice(),
      onSelect: /** Handle select. */ (id, additive) => { choose(id, additive); render(); }, onCommit: commit,
      prompt: /** Prompt for label and value. Returns the result of MoreDialog.prompt. */ (label, value) => MoreDialog.prompt(label, value),
      nestSelectionUnder: /** Compute nest selection under. */ id => { selected.forEach(/** Apply StudioLayers.nestUnder to this entry. */ child => StudioLayers.nestUnder(child, id, page)); commit(); },
      openVersions: /** Open versions. Returns the result of StudioLayers.openVersionModal. */ block => StudioLayers.openVersionModal(block, /** Complete StudioLayers.openVersionModal; run StudioLayers.restoreLayerVersion and commit. */ id => { StudioLayers.restoreLayerVersion(block, id); commit(); }),
    });
    if (focusId) {
      const row = [...$('layer-list').querySelectorAll('.layer-item')].find(/** Match node.dataset.id to focus id. */ node => node.dataset.id === focusId);
      if (row) { const control = [...row.querySelectorAll('[data-layer]')].find(/** Match node.dataset.layer to action. */ node => node.dataset.layer === action); (control && !control.disabled ? control : row).focus({ preventScroll: true }); }
    }
  }
  /** Compute field. */
  function field(label, key, value, type) { return '<label class="field">' + esc(label) + '<input data-prop="' + key + '" type="' + (type || 'number') + '" value="' + esc(value) + '"></label>'; }
  /** Compute range field. */
  function rangeField(label, key, value, min, max, step) {
    return '<label class="field"><span class="field-label">' + esc(label) + '<output>' + esc(value) + '</output></span><input data-prop="' + key + '" type="range" min="' + min + '" max="' + max + '" step="' + (step || 1) + '" value="' + value + '"></label>';
  }
  /** Compute text block. */
  function textBlock(block) { return block && !['image', 'shape', 'divider', 'group', 'table', 'chart'].includes(block.type); }
  /** Render selection tools. */
  function renderSelectionTools(block, locked) {
    const toolbar = $('selection-toolbar');
    toolbar.hidden = !block;
    if (!block) { toolbar.innerHTML = ''; return; }
    const type = textBlock(block) ? 'text' : block.type;
    let content = '';
    if (type === 'text') {
      content = '<select id="tool-font" aria-label="Font family"><option value="Arial, sans-serif">Arial</option><option value="Georgia, serif">Georgia</option><option value="Courier New, monospace">Courier New</option></select><input id="tool-font-size" type="number" min="4" max="600" aria-label="Font size" value="' + (block.fontSize || 28) + '"><span class="tool-divider"></span><button data-style="bold" aria-label="Bold" title="Bold" aria-pressed="' + (Number(block.fontWeight) >= 600) + '"><b>B</b></button><button data-style="italic" aria-label="Italic" title="Italic" aria-pressed="' + (block.fontStyle === 'italic') + '"><i>I</i></button><span class="tool-divider"></span>' +
        ['left', 'center', 'right'].map(/** Complete map. */ align => '<button data-text-align="' + align + '" aria-label="Align text ' + align + '" title="Align text ' + align + '" aria-pressed="' + ((block.align || 'left') === align) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 5h16M4 11h16M4 17h16M' + (align === 'left' ? '4' : align === 'center' ? '7' : '10') + ' 8h10M' + (align === 'left' ? '4' : align === 'center' ? '7' : '10') + ' 14h10"/></svg></button>').join('') +
        '<input id="tool-color" type="color" aria-label="Text color" title="Text color" value="' + (/^#[\da-f]{6}$/i.test(block.color) ? block.color : '#20211e') + '">';
    } else if (type === 'shape' || type === 'divider') {
      content = '<input id="tool-fill" type="color" aria-label="Shape fill" title="Shape fill" value="' + (/^#[\da-f]{6}$/i.test(block.fill) ? block.fill : '#7253c9') + '">';
    } else if (type === 'image') {
      content = '<button id="tool-photo">' + icons.image + ' Edit photo</button><select id="tool-image-fit" aria-label="Image fit"><option value="cover">Fill frame</option><option value="contain">Fit image</option><option value="fill">Stretch</option></select>';
    } else content = '<span class="selection-type">' + esc(type === 'group' ? 'Group' : 'Selection') + '</span>';
    toolbar.innerHTML = content + '<span class="tool-divider"></span><button id="tool-zoom-selection" aria-label="Zoom to selection" title="Zoom to selection (Shift 2)">Zoom to selection</button><button data-arrange="up" aria-label="Bring forward" title="Bring forward (Ctrl/Cmd ]; add Shift for front)">' + icons.up + '</button><button data-arrange="down" aria-label="Send backward" title="Send backward (Ctrl/Cmd [; add Shift for back)">' + icons.down + '</button><button id="tool-duplicate" aria-label="Duplicate selection" title="Duplicate (Ctrl/Cmd D or Alt drag)">' + icons.copy + '</button><button id="tool-lock" aria-label="' + (block.locked ? 'Unlock selection' : 'Lock selection') + '" title="' + (block.locked ? 'Unlock' : 'Lock') + '">' + icons.lock + '</button><button id="tool-delete" aria-label="Delete selection" title="Delete">' + icons.trash + '</button>';
    toolbar.querySelectorAll('button,input,select').forEach(/** Update node.disabled from toolbar.querySelectorAll. */ node => { if (node.id !== 'tool-lock') node.disabled = locked; });
    $('tool-zoom-selection').disabled=!visibleSelectionRects().length;
    $('tool-zoom-selection').onclick=zoomToSelection;
    const font = $('tool-font');
    if (font) {
      if (![...font.options].some(/** Match option.value to block.font family. */ option => option.value === block.fontFamily)) font.add(new Option(block.fontFamily || 'Arial', block.fontFamily || 'Arial, sans-serif'));
      font.value = block.fontFamily || 'Arial, sans-serif';
      font.onchange = /** Compute font.onchange. Returns the result of patch. */ () => patch({ fontFamily: font.value });
      $('tool-font-size').onchange = /** Compute $.onchange. */ event => { const size = Number(event.target.value); if (size >= 4 && size <= 600) patch({ fontSize: size }); };
      $('tool-color').onchange = /** Compute $.onchange. Returns the result of patch. */ event => patch({ color: event.target.value });
    }
    toolbar.querySelectorAll('[data-style]').forEach(/** Update button.onclick from toolbar.querySelectorAll. */ button => button.onclick = /** Compute button.onclick. Returns the result of patch. */ () => patch(button.dataset.style === 'bold' ? { fontWeight: Number(block.fontWeight) >= 600 ? 400 : 700 } : { fontStyle: block.fontStyle === 'italic' ? 'normal' : 'italic' }));
    toolbar.querySelectorAll('[data-text-align]').forEach(/** Update button.onclick from toolbar.querySelectorAll. */ button => button.onclick = /** Compute button.onclick. Returns the result of patch. */ () => patch({ align: button.dataset.textAlign }));
    if ($('tool-fill')) $('tool-fill').onchange = /** Compute $.onchange. Returns the result of patch. */ event => patch({ fill: event.target.value });
    if ($('tool-photo')) $('tool-photo').onclick = /** Compute $.onclick. Returns the result of editPhoto. */ () => editPhoto(block);
    if ($('tool-image-fit')) { $('tool-image-fit').value = block.objectFit || 'cover'; $('tool-image-fit').onchange = /** Compute $.onchange. Returns the result of patch. */ event => patch({ objectFit: event.target.value, crop: null }); }
    toolbar.querySelectorAll('[data-arrange]').forEach(/** Update button.onclick from toolbar.querySelectorAll. */ button => button.onclick = /** Compute button.onclick. Returns the result of arrange. */ () => arrange(button.dataset.arrange));
    $('tool-duplicate').onclick = duplicate; $('tool-delete').onclick = remove;
    $('tool-lock').disabled = locked && !block.locked;
    $('tool-lock').onclick = /** Compute $.onclick. */ () => { block.locked = !block.locked; commit(); };
  }
  let copiedStyle;
  const copiedStyleFields = {
    text: [
      'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'fontStretch', 'color',
      'align', 'lineHeight', 'letterSpacing', 'kerning', 'fontKerning', 'paragraphSpacing',
      'openTypeFeatures',
    ],
    shape: ['fill', 'gradientFill', 'stroke', 'strokeWidth', 'borderRadius'],
  };

  function styleKind(block) {
    if (StudioTypography.isTextBlock(block)) return 'text';
    return block.type === 'shape' ? 'shape' : null;
  }

  function styleValues(block, kind) {
    const effective = kind === 'text' ? StudioTypography.resolveTypo({ ...block }, doc) : block;
    return Object.fromEntries(copiedStyleFields[kind].map(field => [field, effective[field] ?? null]));
  }

  function bindStyleActions(block, kind) {
    const copy = $('studio-copy-style');
    const apply = $('studio-apply-style');
    const feedback = $('studio-style-feedback');
    const styleTargets = () => {
      const page = currentPage();
      return page.blocks.filter(target => selected.includes(target.id) &&
        styleKind(target) === kind && !StudioLayers.layerState(page, target).locked &&
        !linkedStyle(target, kind));
    };
    const canApply = () => copiedStyle?.fileId === fileId && copiedStyle.kind === kind && styleTargets().length > 0;
    apply.disabled = !canApply();
    copy.onclick = () => {
      copiedStyle = { fileId, kind, values: StudioFeatures.clone(styleValues(block, kind)) };
      feedback.textContent = 'Style copied. Select ' + kind + ' layers and choose Apply style.';
      apply.disabled = !canApply();
    };
    apply.onclick = () => {
      if (!canApply()) return;
      const values = copiedStyle.values;
      const encoded = JSON.stringify(values);
      const targets = styleTargets().filter(target => JSON.stringify(styleValues(target, kind)) !== encoded);
      if (!targets.length) {
        feedback.textContent = 'The selected layers already use this style.';
        return;
      }
      for (const target of targets) {
        Object.assign(target, StudioFeatures.clone(values));
        if (kind === 'text' && target.textHeightMode === 'auto') measureAndFit(target);
      }
      commit();
      $('studio-style-feedback').textContent = targets.length === 1 ? 'Style applied to 1 layer.' : 'Style applied to ' + targets.length + ' layers.';
      $('studio-apply-style').focus({ preventScroll: true });
    };
  }

  const linkedStyleSettings = {
    shape: { collection: 'shapeStyles', reference: 'shapeStyleId', label: 'shape style' },
    text: { collection: 'typographyStyles', reference: 'typographyStyleId', label: 'typography style' },
  };

  function linkedStyle(block, kind) {
    const settings = linkedStyleSettings[kind];
    return settings && doc[settings.collection]?.find(style => style.id === block[settings.reference]);
  }

  function bindLinkedStyles(block, kind, locked) {
    const { collection, reference, label } = linkedStyleSettings[kind];
    const section = $('props').querySelector('[data-linked-' + kind + '-styles]');
    const select = section.querySelector('select');
    const link = section.querySelector('[data-link-style]');
    const create = section.querySelector('[data-create-style]');
    const unlink = section.querySelector('[data-unlink-style]');
    const style = linkedStyle(block, kind);
    const page = currentPage();
    const targets = () => page.blocks.filter(item => selected.includes(item.id) &&
      styleKind(item) === kind && !StudioLayers.layerState(page, item).locked);
    function applyStyle(chosen) {
      const changes = targets().filter(item => item[reference] !== chosen.id);
      if (!changes.length) return;
      const values = Object.fromEntries(copiedStyleFields[kind].map(field => [field, chosen.values[field] ?? null]));
      for (const item of changes) {
        Object.assign(item, StudioFeatures.clone(values));
        item[reference] = chosen.id;
        if (kind === 'text' && item.textHeightMode === 'auto') measureAndFit(item);
      }
      commit();
    }

    for (const item of doc[collection] || []) select.add(new Option(item.name, item.id));
    select.value = style?.id || '';
    select.disabled = locked || !doc[collection]?.length;
    link.disabled = locked || !select.value;
    create.disabled = locked;
    unlink.hidden = !style;
    unlink.disabled = locked;
    section.querySelector('.property-status').textContent = style
      ? (kind === 'text' ? 'Typography edits update all text layers linked to ' : 'Fill, gradient, outline, and corner edits update all shapes linked to ') + style.name + '.'
      : 'Link layers across pages to keep their appearance in sync.';
    select.onchange = () => { link.disabled = !select.value; };
    link.onclick = () => {
      const chosen = doc[collection]?.find(item => item.id === select.value);
      if (chosen) applyStyle(chosen);
    };
    create.onclick = async () => {
      const targetDoc = doc;
      const name = (await MoreDialog.prompt('Name the ' + label, '', { confirmLabel: 'Create style', required: true }))?.trim().slice(0, 60);
      if (!name || doc !== targetDoc || currentPage() !== page || selectedBlock() !== block ||
          StudioLayers.layerState(page, block).locked) return;
      doc[collection] ||= [];
      if (doc[collection].some(item => item.name.toLowerCase() === name.toLowerCase())) {
        status('A ' + label + ' with that name already exists.');
        return;
      }
      const created = { id: crypto.randomUUID(), name, values: StudioFeatures.clone(styleValues(block, kind)) };
      doc[collection].push(created);
      applyStyle(created);
    };
    unlink.onclick = () => {
      const linked = targets().filter(item => linkedStyle(item, kind));
      if (!linked.length) return;
      for (const item of linked) delete item[reference];
      commit();
    };
  }

  function linkedStyleMarkup(kind) {
    const label = kind === 'text' ? 'Typography style' : 'Shape style';
    return '<details class="property-section" data-linked-' + kind + '-styles><summary>Linked ' + label.toLowerCase() + '</summary>' +
      '<label class="field">' + label + '<select><option value="">Choose a style</option></select></label>' +
      '<div class="studio-style-actions"><button type="button" data-create-style>Create style</button>' +
      '<button type="button" data-link-style>Link style</button><button type="button" data-unlink-style>Unlink style</button></div>' +
      '<p class="property-status"></p></details>';
  }

  function linkedStyleUses(kind, id) {
    const { reference } = linkedStyleSettings[kind];
    return doc.pages.flatMap(page => page.blocks
      .filter(item => item[reference] === id && styleKind(item) === kind)
      .map(item => ({ page, item })));
  }

  function updateLinkedStyle(kind, style, changes) {
    const uses = linkedStyleUses(kind, style.id);
    if (uses.some(({ page, item }) => StudioLayers.layerState(page, item).locked)) {
      status('Unlock the linked layers before updating this style.');
      return false;
    }
    Object.assign(style.values, StudioFeatures.clone(changes));
    for (const { page, item } of uses) {
      Object.assign(item, StudioFeatures.clone(changes));
      if (kind === 'text' && item.textHeightMode === 'auto') measureAndFit(item, true, page);
    }
    return true;
  }

  let stylePanelSelection = '';
  function renderStylesPanel() {
    if (activeTab !== 'styles') return;
    const panel = $('studio-styles-panel');
    const entries = Object.entries(linkedStyleSettings).flatMap(([kind, settings]) =>
      (doc?.[settings.collection] || []).map(style => ({ kind, style, key: kind + ':' + style.id })));
    panel.replaceChildren();
    if (!entries.length) {
      const note = document.createElement('p');
      note.className = 'property-status';
      note.textContent = 'Create a linked style from a text or shape layer to manage it here.';
      panel.appendChild(note);
      return;
    }

    const entry = entries.find(item => item.key === stylePanelSelection) || entries[0];
    const { kind, style } = entry;
    stylePanelSelection = entry.key;
    const uses = linkedStyleUses(kind, style.id);
    const locked = uses.some(({ page, item }) => StudioLayers.layerState(page, item).locked);
    panel.innerHTML = '<label class="field">Project style<select></select></label>' +
      '<div class="studio-style-preview" aria-label="Style preview"></div><form></form>' +
      '<h3>Used by ' + uses.length + (uses.length === 1 ? ' layer' : ' layers') + '</h3><ul></ul>';
    const menu = panel.querySelector('select');
    for (const type of ['shape', 'text']) {
      const group = document.createElement('optgroup');
      group.label = type === 'shape' ? 'Shape styles' : 'Typography styles';
      for (const item of entries.filter(item => item.kind === type)) group.appendChild(new Option(item.style.name, item.key));
      if (group.children.length) menu.appendChild(group);
    }
    menu.value = entry.key;
    menu.onchange = () => { stylePanelSelection = menu.value; renderStylesPanel(); panel.querySelector('select').focus(); };

    const form = panel.querySelector('form');
    const values = style.values;
    const gradient = values.gradientFill;
    const color = (key, label, value, fallback) => {
      const hex = typeof value === 'string' && /^#[0-9a-f]{3}$/i.test(value)
        ? '#' + [...value.slice(1)].map(character => character.repeat(2)).join('') : value;
      return field(label, key, /^#[0-9a-f]{6}$/i.test(hex) ? hex : fallback, 'color');
    };
    const number = (key, label, value, min, max, step = 1) =>
      '<label class="field">' + label + '<input name="' + key + '" type="number" value="' +
      esc(value) + '" min="' + min + '" max="' + max + '" step="' + step + '" required></label>';
    if (kind === 'shape') {
      form.innerHTML = color('fill', 'Fill', values.fill, '#e5e7eb') +
        '<label class="field"><span><input name="useGradient" type="checkbox"' + (gradient ? ' checked' : '') + '> Use gradient</span></label>' +
        '<div class="field-row">' + color('from', 'Gradient start', gradient?.from, '#7253c9') +
        color('to', 'Gradient end', gradient?.to, '#f4a261') + '</div>' +
        number('angle', 'Gradient angle', gradient?.angle ?? 135, 0, 360) +
        color('stroke', 'Outline color', values.stroke, '#20211e') +
        number('strokeWidth', 'Outline width', values.strokeWidth ?? 0, 0, 100, .1) +
        number('borderRadius', 'Corner radius', values.borderRadius ?? 0, 0, 8192, .1);
    } else {
      form.innerHTML = field('Font family', 'fontFamily', values.fontFamily || 'Arial, sans-serif', 'text') +
        number('fontSize', 'Font size', values.fontSize ?? 14, 4, 600, .1) +
        number('fontWeight', 'Font weight', values.fontWeight ?? 400, 100, 900, 1) +
        color('color', 'Text color', values.color, '#20211e') +
        number('letterSpacing', 'Letter spacing', values.letterSpacing ?? 0, -50, 100, .1) +
        number('lineHeight', 'Line height', values.lineHeight ?? 1.4, .5, 5, .01);
    }
    const preview = panel.querySelector('.studio-style-preview');
    const controls = [...form.querySelectorAll('input')];
    const input = key => controls.find(item => (item.dataset.prop || item.name) === key);
    const value = key => input(key).value;
    const initial = new Map(controls.map(item => [item, item.type === 'checkbox' ? item.checked : item.value]));
    const changed = key => {
      const item = input(key);
      return initial.get(item) !== (item.type === 'checkbox' ? item.checked : item.value);
    };
    function previewStyle() {
      if (kind === 'shape') {
        const fill = changed('fill') ? value('fill') : values.fill || value('fill');
        const stroke = changed('stroke') ? value('stroke') : values.stroke || 'transparent';
        preview.style.background = input('useGradient').checked
          ? 'linear-gradient(' + Number(value('angle')) + 'deg,' + value('from') + ',' + value('to') + ')' : fill;
        preview.style.border = Number(value('strokeWidth')) + 'px solid ' + stroke;
        preview.style.borderRadius = Number(value('borderRadius')) + 'px';
      } else {
        preview.textContent = 'Aa';
        Object.assign(preview.style, { fontFamily: value('fontFamily'), fontSize: Math.min(48, Number(value('fontSize'))) + 'px',
          fontWeight: value('fontWeight'), color: changed('color') ? value('color') : values.color || value('color'), letterSpacing: value('letterSpacing') + 'px', lineHeight: value('lineHeight') });
      }
    }
    form.insertAdjacentHTML('beforeend', '<button type="submit" class="primary">Save style</button><p class="property-status" role="status"></p>');
    const submit = form.querySelector('button');
    const note = form.querySelector('[role="status"]');
    submit.disabled = locked;
    if (locked) note.textContent = 'Unlock the linked layers to save changes.';
    form.oninput = previewStyle;
    previewStyle();
    form.onsubmit = event => {
      event.preventDefault();
      const changes = {};
      for (const key of kind === 'shape' ? ['fill', 'stroke', 'strokeWidth', 'borderRadius'] :
        ['fontFamily', 'fontSize', 'fontWeight', 'color', 'letterSpacing', 'lineHeight']) {
        if (changed(key)) changes[key] = input(key).type === 'number' ? Number(value(key)) : value(key);
      }
      if (kind === 'shape' && (changed('useGradient') || (input('useGradient').checked && ['from', 'to', 'angle'].some(changed)))) {
        changes.gradientFill = input('useGradient').checked ? { from: value('from'), to: value('to'), angle: Number(value('angle')) } : null;
      }
      if (changes.fontFamily !== undefined && !CSS.supports('font-family', changes.fontFamily)) {
        note.textContent = 'Enter a valid font family.';
        return;
      }
      if (!Object.keys(changes).length) { note.textContent = 'No style changes to save.'; return; }
      if (!updateLinkedStyle(kind, style, changes)) { note.textContent = 'Unlock the linked layers to save changes.'; return; }
      commit();
      panel.querySelector('button[type="submit"]')?.focus({ preventScroll: true });
    };

    const list = panel.querySelector('ul');
    for (const { page, item } of uses) {
      const row = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = page.name + ' · ' + StudioLayers.layerDisplayName(item, StudioData.blockLabel);
      button.onclick = () => {
        pageId = page.id;
        selected = [item.id];
        render();
        zoomToSelection();
        $('page-stage').focus({ preventScroll: true });
      };
      row.appendChild(button);
      list.appendChild(row);
    }
  }

  const expandedPropertySections = new Set();
  /** Render props. */
  function renderProps() {
    $('props').querySelectorAll('details:not([data-studio-extension])').forEach(/** Apply section.querySelector and expandedPropertySections.add to this entry. */ section => {
      const name = section.querySelector('summary').textContent;
      if (section.open) expandedPropertySections.add(name); else expandedPropertySections.delete(name);
    });
    if (workbench) workbench.rememberSections();
    const page = currentPage(), block = selectedBlock();
    const hasSelection = !!block;
    $('btn-toggle-properties').hidden = !hasSelection;
    if (!hasSelection) document.querySelector('.studio-body').classList.remove('properties-open');
    syncShellControls();
    document.querySelector('.studio-body').classList.toggle('has-selection', hasSelection);
    document.querySelector('.studio-properties').hidden = !hasSelection;
    const state = block ? StudioLayers.layerState(page, block) : null;
    renderSelectionTools(block, state && state.locked);
    if (!block) { $('props').innerHTML = ''; return; }
    const isText = textBlock(block), isShape = ['shape', 'divider'].includes(block.type);
    const copyKind = styleKind(block);
    $('properties-title').textContent = isText ? 'Text properties' : block.type === 'image' ? 'Photo properties' : isShape ? 'Shape properties' : 'Group properties';
    $('props').innerHTML =
      (block.autoLayout === 'vertical' ? '<label class="field">Stack gap (px)<input id="prop-stack-gap" type="number" min="0" max="10000" step="1" value="' + (Number.isFinite(block.layoutGap) ? block.layoutGap : 24) + '"></label>' : '') +
      (state.locked ? '<p class="property-status">Locked. Unlock this layer or its parent group to edit.</p>' : '') +
      (isText ? '<label class="field">Content<textarea id="prop-text">' + esc(block.text || '') + '</textarea></label>' + '<details class="property-section"><summary>Typography</summary>' + rangeField('Letter spacing', 'letterSpacing', block.letterSpacing || 0, -4, 30, .1) + rangeField('Line height', 'lineHeight', block.lineHeight || 1.2, .7, 2.5, .05) + '</details>' : '') +
      (copyKind ? '<div class="studio-style-actions"><button type="button" id="studio-copy-style">Copy style</button><button type="button" id="studio-apply-style">Apply style</button></div><p class="property-status" id="studio-style-feedback" role="status"></p>' : '') +
      (copyKind ? linkedStyleMarkup(copyKind) : '') +
      (StudioEditor.canFitText(block) ? '<div class="studio-text-fit-controls"><label class="field">Text box height<select id="prop-text-height-mode"><option value="fixed">Fixed height</option><option value="auto">Auto height</option></select></label><button type="button" id="prop-fit-text-height">Fit height</button></div>' : '') +
      (block.type === 'image' ? '<button id="prop-img-selection" class="primary photo-action">' + icons.image + ' Edit image on canvas</button><p class="property-status">Brush or select an area directly on your design.</p><button id="prop-img-photolab" class="photo-action">Open full PhotoLab editor</button>' : '') +
      (isShape ? '<div class="field-row">' + field('Outline width', 'strokeWidth', block.strokeWidth || 0) + field('Outline color', 'stroke', /^#[\da-f]{6}$/i.test(block.stroke) ? block.stroke : '#20211e', 'color') + '</div>' + (block.shapeKind === 'rect' || block.type === 'divider' ? field('Corner radius', 'borderRadius', block.borderRadius || 0) : '') : '') +
      '<details class="property-section"><summary>Appearance</summary>' + rangeField('Opacity', 'opacity', Math.round((block.opacity == null ? 1 : block.opacity) * 100), 0, 100) +
      (block.type !== 'group' ? rangeField('Rotation', 'rotation', Math.round((block.rotation || 0) * 10) / 10, -180, 180, .1) : '') +
      '</details><details class="property-section"><summary>Position &amp; size</summary><div class="field-row">' + field('X', 'x', Math.round(block.x)) + field('Y', 'y', Math.round(block.y)) + field('Width', 'width', Math.round(block.width)) + field('Height', 'height', Math.round(block.height)) + '</div></details>' +
      '<details class="property-section"><summary>Layer details</summary>' + field('Layer name', 'layerName', StudioLayers.layerDisplayName(block, StudioData.blockLabel), 'text') + '<div class="property-actions"><button id="prop-duplicate">Duplicate</button><button id="prop-delete">Delete</button><button id="prop-lock">' + (block.locked ? 'Unlock' : 'Lock') + '</button></div></details>';
    $('props').querySelectorAll('details').forEach(/** Update section.open from $.querySelectorAll. */ section => { section.open = expandedPropertySections.has(section.querySelector('summary').textContent); });
    $('props').querySelectorAll('input,textarea').forEach(/** Update input.disabled from $.querySelectorAll. */ input => { input.disabled = state.locked; });
    const gapField = $('prop-stack-gap');
    if (gapField) {
      gapField.disabled = !StudioLayers.canSpaceStack(page, block, page.blocks.filter(layer => layer.parentId === block.id));
      gapField.onchange = () => {
        setStackGap(block, gapField.valueAsNumber);
        gapField.value = block.layoutGap ?? 24;
      };
    }
    const text = $('prop-text'); if (text) {
      text.dataset.blockId=block.id;let composing=false;
      text.addEventListener('input',/** Handle input for text; run previewText. */ event=>{if(!composing&&!event.isComposing)previewText(block,text.value);});
      text.addEventListener('compositionstart',/** Handle compositionstart for text; run clearTimeout. */ ()=>{composing=true;clearTimeout(textEditTimer);clearTimeout(timer);});
      text.addEventListener('compositionend',/** Handle compositionend for text; run previewText. */ ()=>{composing=false;previewText(block,text.value);});
      text.addEventListener('change',/** Handle change for text; run previewText and flushTextEdit. */ ()=>{previewText(block,text.value);flushTextEdit();});
      text.addEventListener('blur',/** Handle blur for text; run previewText and flushTextEdit. */ ()=>{previewText(block,text.value);flushTextEdit();settleTextChanges();});
      text.addEventListener('keydown',/** Handle keydown for text; run event.key.toLowerCase and event.preventDefault. */ event=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='s'){event.preventDefault();save();}});
    }
    if (copyKind) {
      bindStyleActions(block, copyKind);
      bindLinkedStyles(block, copyKind, state.locked);
    }
    const heightMode = $('prop-text-height-mode');
    if (heightMode) {
      const fitHeight = $('prop-fit-text-height');
      heightMode.value = block.textHeightMode === 'auto' ? 'auto' : 'fixed';
      heightMode.disabled = state.locked;
      fitHeight.disabled = state.locked || heightMode.value === 'auto';
      $('props').querySelector('[data-prop="height"]').disabled = state.locked || heightMode.value === 'auto';
      heightMode.onchange = () => patch({ textHeightMode: heightMode.value });
      fitHeight.onclick = () => {
        const previous = block.height;
        const metrics = measureAndFit(block, true);
        if (metrics && block.height !== previous) commit();
        if (metrics?.horizontal) status('Widen the text box to fit the full line.');
        $('prop-fit-text-height')?.focus();
      };
    }
    $('props').querySelectorAll('[data-prop]').forEach(/** Apply input.addEventListener to this entry. */ input => input.addEventListener('change', /** Handle change for input; run includes and Number. */ () => {
      const key = input.dataset.prop;
      let value = ['number', 'range'].includes(input.type) ? Number(input.value) : input.value;
      if (typeof value === 'number' && !Number.isFinite(value)) return;
      if (key === 'opacity') value /= 100;
      patch({ [key]: value });
    }));
    if ($('prop-img-selection')) { $('prop-img-selection').disabled = state.locked; $('prop-img-selection').onclick = () => workbench.editImage(block); }
    if ($('prop-img-photolab')) { $('prop-img-photolab').disabled = state.locked; $('prop-img-photolab').onclick = () => editPhoto(block); }
    $('prop-duplicate').disabled = $('prop-delete').disabled = state.locked;
    $('prop-duplicate').onclick = duplicate; $('prop-delete').onclick = remove;
    $('prop-lock').disabled = state.locked && !block.locked;
    $('prop-lock').onclick = /** Compute $.onclick. */ () => { block.locked = !block.locked; commit(); };
  }
  /** Reorder selected sibling roots together, preserving their order and protected boundaries. */
  function arrange(direction) {
    const page=currentPage();if(!page || !selected.length)return;
    const selectedIds=new Set(selected), byId=new Map(page.blocks.map(block=>[block.id,block]));
    const protectedLayer=block=>{const state=StudioLayers.layerState(page,block);return state.locked || state.hidden;};
    const roots=page.blocks.filter(block=>{
      if(!selectedIds.has(block.id) || protectedLayer(block))return false;
      let parent=block.parentId;const seen=new Set();
      while(parent && !seen.has(parent)){if(selectedIds.has(parent))return false;seen.add(parent);parent=byId.get(parent)?.parentId;}
      return true;
    });
    const moving=new Set(roots.map(block=>block.id)), forward=direction==='up' || direction==='front', extreme=direction==='front' || direction==='back';
    const scopes=new Map();
    roots.forEach(block=>{const key=block.parentId||null;if(!scopes.has(key))scopes.set(key,[]);scopes.get(key).push(block);});
    let changed=false;
    scopes.forEach((members,parent)=>{
      members.sort((a,b)=>forward?(b.zIndex||0)-(a.zIndex||0):(a.zIndex||0)-(b.zIndex||0));
      members.forEach(block=>{
        const siblings=page.blocks.filter(item=>(item.parentId||null)===parent).sort((a,b)=>(a.zIndex||0)-(b.zIndex||0));
        let target=null;
        for(let i=siblings.indexOf(block)+(forward?1:-1);i>=0 && i<siblings.length;i+=forward?1:-1){
          const candidate=siblings[i];
          if(StudioLayers.layerState(page,candidate).locked)break;
          if(moving.has(candidate.id))continue;
          target=candidate;if(!extreme)break;
        }
        if(target && StudioLayers.reorderLayer(page,block.id,target.id,forward?'after':'before'))changed=true;
      });
    });
    if(changed)commit();
  }
  /** Compute patch. */
  function patch(properties) {
    const block = selectedBlock(); if (!block) return;
    if (StudioLayers.layerState(currentPage(), block).locked) { status('Unlock this layer before editing'); renderProps(); return; }
    if ((properties.width != null && properties.width < 1) || (properties.height != null && properties.height < 1)) return;
    const kind = styleKind(block);
    const styleChanges = Object.fromEntries(Object.entries(properties).filter(([key]) => copiedStyleFields[kind]?.includes(key)));
    const editsSharedStyle = Object.keys(styleChanges).length > 0;
    const style = editsSharedStyle && linkedStyle(block, kind);
    if (style) {
      if (!updateLinkedStyle(kind, style, styleChanges)) { render(); return; }
      for (const [key, value] of Object.entries(properties)) if (!(key in styleChanges)) block[key] = value;
      commit();
      return;
    }
    const styleKeys = ['fontFamily','fontSize','fontWeight','fontStyle','color','fill','opacity','lineHeight','letterSpacing'];
    const targets = Object.keys(properties).every(/** Check membership in style keys. */ key => styleKeys.includes(key)) ? currentPage().blocks.filter(/** Check membership in selected and exclude studio layers.layer state.locked and compute text block or match item.type to block.type. */ item => selected.includes(item.id) && !StudioLayers.layerState(currentPage(), item).locked && (textBlock(block) ? textBlock(item) : item.type === block.type)) : [block];
    (editsSharedStyle ? targets.filter(item => !linkedStyle(item, kind)) : targets).forEach(/** Apply StudioLayers.transformGroup and currentPage to this entry. */ item => { StudioLayers.transformGroup(currentPage(), item, properties); Object.assign(item, properties); if (item.textHeightMode === 'auto') measureAndFit(item); }); commit();
  }
  /** Compute preview markup. */
  function previewMarkup(page, document, width, height) {
    const scale = Math.min(width / page.width, height / page.height);
    return '<div class="preview-inner" style="width:' + page.width + 'px;height:' + page.height + 'px;transform:translate(-50%,-50%) scale(' + scale + ')">' + StudioEditor.renderPageInner(page, { doc: document, preview: true }) + '</div>';
  }
  /** Synchronize design panels. */
  function syncDesignPanels() {
    const page = currentPage();
    if (!page) return;
    const trim = StudioFeatures.a5Trim(page);
    $('studio-print-guides').disabled = !trim;
    $('studio-print-size').textContent = trim
      ? trim.width + ' × ' + trim.height + ' mm trim · 5 mm safe area'
      : 'Choose Flyer · A5 to use print guides.';
    const storyAvailable = !!StudioFeatures.storySafeZone(page);
    $('studio-story-guide').disabled = !storyAvailable;
    $('studio-story-guide').checked = storyAvailable && page.safeZone === 'story';
    $('studio-story-guide-note').textContent = storyAvailable
      ? 'The shaded areas are estimates for Story controls. Keep important text and buttons clear of them.'
      : 'Use a 9:16 page to show the guide.';
    if (document.activeElement !== $('resize-width')) $('resize-width').value = Math.round(page.width);
    if (document.activeElement !== $('resize-height')) $('resize-height').value = Math.round(page.height);
    if (document.activeElement !== $('canvas-background')) $('canvas-background').value = /^#[\da-f]{6}$/i.test(page.background) ? page.background : '#ffffff';
    const brand = doc.brand || {};
    if (document.activeElement !== $('brand-name')) $('brand-name').value = brand.name || '';
    if (document.activeElement !== $('brand-color')) $('brand-color').value = brand.color || '#7253c9';
    if (document.activeElement !== $('brand-font')) $('brand-font').value = brand.font || 'Arial, sans-serif';
    $('btn-brand-apply').disabled = !selectedBlock() || StudioLayers.layerState(page, selectedBlock()).locked;
    const sources = [...new Set(doc.pages.flatMap(/** Complete doc.pages.flatMap; select item.blocks. */ item => item.blocks).filter(/** Check block.type against image and select block.src. */ block => block.type === 'image' && block.src).map(/** Select block.src. */ block => block.src))];
    $('upload-list').innerHTML = sources.map(/** Complete sources.map; run esc. */ (src, index) => '<button data-upload-index="' + index + '" title="Add photo to canvas"><img src="' + esc(src) + '" alt="Uploaded photo"></button>').join('');
    $('upload-list').querySelectorAll('button').forEach(/** Update button.onclick from $.querySelectorAll. */ button => button.onclick = /** Compute button.onclick. */ async () => {
      const src = sources[Number(button.dataset.uploadIndex)];
      try {
        const image = await moreImageOps.loadImage(src), width = Math.min(page.width * .7, image.naturalWidth);
        const block = StudioData.createBlock('image', { src, objectFit: 'contain', sourceWidth: image.naturalWidth, sourceHeight: image.naturalHeight, x: 60, y: 60, width, height: width * image.naturalHeight / image.naturalWidth, zIndex: StudioData.nextZIndex(page) });
        page.blocks.push(block); selected = [block.id]; commit();
      } catch (error) { status(error.message); }
    });
  }
  const pagePreviews = new Map();
  const pendingPagePreviews = new Map();
  let pagePreviewWorkScheduled = false;

  function paintPagePreview(entry, page, signature) {
    entry.node.querySelector('.preview-inner')?.remove();
    entry.node.insertAdjacentHTML('beforeend', previewMarkup(page, doc, 48, 56));
    entry.signature = signature;
  }

  function schedulePagePreviews() {
    if (pagePreviewWorkScheduled || !pendingPagePreviews.size) return;
    pagePreviewWorkScheduled = true;
    const work = deadline => {
      pagePreviewWorkScheduled = false;
      let painted = 0;
      for (const [id, job] of pendingPagePreviews) {
        if (painted && (painted >= 2 || deadline.timeRemaining() < 5)) break;
        pendingPagePreviews.delete(id);
        paintPagePreview(job.entry, job.page, job.signature);
        painted++;
      }
      schedulePagePreviews();
    };
    if (typeof requestIdleCallback === 'function') requestIdleCallback(work, { timeout: 250 });
    else setTimeout(() => work({ timeRemaining: () => 0 }), 32);
  }

  function renderPageList() {
    const list = $('page-list');
    const pages = doc?.pages || [];
    const ids = new Set(pages.map(page => page.id));
    const shared = doc ? JSON.stringify([doc.masters, doc.textStyles, doc.savedTextStyles, doc.customFonts]) : '';
    for (const [id, entry] of pagePreviews) {
      if (ids.has(id)) continue;
      entry.node.remove();
      pagePreviews.delete(id);
      pendingPagePreviews.delete(id);
    }
    pages.forEach((page, index) => {
      const signature = JSON.stringify(page) + shared;
      let entry = pagePreviews.get(page.id);
      if (!entry) {
        const node = document.createElement('button');
        node.type = 'button';
        node.dataset.page = page.id;
        const number = document.createElement('span');
        number.className = 'page-index';
        node.appendChild(number);
        entry = { node, number, signature: null };
        pagePreviews.set(page.id, entry);
      }
      if (entry.signature !== signature) {
        if (page.id === pageId) {
          pendingPagePreviews.delete(page.id);
          paintPagePreview(entry, page, signature);
        } else {
          pendingPagePreviews.set(page.id, { entry, page, signature });
        }
      } else {
        pendingPagePreviews.delete(page.id);
      }
      entry.number.textContent = index + 1;
      entry.node.title = page.name;
      entry.node.setAttribute('aria-label', 'Page ' + (index + 1) + ': ' + page.name);
      entry.node.setAttribute('aria-current', String(page.id === pageId));
      if (list.children[index] !== entry.node) list.insertBefore(entry.node, list.children[index] || null);
    });
    schedulePagePreviews();
  }
  $('page-list').addEventListener('click',/** Handle click for $; run event.target.closest and render. */ event=>{const button=event.target.closest('button[data-page]');if(!button||!doc?.pages.some(/** Match page.id to button.dataset.page. */ page=>page.id===button.dataset.page))return;pageId=button.dataset.page;selected=[];render({ fitCanvas: true });});
  /** Render the supplied value. */
  function render({ fitCanvas = false } = {}) {
    flushActiveText();
    syncShellControls();
    if (fitCanvas) {
      renderProps();
      fit();
    } else {
      renderCanvas();
      renderProps();
    }
    renderLayers(); syncDesignPanels(); if (workbench) workbench.render();
    renderPageList();
    if (fitCanvas && activeTab === 'templates') templates();
    renderStylesPanel();
    $('btn-undo').disabled = historyIndex <= 0; $('btn-redo').disabled = historyIndex >= history.length - 1;
    $('btn-export').disabled = !doc || exporting;
  }
  /** Insert type. */
  function insert(type) {
    const page = currentPage(); if (!page) { showNew(); return; }
    const block = StudioData.createBlock(type, { x: page.margin || 60, y: page.margin || 60, width: Math.min(page.width * .7, 600), height: type === 'body' ? 160 : 100, text: type === 'headline' ? 'Your headline' : type === 'body' ? 'Write something worth sharing.' : '', fontSize: type === 'headline' ? 64 : 28, color: '#20211e', fill: type === 'shape' ? '#bfa8e8' : 'transparent', zIndex: StudioData.nextZIndex(page) });
    page.blocks.push(block); selected = [block.id]; commit();
  }
  /** Build an in-place copy transaction; autosave/history never observe an unfinished gesture. */
  function beginDuplicateMove(ids, primaryId) {
    if(!doc || duplicateMoveTransaction)return null;
    flushActiveText();
    const page=currentPage(),chosen=new Set(ids),byId=new Map(page.blocks.map(block=>[block.id,block]));
    const roots=page.blocks.filter(block=>{
      const state=StudioLayers.layerState(page,block);
      if(!chosen.has(block.id) || state.hidden || state.locked)return false;
      let parent=block.parentId;const seen=new Set();
      while(parent && !seen.has(parent)){if(chosen.has(parent))return false;seen.add(parent);parent=byId.get(parent)?.parentId;}
      return true;
    });
    if(!roots.length || !roots.some(root=>StudioLayers.descendants(page,[root.id]).some(block=>block.id===primaryId)))return null;
    const transaction={document:doc,page,selected:selected.slice(),z:new Map(page.blocks.map(block=>[block.id,block.zIndex])),copies:[],map:new Map()};
    duplicateMoveTransaction=transaction;clearTimeout(timer);
    try {
      const rootIds=StudioLayers.duplicateLayers(page,roots.map(block=>block.id),source=>{
        const clone=StudioData.cloneBlock(source,{x:0,y:0});transaction.map.set(source.id,clone.id);transaction.copies.push(clone);return clone;
      });
      transaction.copies.forEach(copy=>{if(transaction.map.has(copy.clipTo))copy.clipTo=transaction.map.get(copy.clipTo);});
      selected=rootIds;render();
      return {transaction,id:transaction.map.get(primaryId),ids:transaction.copies.map(block=>block.id)};
    } catch(error) { finishDuplicateMove(transaction,true);throw error; }
  }
  /** End or roll back copy placement without changing any original layer relationship. */
  function finishDuplicateMove(transaction,cancel) {
    if(!transaction || duplicateMoveTransaction!==transaction)return false;
    const valid=doc===transaction.document && currentPage()===transaction.page;
    duplicateMoveTransaction=null;
    if(cancel || !valid) {
      const copies=new Set(transaction.copies.map(block=>block.id));
      transaction.page.blocks=transaction.page.blocks.filter(block=>!copies.has(block.id));
      transaction.page.blocks.forEach(block=>{if(transaction.z.has(block.id))block.zIndex=transaction.z.get(block.id);});
      if(valid){selected=transaction.selected;render();}
      if(doc===transaction.document && dirty)scheduleSave();
      return false;
    }
    return true;
  }
  /** Duplicate the supplied value. */
  function duplicate() {
    if (!doc || !selected.length) return;
    selected = StudioLayers.duplicateLayers(currentPage(), selected, StudioData.cloneBlock); commit();
  }
  let clipboard = null;
  /** Copy the supplied value. */
  function copy() {
    if (!doc || !selected.length) return;
    const blocks = JSON.parse(JSON.stringify(StudioLayers.descendants(currentPage(), selected)));
    const ids = new Set(blocks.map(/** Select b.id. */ b => b.id));
    blocks.forEach(/** Update b.parentId, b.groupId from blocks. */ b => { if (!ids.has(b.parentId)) { b.parentId = null; b.groupId = null; } });
    clipboard = { blocks, roots: selected.slice() };
  }
  /** Compute paste. */
  function paste() {
    if (!doc || !clipboard) return;
    const source = { blocks: JSON.parse(JSON.stringify(clipboard.blocks)) };
    const originals = new Set(source.blocks.map(/** Select b.id. */ b => b.id));
    selected = StudioLayers.duplicateLayers(source, clipboard.roots, StudioData.cloneBlock);
    source.blocks.filter(/** Exclude originals.has. */ b => !originals.has(b.id)).forEach(/** Update b.zIndex from source.blocks.filter. */ b => { b.zIndex = StudioData.nextZIndex(currentPage()); currentPage().blocks.push(b); });
    StudioLayers.reindexZ(currentPage()); commit();
  }
  /** Remove the supplied value. */
  function remove() {
    const page = currentPage(); if (!page || !selected.length) return;
    const targets = StudioLayers.descendants(page, selected), removeIds = new Set();
    targets.forEach(/** Apply StudioLayers.layerState and removeIds.add to this entry. */ block => { if (!StudioLayers.layerState(page, block).locked) removeIds.add(block.id); });
    targets.forEach(/** Update parent from targets. */ block => { if (removeIds.has(block.id)) return; let parent = block.parentId; const seen = new Set(); while (parent && !seen.has(parent)) { seen.add(parent); removeIds.delete(parent); const b = page.blocks.find(/** Match x.id to parent. */ x => x.id === parent); parent = b && b.parentId; } });
    if (!removeIds.size) return;
    page.blocks = page.blocks.filter(/** Exclude remove ids.has. */ block => !removeIds.has(block.id)); selected = []; commit();
  }
  /** Compute edit photo. */
  async function editPhoto(block) {
    if (StudioLayers.layerState(currentPage(), block).locked) { status('Unlock this photo before editing'); return; }
    const original = block.src;
    try {
      await PhotoLabHandoff.open({ src: original, fileId: block.photolabFile || '', name: block.layerName || 'Photo', embedded: true, returnTo: 'studio', returnFile: fileId, returnTarget: block.id, returnHref: 'studio.html#file=' + encodeURIComponent(fileId), onApply: /** Handle apply. */ result => {
        const target = doc.pages.flatMap(/** Complete doc.pages.flatMap; select page.blocks. */ page => page.blocks).find(/** Match b.id to block.id. */ b => b.id === block.id);
        if (!target || target.src !== original) throw new Error('This photo changed. Reopen it to edit the current version.');
        target.src = result.poster || result.src; target.photolabFile = result.photoFile; target.crop = null; if (result.width) target.sourceWidth = result.width; if (result.height) target.sourceHeight = result.height; commit();
      } });
    } catch (error) { status(error.message); }
  }
  /** Upload file. */
  async function upload(file) {
    if (!file || !currentPage()) return;
    try {
      status('Uploading photo…');
      const form = new FormData(); form.append('file', file);
      const result = await (await request('/assets', { method: 'POST', body: form })).json();
      const img = await moreImageOps.loadImage(result.asset.url);
      const width = Math.min(currentPage().width * .7, img.naturalWidth);
      const block = StudioData.createBlock('image', { src: result.asset.url, objectFit: 'contain', x: 60, y: 60, width, height: width * img.naturalHeight / img.naturalWidth, sourceWidth: img.naturalWidth, sourceHeight: img.naturalHeight, zIndex: StudioData.nextZIndex(currentPage()) });
      currentPage().blocks.push(block); selected = [block.id]; commit();
    } catch (error) { renderProps(); status(error.message); }
  }
  /** Show new. */
  function showNew() { $('new-design-status').textContent = chosenTemplate==='blank'?'':'This template keeps its designed dimensions. Use Resize after opening it.';$('format-list').querySelectorAll('button').forEach(/** Update node.disabled from $.querySelectorAll. */ node=>node.disabled=chosenTemplate!=='blank'); $('format-list').querySelectorAll('button').forEach(/** Apply node.setAttribute and String to this entry. */ node => node.setAttribute('aria-pressed', String(node.dataset.format === chosenFormat))); $('new-design-dialog').showModal(); }
  /** Create design. May navigate the current page. */
  async function createDesign() {
    if (!token) { $('new-design-status').textContent = 'Sign in from the dashboard to save a design.'; return; }
    $('btn-create').disabled = true;
    try {
      if (dirty && !await save()) throw new Error('Finish saving the current design before creating another.');
      const data = chosenTemplate==='blank'?StudioCatalog.create('blank',chosenFormat):StudioTemplateLibrary.instantiate(await StudioTemplateLibrary.get(chosenTemplate)), name = $('new-design-name').value.trim() || 'Untitled design';
      const result = await (await request('/files', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'studio', name, data }) })).json();
      $('new-design-dialog').close(); location.hash = 'file=' + encodeURIComponent(result.file.id); await load(result.file.id);
    } catch (error) { $('new-design-status').textContent = error.message; }
    finally { $('btn-create').disabled = false; }
  }
  /** Load published templates. */
  async function loadPublishedTemplates(){
    $('template-library-status').textContent='Loading published templates…';$('template-library-retry').hidden=true;
    try{publishedTemplates=await StudioTemplateLibrary.list();templateListLoaded=true;$('template-library-status').textContent=publishedTemplates.length?'':'No published templates yet. Start blank, or ask your administrator to publish designs.';templates();}
    catch(error){publishedTemplates=[];templateListLoaded=false;$('template-library-status').textContent=error.message+' You can still start blank.';$('template-library-retry').hidden=false;templates();}
  }
  function isBlankPage(page) {
    return !!page && !page.blocks.length && !page.masterId;
  }

  $('studio-choose-template').onclick = () => {
    showPanel('templates');
    document.querySelector('.studio-body').classList.remove('panel-collapsed');
    syncShellControls();
    ($('template-list').querySelector('button:not(:disabled)') || $('template-search')).focus();
  };
  $('studio-blank-text').onclick = () => {
    insert('body');
    $('page-stage').focus({ preventScroll: true });
  };

  async function previewTemplate(item) {
    const dialog = $('studio-template-preview');
    const art = $('studio-template-art'), feedback = $('studio-template-status'), action = $('studio-use-template');
    const destination = currentPage();
    const targetDoc = doc;
    const replaceBlank = isBlankPage(destination);
    $('studio-template-title').textContent = item.name;
    art.replaceChildren();
    feedback.textContent = 'Loading preview…';
    action.textContent = destination && !replaceBlank ? 'Add as new page' : 'Use template';
    action.disabled = true;
    action.onclick = null;
    dialog.showModal();
    const previewId = Symbol();
    dialog.previewId = previewId;
    try {
      const record = await StudioTemplateLibrary.get(item.id);
      if (!dialog.open || dialog.previewId !== previewId) return;
      const template = StudioTemplateLibrary.instantiate(record);
      const first = template.pages[0];
      if (record.preview_url || item.preview_url) {
        const image = new Image();
        image.alt = record.name + ' preview';
        image.src = record.preview_url || item.preview_url;
        art.append(image);
      } else {
        art.innerHTML = previewMarkup(first, template, art.clientWidth, art.clientHeight);
      }
      feedback.textContent = template.pages.length > 1 ? template.pages.length + ' editable pages' : '';
      action.disabled = false;
      action.onclick = () => {
        dialog.close();
        if (doc !== targetDoc) return;
        if (!doc) {
          chosenTemplate = item.id;
          chosenFormat = record.format || 'square';
          $('new-design-name').value = record.name;
          showNew();
          return;
        }
        doc.masters = (doc.masters || []).concat(template.masters || []);
        doc.textStyles = (doc.textStyles || []).concat(template.textStyles || []);
        for (const { collection } of Object.values(linkedStyleSettings)) {
          if (template[collection]?.length) doc[collection] = (doc[collection] || []).concat(template[collection]);
        }
        const fonts = doc.customFonts || [];
        doc.customFonts = fonts.concat((template.customFonts || []).filter(font =>
          !fonts.some(old => (old.family || old.label) === (font.family || font.label))));
        for (const page of template.pages) page.name = record.name + ' · ' + page.name;
        const index = doc.pages.indexOf(destination);
        if (index >= 0 && replaceBlank && isBlankPage(destination)) doc.pages.splice(index, 1, ...template.pages);
        else doc.pages.push(...template.pages);
        pageId = first.id;
        selected = [];
        if (matchMedia('(max-width:650px)').matches) document.querySelector('.studio-body').classList.add('panel-collapsed');
        commit();
        fit();
        templates();
        $('page-stage').focus({ preventScroll: true });
      };
    } catch (error) {
      if (dialog.open && dialog.previewId === previewId) feedback.textContent = error.message;
    }
  }

  /** Compute templates. */
  function templates() {
    const query=$('template-search').value.toLowerCase(),blank={id:'blank',name:'Blank canvas',category:'Blank',description:'Start a design from scratch.'};
    const categories=['All',...new Set(publishedTemplates.map(/** Select t.category. */ t=>t.category))];
    if(!categories.includes(templateCategory))templateCategory='All';
    $('template-filters').innerHTML=categories.map(/** Complete categories.map; run esc. */ category=>'<button data-category="'+esc(category)+'" aria-pressed="'+(templateCategory===category)+'">'+esc(category)+'</button>').join('');
    $('template-filters').querySelectorAll('button').forEach(/** Update button.onclick from $.querySelectorAll. */ button=>button.onclick=/** Compute button.onclick. */ ()=>{templateCategory=button.dataset.category;templates();});
    const page = currentPage();
    const score = item => {
      const format = StudioCatalog.FORMATS[item.format];
      if (!page || !format) return 0;
      const difference = Math.abs(Math.log((format.width / format.height) / (page.width / page.height)));
      return difference < .02 ? 2 : difference < .25 ? 1 : 0;
    };
    const matches = t => (templateCategory === 'All' || templateCategory === t.category) &&
      (t.name + t.category + (t.description || '')).toLowerCase().includes(query);
    const items = publishedTemplates.filter(matches).sort((a, b) => score(b) - score(a));
    $('template-count').textContent = publishedTemplates.length + ' published designs';
    $('template-list').innerHTML = items.map(t =>
      '<button class="template-card" ' + (openingDesign ? 'disabled ' : '') + 'data-template="' + esc(t.id) +
      '"><div class="template-art">' + (t.preview_url
        ? '<img loading="lazy" src="' + esc(t.preview_url) + '" alt="">'
        : '<span class="blank-preview">' + esc(t.name) + '</span>') +
      '</div><div class="template-copy"><strong>' + esc(t.name) + '</strong><small>' + esc(t.category) +
      '</small></div></button>').join('') +
      (matches(blank) ? '<button class="studio-start-blank" data-template="blank">Blank canvas</button>' : '');
    if (!$('template-list').children.length) $('template-list').innerHTML = '<p class="empty-panel">No published designs match this search.</p>';
    $('template-list').querySelectorAll('button').forEach(button => {
      button.onclick = () => {
        const id = button.dataset.template;
        if (id === 'blank') {
          chosenTemplate = 'blank';
          chosenFormat = 'square';
          showNew();
        } else previewTemplate(items.find(item => String(item.id) === id));
      };
    });
  }
  $('template-library-retry').onclick=loadPublishedTemplates;
  /** Show panel. */
  function showPanel(tab) {
    const body = document.querySelector('.studio-body');
    body.classList.remove('focus-mode');
    if (activeTab === tab && matchMedia('(max-width:650px)').matches) body.classList.toggle('panel-collapsed');
    else body.classList.remove('panel-collapsed');
    syncShellControls();
    activeTab = tab;
    document.querySelectorAll('[data-tab]').forEach(/** Apply button.setAttribute and String to this entry. */ button => { button.setAttribute('aria-pressed', String(button.dataset.tab === tab)); });
    document.querySelectorAll('[data-panel]').forEach(/** Update panel.hidden from document.querySelectorAll. */ panel => { panel.hidden = panel.dataset.panel !== tab; });
    if (tab === 'layers') renderLayers();
    if (tab === 'styles') renderStylesPanel();
    if(tab==='templates'&&templateListLoaded)loadPublishedTemplates();
    syncDesignPanels();
    if (workbench) workbench.render();
  }
  /** Resize canvas. */
  function resizeCanvas(width, height) {
    if (!doc) { showNew(); return; }
    if (!Number.isFinite(width) || !Number.isFinite(height) || width < 40 || height < 40 || width > 8192 || height > 8192) { status('Choose dimensions between 40 and 8192 pixels.'); return; }
    currentPage().width = Math.round(width); currentPage().height = Math.round(height); commit(); fit();
  }
  /** Load id and options. */
  async function load(id, options) {
    flushActiveText();
    options = options || {};openingDesign=true;templates();
    if (window.moreLoad) moreLoad.boot(null, 'Opening design…');
    try {
      const result = await (await request('/files/' + encodeURIComponent(id))).json();
      const file = result.file; shell = file.data && file.data.canvas ? file.data : null;
      doc = StudioData.normalizeDocument(shell ? shell.canvas : file.data);
      if (!doc || !Array.isArray(doc.pages) || !doc.pages.length) throw new Error('This file is not a Studio design');
      doc.product = 'studio'; fileId = id; revision = file.revision || 1; pageId = doc.pages[0].id; selected = []; conflicted = false; dirty = false;
      $('doc-title').value = file.name || 'Untitled design';
      let cached = null; try { cached = JSON.parse(localStorage.getItem('studio-draft:' + fileId) || 'null'); } catch (_) { status('A damaged local draft was skipped. The saved design is intact.'); }
      if (!options.serverOnly && cached && await MoreDialog.confirm('Restore your unsaved local design?')) { doc = StudioData.normalizeDocument(cached.doc); pageId = doc.pages[0].id; $('doc-title').value = cached.name; dirty = true; conflicted = cached.revision !== revision; }
      history = []; historyIndex = -1; pushHistory(); bindCanvas(); if(matchMedia('(max-width:650px)').matches)document.querySelector('.studio-body').classList.add('panel-collapsed'); render({ fitCanvas: true }); status(dirty ? 'Local draft restored. Make an edit to save.' : 'Saved');
      if (window.moreLoad) moreLoad.done();
      if (conflicted && workbench) workbench.conflict();
    } catch (error) { status(error.message); if (window.moreLoad) moreLoad.fail(null, { message: error.message, retry: /** Retry the supplied value. Returns the result of load. */ () => load(id) }); }
    finally{openingDesign=false;templates();}
  }
  /** Export design. */
  async function exportDesign(format) {
    if (!doc || exporting || !['png','jpg','pdf','html'].includes(format)) return;
    exporting = true; $('btn-export').disabled = true;
    $('download-menu').hidden = true; $('btn-export').setAttribute('aria-expanded', 'false');
    status('Preparing download…');
    try {
      if (dirty && !await save()) throw new Error('Save this design before exporting');
      const settings = workbench ? workbench.exportSettings() : { ids: [pageId], scale: 1, transparent: false, bleed: 0 };
      if(workbench&&!await workbench.reviewExportBounds(settings,format.toLowerCase())){status('Export cancelled');return;}
      const checks = (workbench ? await workbench.checks(format.toLowerCase() === 'pdf' ? settings.bleed : null) : []).filter(/** Exclude check.page or check membership in settings.ids or check check.code against font and exclude. */ check=>(!check.page||settings.ids.includes(check.page)||check.code==='font')&&!((settings.outside||settings.cropReviewed||(format.toLowerCase()==='pdf'&&settings.bleed))&&check.code==='outside'));
      if (checks.length && !await MoreDialog.confirm(checks.length + ' design check(s) need review. Continue with this download?')) { status('Export cancelled. Open Checks to review.'); return; }
      const filtered = Object.assign({}, doc, { pages: doc.pages.filter(/** Check membership in settings.ids. */ page => settings.ids.includes(page.id)) });
      let blob;
      const query = '&pages=' + encodeURIComponent(settings.ids.join(','))+(settings.outside?'&outside=1&outsideBackground='+encodeURIComponent(settings.outsideBackground)+'&outsideColor='+encodeURIComponent(settings.outsideColor)+'&outsidePadding='+settings.outsidePadding:'');
      const exportBlob=/** Export blob. Returns the result of response.blob. */ async path=>{const response=await request(path);if(settings.outside&&response.headers.get('X-Studio-Export-Bounds')!=='expanded')throw Object.assign(new Error('The server did not apply full-artwork export. Restart the updated server and reload Studio, then try again.'),{code:'STUDIO_EXPORT_NOT_EXPANDED'});return response.blob();};
      if (format.toLowerCase() === 'html') blob = new Blob([StudioExport.buildDocumentHtml(filtered, $('doc-title').value, location.origin)], { type: 'text/html' });
      else if (format.toLowerCase() === 'pdf') blob = await exportBlob('/files/' + fileId + '/export/pdf?sync=1' + query + (settings.bleed ? '&marks=1&bleed=' + settings.bleed : ''));
      else if (['png', 'jpg', 'jpeg'].includes(format.toLowerCase())) blob = await exportBlob('/files/' + fileId + '/export/image?format=' + format.toLowerCase() + query + '&scale=' + settings.scale + (settings.transparent ? '&transparent=1' : ''));
      else throw new Error('Choose png, jpg, pdf, or html');
      const url = URL.createObjectURL(blob), link = document.createElement('a'); link.href = url; link.download = ($('doc-title').value || 'design') + (settings.outside&&format!=='html'?'-full-artwork':'') + '.' + (blob.type.includes('zip') ? 'zip' : format.toLowerCase()); link.click(); setTimeout(/** Defer URL.revokeObjectURL until this scheduled callback. */ () => URL.revokeObjectURL(url), 4000); status(settings.outside&&format!=='html'?'Export ready · full artwork':'Export ready');
    } catch (error) { status(error.message);if(error.code==='STUDIO_EXPORT_NOT_EXPANDED')await MoreDialog.alert(error.message,{title:'Update the export server'}); }
    finally { exporting = false; $('btn-export').disabled = !doc; }
  }
  $('btn-create').onclick = createDesign; $('btn-start').onclick = $('btn-new').onclick = /** Compute $.onclick. */ ()=>{chosenTemplate='blank';showNew();};
  $('format-list').innerHTML = Object.entries(StudioCatalog.FORMATS).map(/** Complete Object.entries.map; run esc. */ ([id, f]) => '<button type="button" data-format="' + id + '" aria-pressed="' + (id === chosenFormat) + '">' + esc(f.label) + '<small>' + f.width + ' × ' + f.height + ' px</small></button>').join('');
  $('format-list').querySelectorAll('button').forEach(/** Update button.onclick from $.querySelectorAll. */ button => button.onclick = /** Compute button.onclick. */ () => { chosenFormat = button.dataset.format; $('format-list').querySelectorAll('button').forEach(/** Apply node.setAttribute and String to this entry. */ node => node.setAttribute('aria-pressed', String(node === button))); });
  document.querySelectorAll('[data-tab]').forEach(/** Update button.onclick from document.querySelectorAll. */ button => button.onclick = /** Compute button.onclick. Returns the result of showPanel. */ () => showPanel(button.dataset.tab));
  $('template-search').oninput = templates; $('sb-search').oninput = renderLayers;
  $('btn-add-heading').onclick = /** Compute $.onclick. Returns the result of insert. */ () => insert('headline'); $('btn-add-text').onclick = /** Compute $.onclick. Returns the result of insert. */ () => insert('body'); $('btn-add-shape').onclick = /** Compute $.onclick. Returns the result of insert. */ () => insert('shape');
  $('btn-add-image').onclick = /** Compute $.onclick. */ () => { if (!doc) showNew(); else $('image-upload').click(); };
  $('image-upload').onchange = /** Compute $.onchange. */ event => { upload(event.target.files[0]); event.target.value = ''; };
  $('btn-add-page').onclick = /** Compute $.onclick. */ () => { if (!doc) { showNew(); return; } const page = StudioData.clonePage(currentPage()); page.blocks = []; page.name = 'Design ' + (doc.pages.length + 1); doc.pages.push(page); pageId = page.id; selected = []; commit(); fit(); };
  $('btn-layer-group').onclick = /** Compute $.onclick. */ () => { if (!doc) return; const group = StudioLayers.createGroupFromBlocks(currentPage(), selected, StudioData.createBlock); if (group) { selected = [group.id]; commit(); } };
  $('btn-layer-ungroup').onclick = /** Compute $.onclick. */ () => { if (doc) { selected = StudioData.ungroupBlocks(currentPage(), selected); commit(); } };
  $('btn-duplicate').onclick = duplicate; $('btn-undo').onclick = /** Compute $.onclick. Returns the result of undo. */ () => undo(-1); $('btn-redo').onclick = /** Compute $.onclick. Returns the result of undo. */ () => undo(1);
  $('btn-fit').onclick = fit; $('btn-zoom-in').onclick = /** Compute $.onclick. Returns the result of setZoom. */ () => setZoom(zoom * 1.2); $('btn-zoom-out').onclick = /** Compute $.onclick. Returns the result of setZoom. */ () => setZoom(zoom / 1.2);
  $('btn-export').onclick = /** Compute $.onclick. */ event => { event.stopPropagation(); const open = $('download-menu').hidden; $('download-menu').hidden = !open; $('btn-export').setAttribute('aria-expanded', String(open)); $('profile-menu').hidden = true; $('btn-profile').setAttribute('aria-expanded', 'false'); };
  document.querySelectorAll('[data-export]').forEach(/** Update button.onclick from document.querySelectorAll. */ button => button.onclick = /** Compute button.onclick. Returns the result of exportDesign. */ () => exportDesign(button.dataset.export));
  $('download-menu').addEventListener('keydown', /** Handle keydown for $; run event.target.closest and includes. */ event => {
    if (!event.target.closest('input,select,textarea') && ['ArrowDown','ArrowUp'].includes(event.key)) { event.preventDefault(); event.stopPropagation(); const items = [...$('download-menu').querySelectorAll('button')].filter(/** Complete filter. */ button => button.offsetParent !== null); const index = items.indexOf(document.activeElement); items[(index + (event.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus(); }
  });
  document.addEventListener('click', /** Handle click for document; run event.target.closest and $. */ event => { if (!event.target.closest('.download-wrap')) { $('download-menu').hidden = true; $('btn-export').setAttribute('aria-expanded', 'false'); } });
  document.addEventListener('keydown', /** Handle keydown for document; run $ and $.setAttribute. */ event => { if (event.key === 'Escape' && !$('download-menu').hidden) { $('download-menu').hidden = true; $('btn-export').setAttribute('aria-expanded', 'false'); $('btn-export').focus(); } });
  $('doc-title').onchange = /** Compute $.onchange. */ () => { if (doc) scheduleSave(); };
  const canvasMenu = $('canvas-menu');
  const canvasStage = $('page-stage');
  const canvasViewport = $('canvas-scroll');
  const textControl = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

  const canvasEditing = '.creative-mask-editing, .studio-crop-on-canvas';

  function editableCanvasLayers() {
    const page = currentPage();
    if (!page) return [];
    const byId = new Map(page.blocks.map(block => [block.id, block]));
    return page.blocks.filter(block => {
      const state = StudioLayers.layerState(page, block, byId);
      return !state.hidden && !state.locked && !block.fromMaster;
    });
  }

  function selectCanvasLayers() {
    window.getSelection()?.removeAllRanges();
    const layers = editableCanvasLayers();
    const ids = new Set(layers.map(block => block.id));
    choose(layers.filter(block => !ids.has(block.parentId)).map(block => block.id));
    render();
    canvasStage.focus({ preventScroll: true });
  }

  function closeCanvasMenu(restoreFocus = false) {
    if (canvasMenu.hidden) return;
    canvasMenu.hidden = true;
    if (restoreFocus) (currentPage() ? canvasStage : $('btn-start')).focus({ preventScroll: true });
  }

  function openCanvasMenu(x, y) {
    const page = currentPage();
    const chosen = page?.blocks.filter(block => selected.includes(block.id)) || [];
    const canEdit = chosen.some(block => !StudioLayers.layerState(page, block).locked);
    const actions = !page ? [{ label: 'Create design', run: showNew }] : chosen.length ? [
      { label: 'Copy', run: copy },
      { label: 'Paste', run: paste, disabled: !clipboard },
      { label: 'Duplicate', run: duplicate },
      { label: 'Bring to front', run: () => arrange('front'), disabled: !canEdit },
      { label: 'Send to back', run: () => arrange('back'), disabled: !canEdit },
      { label: 'Delete', run: remove, disabled: !canEdit },
    ] : [
      { label: 'Add text', run: () => insert('body') },
      { label: 'Add shape', run: () => insert('shape') },
      { label: 'Paste', run: paste, disabled: !clipboard },
      { label: 'Select all layers', run: selectCanvasLayers, disabled: !editableCanvasLayers().length },
      { label: 'Fit to canvas', run: fit },
    ];

    canvasMenu.replaceChildren(...actions.map(({ label, run, disabled }) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.setAttribute('role', 'menuitem');
      item.tabIndex = -1;
      item.textContent = label;
      item.disabled = !!disabled;
      item.onclick = () => { closeCanvasMenu(true); run(); };
      return item;
    }));
    canvasMenu.hidden = false;
    canvasMenu.style.left = Math.max(8, Math.min(x, window.innerWidth - canvasMenu.offsetWidth - 8)) + 'px';
    canvasMenu.style.top = Math.max(8, Math.min(y, window.innerHeight - canvasMenu.offsetHeight - 8)) + 'px';
    canvasMenu.querySelector('button:not(:disabled)').focus({ preventScroll: true });
  }

  canvasViewport.addEventListener('contextmenu', event => {
    if (event.target.closest(textControl + ', button') || canvasStage.querySelector(canvasEditing) ||
        document.querySelector('dialog[open]')) return;
    event.preventDefault();
    const layer = event.target.closest('.block[data-id]');
    const hit = currentPage()?.blocks.find(block => block.id === layer?.dataset.id);
    const keyboard = event.button === 0;
    if (!keyboard && (hit ? !selected.includes(hit.id) : selected.length)) {
      choose(hit?.id);
      render();
    }
    const rect = canvasStage.getBoundingClientRect();
    openCanvasMenu(keyboard ? rect.left + 12 : event.clientX, keyboard ? rect.top + 12 : event.clientY);
  });

  canvasMenu.addEventListener('keydown', event => {
    if (event.key === 'Escape' || event.key === 'Tab') {
      closeCanvasMenu(true);
      if (event.key === 'Escape') event.preventDefault();
      return;
    }
    const items = [...canvasMenu.querySelectorAll('button:not(:disabled)')];
    const index = items.indexOf(document.activeElement);
    if (event.key === 'ArrowDown') items[(index + 1) % items.length].focus();
    else if (event.key === 'ArrowUp') items[(index + items.length - 1) % items.length].focus();
    else if (event.key === 'Home') items[0].focus();
    else if (event.key === 'End') items.at(-1).focus();
    else return;
    event.preventDefault();
  });

  document.addEventListener('pointerdown', event => {
    if (!canvasMenu.contains(event.target)) closeCanvasMenu();
  });
  canvasViewport.addEventListener('scroll', () => closeCanvasMenu(true));
  window.addEventListener('resize', () => closeCanvasMenu(true));

  document.addEventListener('keydown', /** Handle keydown for document; run event.target.closest and document.querySelector. */ event => {
    if (event.defaultPrevented || event.target.closest('[role=menu]') || event.target.closest('dialog') || document.querySelector('dialog[open]')) return;
    const typing = event.target.closest(textControl);
    if (typing || canvasStage.querySelector(canvasEditing)) return;
    if (event.target === canvasStage && ((event.shiftKey && event.key === 'F10') || event.key === 'ContextMenu')) {
      event.preventDefault();
      const rect = canvasStage.getBoundingClientRect();
      openCanvasMenu(rect.left + 12, rect.top + 12);
      return;
    }
    if (currentPage() && (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'a') {
      event.preventDefault();
      selectCanvasLayers();
      return;
    }
    if(event.shiftKey && !event.ctrlKey && !event.metaKey && event.code==='Digit2'){event.preventDefault();zoomToSelection();return;}
    const bracket=event.code==='BracketRight' || event.key===']' || event.key==='}'?'up':event.code==='BracketLeft' || event.key==='[' || event.key==='{'?'down':null;
    if((event.ctrlKey || event.metaKey) && !event.altKey && bracket){
      event.preventDefault();
      if(!event.target.closest('.creative-mask-dialog,.creative-mask-stage'))arrange(event.shiftKey?(bracket==='up'?'front':'back'):bracket);
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); undo(event.shiftKey ? 1 : -1); return; }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); save(); return; }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'c') { event.preventDefault(); copy(); return; }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'v') { event.preventDefault(); paste(); return; }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'g') { event.preventDefault(); $(event.shiftKey ? 'btn-layer-ungroup' : 'btn-layer-group').click(); return; }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') { event.preventDefault(); undo(1); return; }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'd') { event.preventDefault(); duplicate(); return; }
    if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); remove(); return; }
    if (doc && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) {
      event.preventDefault(); const amount = event.shiftKey ? 10 : 1;
      StudioLayers.descendants(currentPage(), selected).forEach(/** Update block.x, block.y from StudioLayers.descendants. */ block => { if (StudioLayers.layerState(currentPage(), block).locked) return; block.x += event.key === 'ArrowRight' ? amount : event.key === 'ArrowLeft' ? -amount : 0; block.y += event.key === 'ArrowDown' ? amount : event.key === 'ArrowUp' ? -amount : 0; }); commit();
    }
  });
  $('btn-close-properties').onclick = /** Compute $.onclick. */ () => { selected = []; render(); };
  $('format-badge').onclick = /** Compute $.onclick. Returns the result of showPanel. */ () => showPanel('resize');
  $('resize-presets').innerHTML = Object.entries(StudioCatalog.FORMATS).map(/** Complete Object.entries.map; run esc. */ ([id, format]) => '<button data-resize="' + id + '"><span>' + esc(format.label) + '</span><small>' + format.width + ' × ' + format.height + '</small></button>').join('');
  $('resize-presets').querySelectorAll('button').forEach(/** Update button.onclick from $.querySelectorAll. */ button => button.onclick = /** Compute button.onclick. */ () => { const format = StudioCatalog.FORMATS[button.dataset.resize]; resizeCanvas(format.width, format.height); });
  $('canvas-background').onchange = /** Compute $.onchange. */ event => { if (!doc) return; currentPage().background = event.target.value; commit(); };
  $('studio-print-guides').onchange = renderCanvas;
  $('download-menu').addEventListener('change', event => {
    if (event.target.id === 'studio-export-bleed-size' && $('studio-print-guides').checked) renderCanvas();
  });
  $('studio-story-guide').onchange = event => {
    const page = currentPage();
    if (!StudioFeatures.storySafeZone(page)) return;
    if (event.target.checked) page.safeZone = 'story';
    else delete page.safeZone;
    commit();
  };
  $('btn-resize').onclick = /** Compute $.onclick. Returns the result of resizeCanvas. */ () => resizeCanvas(Number($('resize-width').value), Number($('resize-height').value));
  document.querySelectorAll('[data-shape]').forEach(/** Update button.onclick from document.querySelectorAll. */ button => button.onclick = /** Compute button.onclick. */ () => {
    if (!doc) { showNew(); return; }
    const block = StudioData.createBlock('shape', { shapeKind: button.dataset.shape, x: 60, y: 60, width: 220, height: button.dataset.shape === 'line' ? 8 : 220, fill: '#bfa8e8', stroke: button.dataset.shape === 'line' ? '#7253c9' : 'transparent', strokeWidth: button.dataset.shape === 'line' ? 3 : 0, zIndex: StudioData.nextZIndex(currentPage()) });
    currentPage().blocks.push(block); selected = [block.id]; commit();
  });
  ['brand-name','brand-color','brand-font'].forEach(/** Update $.onchange from the current entry. */ id => { $(id).onchange = /** Compute $.onchange. */ () => { if (!doc) { status('Create or open a design to save your brand.'); return; } doc.brand = Object.assign({}, doc.brand, { name: $('brand-name').value, color: $('brand-color').value, font: $('brand-font').value }); commit(); }; });
  $('btn-brand-apply').onclick = /** Compute $.onclick. */ () => {
    const block = selectedBlock(); if (!block) { status('Select a text or shape layer to apply your brand.'); return; }
    const brand = doc.brand || {};
    if (textBlock(block) || block.menuTable) patch({ color: brand.color || '#7253c9', fontFamily: brand.font || 'Arial, sans-serif' });
    else if (['shape','divider'].includes(block.type)) patch({ fill: brand.color || '#7253c9' });
    else status('Brand colors apply to text and shapes.');
  };
  $('btn-profile').onclick = /** Compute $.onclick. */ event => { event.stopPropagation(); $('download-menu').hidden = true; $('btn-export').setAttribute('aria-expanded', 'false'); const open = $('profile-menu').hidden; $('profile-menu').hidden = !open; $('btn-profile').setAttribute('aria-expanded', String(open)); };
  document.addEventListener('click', /** Handle click for document; run event.target.closest and $. */ event => { if (!event.target.closest('.profile-wrap')) { $('profile-menu').hidden = true; $('btn-profile').setAttribute('aria-expanded', 'false'); } });
  document.addEventListener('keydown', /** Handle keydown for document; run $ and $.setAttribute. */ event => { if (event.key === 'Escape' && !$('profile-menu').hidden) { $('profile-menu').hidden = true; $('btn-profile').setAttribute('aria-expanded', 'false'); $('btn-profile').focus(); } });
  if (token) request('/auth/me').then(/** Decode the response JSON. */ response => response.json()).then(/** Continue the studio workflow after completion. */ result => {
    const user = result.user; if (!user) return;
    $('profile-name').textContent = user.name || user.email || 'Your account';
    $('btn-profile').textContent = (user.name || user.email || '?').trim().split(/\s+/).slice(0, 2).map(/** Select word. */ word => word[0]).join('').toUpperCase();
    if (user.avatar_url) { const image = new Image(); image.alt = ''; image.src = user.avatar_url; $('btn-profile').replaceChildren(image); }
  }).catch(/** Ignore this rejected optional operation. */ () => {});
  window.addEventListener('beforeunload', /** Handle beforeunload for window; run flushActiveText, rememberDraft, and event.preventDefault. */ event => { flushActiveText(); rememberDraft(); if (dirty && draftStorageFailed) { event.preventDefault(); event.returnValue = ''; } });
  /** Save copy. Returns previous. May navigate the current page. */
  async function saveCopy() {
    if (!doc) return;
    const name = ($('doc-title').value || 'Design') + ' · recovered copy';
    const copy = JSON.parse(JSON.stringify(doc));
    const result = await (await request('/files', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'studio', name, data: copy }) })).json();
    const previous = fileId;
    clearTimeout(timer); dirty = false; conflicted = false;
    location.hash = 'file=' + encodeURIComponent(result.file.id);
    await load(result.file.id, { serverOnly: true });
    status('Recovered copy saved. The original file was preserved.');
    return previous;
  }
  /** Replace document. */
  function replaceDocument(next) {
    flushActiveText();
    if (!next || !Array.isArray(next.pages) || !next.pages.length) throw new Error('This backup has no design pages.');
    doc = StudioData.normalizeDocument(JSON.parse(JSON.stringify(next))); doc.product = 'studio';
    pageId = doc.pages[0].id; selected = []; commit(); fit();
  }
  /** Compute recover draft. */
  async function recoverDraft() {
    let draft; try { draft = JSON.parse(localStorage.getItem('studio-draft:' + fileId) || 'null'); } catch (_) {}
    if (!draft || !draft.doc) { status('No local recovery draft for this file.'); return; }
    if (!await MoreDialog.confirm('Restore the local draft? You can undo the restore. If the server version changed, save your work as a copy.')) return;
    conflicted = draft.revision !== revision;
    replaceDocument(draft.doc); $('doc-title').value = draft.name || $('doc-title').value;
    if (conflicted && workbench) workbench.conflict();
  }
  /** Create from workflow. Returns id from result.file. May navigate the current page. */
  async function createFromWorkflow(data,name) {
    if(!token)throw new Error('Sign in from the dashboard to save a campaign.');
    if(dirty&&!await save())throw new Error('Finish saving the current design before creating another.');
    const result=await(await request('/files',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'studio',name:name||'Campaign',data})})).json();
    location.hash='file='+encodeURIComponent(result.file.id);await load(result.file.id,{serverOnly:true});return result.file.id;
  }
  function setStackGap(group, gap) {
    const page = currentPage();
    if (!page?.blocks.includes(group) || !Number.isFinite(gap) ||
        !StudioLayers.canSpaceStack(page, group, page.blocks.filter(layer => layer.parentId === group.id))) return;
    const next = Math.max(0, Math.min(10000, Math.round(gap)));
    if (next === (group.layoutGap ?? 24)) return;
    group.layoutGap = next;
    commit([]);
  }

  function stackSelection() {
    flushActiveText();
    const page = currentPage();
    if (!page || page.editLocked) return;
    const layers = page.blocks.filter(layer => selected.includes(layer.id));
    const supported = layer => {
      const state = StudioLayers.layerState(page, layer);
      return !state.locked && !state.hidden && !layer.parentId && !layer.rotation &&
        !layer.photoLink && !layer.spreadSpan && !layer.clipTo &&
        !page.blocks.some(other => other.clipTo === layer.id) &&
        (StudioEditor.canFitText(layer) || ['image', 'shape'].includes(layer.type));
    };
    if (layers.length < 2 || !layers.every(supported)) {
      status('Select two or more ungrouped text, image, or shape layers to stack.');
      return;
    }
    const group = StudioLayers.createGroupFromBlocks(page, selected, StudioData.createBlock);
    if (!group) return;
    group.layerName = 'Vertical stack';
    group.autoLayout = 'vertical';
    group.layoutGap = 24;
    for (const layer of layers) {
      if (StudioEditor.canFitText(layer)) {
        layer.textHeightMode = 'auto';
        measureAndFit(layer);
      }
    }
    selected = [group.id];
    commit();
  }

  workbench = StudioWorkbench.mount({ document: /** Compute document. Returns doc. */ () => doc, page: currentPage, selection: /** Compute selection. Returns the value selected by the condition. */ () => currentPage() ? currentPage().blocks.filter(/** Check membership in selected. */ block => selected.includes(block.id)) : [], ids: /** Compute ids. Returns the result of selected.slice. */ () => selected.slice(), fileId: /** Compute file id. Returns file id. */ () => fileId, status, request, patch, commit, render, fit, save, stackSelection, previewMarkup, flushActiveText, panel: showPanel, replace: replaceDocument, saveCopy, recoverDraft, create: createFromWorkflow, zoom: /** Compute zoom. Returns zoom. */ () => zoom, setZoom,
    select: /** Select ids and id. */ (ids, id) => { if (id) pageId = id; selected = ids; },
    reloadServer: /** Compute reload server. Returns the result of load. */ () => { rememberDraft(); return load(fileId, { serverOnly: true }); },
  });
  /** Synchronize shell controls. */
  function syncShellControls() {
    const body = document.querySelector('.studio-body');
    const collapsed = body.classList.contains('panel-collapsed') || body.classList.contains('focus-mode');
    $('btn-toggle-panel').setAttribute('aria-expanded', String(!collapsed));
    $('btn-toggle-panel').setAttribute('aria-label', collapsed ? 'Show tool panel' : 'Hide tool panel');
    const propertiesOpen = body.classList.contains('properties-open');
    $('btn-toggle-properties').setAttribute('aria-expanded', String(propertiesOpen));
    $('btn-toggle-properties').setAttribute('aria-label', propertiesOpen ? 'Hide layer settings' : 'Show layer settings');
    const focused = body.classList.contains('focus-mode');
    $('btn-focus-canvas').setAttribute('aria-pressed', String(focused));
    $('btn-focus-canvas').setAttribute('aria-label', focused ? 'Exit focus mode' : 'Enter focus mode');
  }
  $('btn-toggle-panel').onclick = /** Compute $.onclick. */ () => {
    const body = document.querySelector('.studio-body');
    if (body.classList.contains('focus-mode')) { body.classList.remove('focus-mode', 'panel-collapsed'); }
    else body.classList.toggle('panel-collapsed');
    syncShellControls(); requestAnimationFrame(fit);
  };
  $('btn-toggle-properties').onclick = /** Compute $.onclick. */ () => {
    document.querySelector('.studio-body').classList.toggle('properties-open'); syncShellControls();
  };
  $('btn-focus-canvas').onclick = /** Compute $.onclick. */ () => {
    document.querySelector('.studio-body').classList.toggle('focus-mode');
    syncShellControls(); requestAnimationFrame(fit);
  };
  document.querySelectorAll('.studio-sidebar .panel-heading').forEach(/** Update close.className, close.textContent, close.title from document.querySelectorAll. */ heading => {
    const close = document.createElement('button');
    close.className = 'icon-button panel-close'; close.textContent = '×';
    close.setAttribute('aria-label', 'Close tool panel'); close.title = 'Close panel';
    close.onclick = /** Compute close.onclick. */ () => { document.querySelector('.studio-body').classList.add('panel-collapsed'); syncShellControls(); $('btn-toggle-panel').focus(); requestAnimationFrame(fit); };
    heading.appendChild(close);
  });
  // Keep creation tools together and document management at the foot of the rail.
  const rail = document.querySelector('.studio-rail');
  ['templates','text','elements','library','uploads','brand','styles','layers','resize','history'].forEach(/** Apply rail.querySelector and rail.appendChild to this entry. */ tab => {
    const button = rail.querySelector('[data-tab="' + tab + '"]'); if (button) rail.appendChild(button);
  });
  syncShellControls();
  window.addEventListener('pagehide',flushActiveText);
  window.addEventListener('online', /** Handle online for window; run save. */ () => { if (dirty && !conflicted) save(); });
  templates(); render(); loadPublishedTemplates();
  const match = location.hash.match(/file=([^&]+)/); if (match) load(decodeURIComponent(match[1]));
})();
