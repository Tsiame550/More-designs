/* megstudio.js — Magazine editor app */
(function () {
  'use strict';

  const API = (function () {
    const h = window.location.hostname;
    if (h === 'localhost' || h === '127.0.0.1') return 'http://localhost:3001';
    const m = document.querySelector('meta[name="more-api"]');
    return m ? m.content : 'http://localhost:3001';
  })();

  const TOKEN = localStorage.getItem('more_api_token') || '';
  if (!TOKEN) { window.location.href = 'login.html'; return; }

  const SNAP = 8;
  const TEXT_TYPES = ['headline', 'subhead', 'body', 'pullquote', 'caption', 'pagenum', 'masthead', 'byline', 'dateline', 'deck', 'sidebar', 'folio', 'kicker', 'credit'];
  const BLOCK_TYPES = TEXT_TYPES.concat(['image', 'barcode', 'table', 'chart', 'shape', 'divider', 'group']);

  let fileId = null;
  let fileName = 'Untitled magazine';
  let doc = null;
  let shellDoc = null;
  let shellMode = false;
  let currentPageId = null;
  let selectedBlockIds = [];
  let selectedBlockId = null;
  let propsFocus = null; // 'issue' | null — progressive disclosure for page props
  let canvasTool = 'select';
  let snapToGrid = true;
  let showBleed = false;
  let showRulers = true;
  let spacePan = false;
  let shapeDrawTool = null;
  const AUTO_ZOOM = 0.52;
  let zoom = AUTO_ZOOM;
  let saveTimer = null;
  let saving = false;
  let clipboard = null;
  let sidebarTab = 'pages';
  let sidebarSearch = '';
  let activeRailTool = 'select';
  let toolsCategoryFilter = '';
  let pendingPlace = null;
  let propsTab = 'design';
  let showGrid = true;
  let showMargins = true;
  let spreadMode = false;
  let proofMode = false;
  let showComments = true;
  let collabDirty = false;
  let canvasRevision = 1;
  let masterEditId = null;
  let assetsCache = null;
  let stageBinding = null;

  const history = { stack: [], index: -1, max: 80, applying: false };

  const el = {
    title: document.getElementById('doc-title'),
    saveStatus: document.getElementById('save-status'),
    pageList: document.getElementById('page-list'),
    layerList: document.getElementById('layer-list'),
    assetList: document.getElementById('asset-list'),
    pageStage: document.getElementById('page-stage'),
    zoomShell: document.getElementById('zoom-shell'),
    canvasScroll: document.getElementById('canvas-scroll'),
    canvasViewport: document.getElementById('canvas-viewport'),
    rulerH: document.getElementById('ruler-h'),
    rulerV: document.getElementById('ruler-v'),
    props: document.getElementById('props-body'),
    propsTabs: document.getElementById('props-tabs'),
    zoomLabel: document.getElementById('zoom-label'),
    btnUndo: document.getElementById('btn-undo'),
    btnRedo: document.getElementById('btn-redo'),
    formatSelect: document.getElementById('format-select'),
    themeSelect: document.getElementById('theme-select'),
    imageUpload: document.getElementById('image-upload'),
    jsonImport: document.getElementById('json-import'),
    textToolbar: document.getElementById('text-toolbar'),
    presetSelect: document.getElementById('preset-select'),
  };

  const SPREAD_GAP = 18; // matches .spread-spine width between facing pages

  function getStageNaturalSize() {
    const pages = spreadMode && !masterEditId ? spreadPages() : [canvasPage()].filter(Boolean);
    if (!pages.length) return { w: 0, h: 0 };
    const page = pages[0];
    if (spreadMode && pages.length > 1) {
      return { w: page.width * pages.length + SPREAD_GAP * (pages.length - 1), h: page.height };
    }
    return { w: page.width, h: page.height };
  }

  function syncZoomShell() {
    if (!el.zoomShell || !el.pageStage) return;
    let w = el.pageStage.offsetWidth;
    let h = el.pageStage.offsetHeight;
    if (!w || !h) {
      const size = getStageNaturalSize();
      w = size.w;
      h = size.h;
    }
    el.zoomShell.style.width = Math.round(w * zoom) + 'px';
    el.zoomShell.style.height = Math.round(h * zoom) + 'px';
  }

  function centerStageInView() {
    const scroll = el.canvasScroll;
    if (!scroll) return;
    requestAnimationFrame(function () {
      const maxLeft = scroll.scrollWidth - scroll.clientWidth;
      const maxTop = scroll.scrollHeight - scroll.clientHeight;
      scroll.scrollLeft = Math.max(0, maxLeft / 2);
      scroll.scrollTop = Math.max(0, maxTop / 2);
    });
  }

  function setZoomLevel(nextZoom, anchor) {
    const scroll = el.canvasScroll;
    const shell = el.zoomShell;
    const clamped = Math.min(2, Math.max(0.15, nextZoom));
    const oldZoom = zoom;
    if (Math.abs(clamped - oldZoom) < 0.0001) return;

    let docX = 0;
    let docY = 0;
    let anchorX = 0;
    let anchorY = 0;
    if (scroll && shell && oldZoom > 0) {
      const scrollRect = scroll.getBoundingClientRect();
      const shellRect = shell.getBoundingClientRect();
      anchorX = anchor ? anchor.x : scrollRect.left + scrollRect.width / 2;
      anchorY = anchor ? anchor.y : scrollRect.top + scrollRect.height / 2;
      docX = (anchorX - shellRect.left) / oldZoom;
      docY = (anchorY - shellRect.top) / oldZoom;
    }

    zoom = clamped;
    renderCanvas();

    if (!scroll || !shell) return;

    requestAnimationFrame(function () {
      const scrollRect = scroll.getBoundingClientRect();
      const shellRect = shell.getBoundingClientRect();
      const ax = anchor ? anchor.x : scrollRect.left + scrollRect.width / 2;
      const ay = anchor ? anchor.y : scrollRect.top + scrollRect.height / 2;
      scroll.scrollLeft += shellRect.left - (ax - docX * zoom);
      scroll.scrollTop += shellRect.top - (ay - docY * zoom);
    });
  }

  function propQ(sel) {
    return el.props ? el.props.querySelector(sel) : null;
  }

  function setPropsTab(tab) {
    propsTab = tab;
    if (!el.propsTabs) return;
    el.propsTabs.querySelectorAll('.props-tab').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.propsTab === tab);
    });
    el.props.querySelectorAll('.props-pane').forEach(function (pane) {
      pane.classList.toggle('hidden', pane.dataset.propsPane !== tab);
    });
  }

  function updatePropsTabState(isText) {
    if (!el.propsTabs) return;
    const textTab = el.propsTabs.querySelector('[data-props-tab="text"]');
    if (textTab) textTab.classList.toggle('disabled', !isText);
    if (!isText && propsTab === 'text') setPropsTab('design');
  }

  function updateToolModeLabel() {
    const node = document.getElementById('tool-mode-label');
    if (!node) return;
    if (pendingPlace) {
      node.textContent = 'Place ' + pendingPlace;
      return;
    }
    if (shapeDrawTool) {
      node.textContent = 'Draw ' + shapeDrawTool;
      return;
    }
    if (canvasTool === 'hand') {
      node.textContent = 'Hand';
      return;
    }
    node.textContent = 'Select';
  }

  function updatePlaceCursor() {
    if (el.canvasScroll) {
      el.canvasScroll.classList.toggle('place-mode', !!pendingPlace);
    }
    updateToolModeLabel();
  }

  function clearPlaceMode() {
    pendingPlace = null;
    updatePlaceCursor();
  }

  function setPlaceBlock(type) {
    pendingPlace = type || null;
    setShapeTool(null);
    setCanvasTool('select');
    if (type && TEXT_TYPES.indexOf(type) >= 0) activeRailTool = 'text';
    else if (type === 'image' || type === 'frame') activeRailTool = type;
    else if (type === 'chart') activeRailTool = 'chart';
    else activeRailTool = type ? 'place-' + type : 'select';
    syncToolButtons();
    updatePlaceCursor();
    if (pendingPlace === 'chart') {
      setSaveStatus('', 'Click on the page to place chart');
    } else if (pendingPlace) {
      setSaveStatus('', 'Click on the page to place ' + pendingPlace.replace(/-/g, ' '));
    }
  }

  function initPropsTabs() {
    if (!el.propsTabs) return;
    el.propsTabs.querySelectorAll('.props-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!btn.classList.contains('disabled')) setPropsTab(btn.dataset.propsTab);
      });
    });
  }

  function openShipPublishDesk() {
    if (window.MegstudioPublishDesk) {
      MegstudioPublishDesk.openPublishDesk(toolContext());
      return;
    }
    guardedExport(createReaderShare, 'Publish web edition');
  }

  function initExportMenu() {
    const wrap = document.querySelector('.export-wrap');
    const publishBtn = document.getElementById('btn-publish');
    const caretBtn = document.getElementById('btn-export');
    const menu = document.getElementById('export-menu');
    if (!wrap || !menu) return;

    function closeExportMenu() {
      wrap.classList.remove('open');
      if (caretBtn) caretBtn.setAttribute('aria-expanded', 'false');
    }

    if (publishBtn) {
      publishBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        closeExportMenu();
        openShipPublishDesk();
      });
    }

    if (caretBtn) {
      caretBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        const open = !wrap.classList.contains('open');
        closeAllMenus();
        if (open) {
          wrap.classList.add('open');
          caretBtn.setAttribute('aria-expanded', 'true');
        } else {
          closeExportMenu();
        }
      });
    }

    menu.querySelectorAll('[data-export]').forEach(function (item) {
      item.addEventListener('click', function (e) {
        e.stopPropagation();
        closeExportMenu();
        const kind = item.dataset.export;
        if (kind === 'pdf') guardedExport(function () { document.getElementById('btn-export-pdf').click(); }, 'PDF export');
        else if (kind === 'pdfx') guardedExport(function () { downloadPdfx('1a'); }, 'PDF/X-intent');
        else if (kind === 'rip-package') guardedExport(downloadRipPackage, 'RIP package');
        else if (kind === 'press-package') guardedExport(downloadPressPackage, 'Press package');
        else if (kind === 'print-proof') guardedExport(shipPrintProof, 'Print proof');
        else if (kind === 'print-pdf') guardedExport(function () { document.getElementById('btn-export-print-pdf').click(); }, 'Print PDF');
        else if (kind === 'server-pdf') guardedExport(downloadServerPdf, 'Server PDF');
        else if (kind === 'server-pdf-2up') guardedExport(function () { downloadServerPrintPdf({ impose: '2up', marks: true }); }, 'Server PDF (2-up)');
        else if (kind === 'server-pdf-booklet') guardedExport(function () { downloadServerPrintPdf({ impose: 'booklet', marks: true }); }, 'Server PDF (booklet)');
        else if (kind === 'html') guardedExport(function () { document.getElementById('btn-export-html').click(); }, 'HTML export');
        else if (kind === 'json') exportJson();
        else if (kind === 'epub') guardedExport(function () {
          if (window.MegstudioEpub) MegstudioEpub.downloadEpub(doc, fileName);
        }, 'EPUB export');
        else if (kind === 'print') guardedExport(function () {
          if (window.MegstudioExport) MegstudioExport.printAll(doc, fileName);
        }, 'Print');
        else if (kind === 'site-zip') guardedExport(async function () {
          if (!window.MegstudioPublishDesk || !fileId) throw new Error('Save the magazine first');
          const blob = await MegstudioPublishDesk.fetchEditionSiteZip(toolContext());
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = (fileName || 'edition').replace(/[^\w\-]+/g, '-') + '-site.zip';
          a.click();
          URL.revokeObjectURL(a.href);
        }, 'Site ZIP');
        else if (kind === 'publish-package') guardedExport(runPublishPackage, 'Publish package');
        else if (kind === 'publish-reader') openShipPublishDesk();
      });
    });

    document.addEventListener('click', async function (e) {
      if (e.target.closest('.export-wrap')) return;
      closeExportMenu();
    });
  }

  function propsPane(id, html) {
    return '<div class="props-pane' + (propsTab === id ? '' : ' hidden') + '" data-props-pane="' + id + '">' + html + '</div>';
  }

  function runMagazineTool(toolId) {
    if (!window.MegstudioTools) return false;
    const tool = MegstudioTools.TOOLS.find(function (t) { return t.id === toolId; });
    if (!tool || !tool.run) {
      setSaveStatus('', 'That tool is not available');
      return false;
    }
    try {
      const result = tool.run(toolContext());
      if (result && typeof result.then === 'function') {
        result.catch(function (err) {
          setSaveStatus('', (err && err.message) || 'Tool failed');
        });
      }
    } catch (err) {
      setSaveStatus('', (err && err.message) || 'Tool failed');
    }
    return true;
  }

  function inspectPrompt(label, def, opts) {
    if (window.MegstudioInspect && MegstudioInspect.prompt) {
      return MegstudioInspect.prompt(label, def, opts);
    }
    if (window.MoreDialog) return MoreDialog.prompt(label, def != null ? def : '', opts);
    return Promise.resolve(def != null ? String(def) : '');
  }

  function inspectCopy(label, value) {
    if (window.MegstudioInspect && MegstudioInspect.copy) {
      return MegstudioInspect.copy(label, value);
    }
    if (window.MoreDialog) return MoreDialog.prompt(label, value, { copy: true });
    return Promise.resolve(value);
  }

  function insertChartAt(x, y) {
    const page = blocksPage();
    if (!page || !window.MegstudioDataviz) return;
    pushHistory();
    const nb = MegstudioDataviz.createChartBlock({ x: x, y: y, zIndex: MegstudioData.nextZIndex(page) });
    page.blocks.push(nb);
    setSelection(nb.id);
    commitChange();
    setSaveStatus('', 'Chart placed');
  }

  function insertTableAt(x, y) {
    const page = blocksPage();
    if (!page) return;
    pushHistory();
    const nb = (window.MegstudioDataviz ? MegstudioDataviz : MegstudioPrint).createTableBlock({ x: x, y: y, zIndex: MegstudioData.nextZIndex(page) });
    page.blocks.push(nb);
    setSelection(nb.id);
    commitChange();
    setSaveStatus('', 'Table placed');
  }

  function esc(s) {
    return MegstudioEditor.esc(s);
  }

  function cloneDoc(d) {
    return JSON.parse(JSON.stringify(d));
  }

  function setSelection(ids) {
    if (ids == null) selectedBlockIds = [];
    else if (Array.isArray(ids)) selectedBlockIds = ids.slice();
    else selectedBlockIds = [ids];
    selectedBlockId = selectedBlockIds[0] || null;
    if (selectedBlockId) propsFocus = null;
    syncChromeContext();
    if (sidebarTab === 'tools') renderToolsPanel();
  }

  function syncChromeContext() {
    const align = document.getElementById('subbar-align');
    if (align) {
      if (selectedBlockIds.length) align.removeAttribute('hidden');
      else align.setAttribute('hidden', '');
    }
  }

  function propsDetails(title, bodyHtml, open, id) {
    return '<details class="props-details"' + (id ? ' id="' + id + '"' : '') + (open ? ' open' : '') + '>' +
      '<summary>' + esc(title) + '</summary>' +
      '<div class="props-details-body">' + bodyHtml + '</div></details>';
  }

  function toggleInSelection(id) {
    const i = selectedBlockIds.indexOf(id);
    if (i >= 0) selectedBlockIds.splice(i, 1);
    else selectedBlockIds.push(id);
    selectedBlockId = selectedBlockIds[0] || null;
  }

  function selectedBlocks() {
    const page = blocksPage();
    if (!page) return [];
    return selectedBlockIds.map(function (id) {
      return page.blocks.find(function (b) { return b.id === id; });
    }).filter(Boolean);
  }

  function groupSelection() {
    const page = blocksPage();
    if (!page || selectedBlockIds.length < 2) {
      setSaveStatus('', 'Select 2+ blocks to group');
      return;
    }
    pushHistory();
    const groupId = MegstudioData.groupBlocks(page, selectedBlockIds);
    if (!groupId) { setSaveStatus('', 'Select 2+ unlocked blocks to group'); return; }
    setSelection(groupId);
    commitChange();
    setSaveStatus('', 'Group created');
  }

  function ungroupSelection() {
    const page = blocksPage();
    if (!page || !selectedBlockIds.length) return;
    pushHistory();
    const released = MegstudioData.ungroupBlocks(page, selectedBlockIds);
    setSelection(released);
    commitChange();
    setSaveStatus('', 'Ungrouped');
  }

  function updateRulers(page) {
    if (!showRulers || !page || !el.rulerH || !el.rulerV) return;
    const step = 100;
    let hTicks = '';
    let vTicks = '';
    for (let x = 0; x <= page.width; x += step) {
      hTicks += '<span class="ruler-tick" style="left:' + x + 'px">' + x + '</span>';
    }
    for (let y = 0; y <= page.height; y += step) {
      vTicks += '<span class="ruler-tick" style="top:' + y + 'px">' + y + '</span>';
    }
    el.rulerH.innerHTML = hTicks;
    el.rulerV.innerHTML = vTicks;
    el.rulerH.style.width = page.width + 'px';
    el.rulerV.style.height = page.height + 'px';
    if (el.canvasViewport) el.canvasViewport.classList.toggle('rulers-on', true);
  }

  function updateCanvasCursor() {
    if (!el.canvasScroll) return;
    const pan = canvasTool === 'hand' || spacePan;
    el.canvasScroll.classList.toggle('pan-mode', pan);
    el.canvasScroll.classList.toggle('pan-active', pan && spacePan);
    el.canvasScroll.classList.toggle('shape-draw-mode', !!shapeDrawTool);
  }

  function currentPage() {
    return doc && doc.pages.find(function (p) { return p.id === currentPageId; });
  }

  function canvasPage() {
    if (masterEditId && doc) {
      const master = MegstudioData.getMaster(doc, masterEditId);
      const ref = currentPage() || doc.pages[0];
      if (!master || !ref) return null;
      return {
        id: 'master-edit-' + masterEditId,
        name: master.name,
        width: ref.width,
        height: ref.height,
        background: '#eef2ff',
        margin: ref.margin || 56,
        blocks: master.blocks,
        _masterEdit: true,
      };
    }
    return currentPage();
  }

  function blocksPage() {
    if (masterEditId && doc) return MegstudioData.getMaster(doc, masterEditId);
    return currentPage();
  }

  function enterMasterEdit(masterId) {
    if (!MegstudioData.getMaster(doc, masterId)) return;
    masterEditId = masterId;
    setSelection(null);
    spreadMode = false;
    syncSpreadChrome();
    renderAll();
  }

  function exitMasterEdit() {
    masterEditId = null;
    renderAll();
  }

  function updateMasterBanner() {
    const banner = document.getElementById('master-edit-banner');
    const nameEl = document.getElementById('master-edit-name');
    const metaEl = document.getElementById('master-edit-meta');
    if (!banner) return;
    if (masterEditId && doc) {
      const m = MegstudioData.getMaster(doc, masterEditId);
      banner.classList.remove('hidden');
      if (nameEl && m) nameEl.textContent = m.name;
      if (metaEl) {
        const n = MegstudioData.pagesUsingMaster ? MegstudioData.pagesUsingMaster(doc, masterEditId).length : 0;
        metaEl.textContent = n ? ('· used on ' + n + ' page' + (n === 1 ? '' : 's')) : '· not applied yet';
      }
    } else {
      banner.classList.add('hidden');
    }
  }

  function selectedBlock() {
    const page = blocksPage();
    if (!page || !selectedBlockId) return null;
    return page.blocks.find(function (b) { return b.id === selectedBlockId; });
  }

  function pageIndex(id) {
    return doc.pages.findIndex(function (p) { return p.id === id; });
  }

  function setSaveStatus(state, msg) {
    el.saveStatus.textContent = msg || (state === 'saving' ? 'Saving…' : state === 'error' ? 'Save failed' : 'Saved');
    el.saveStatus.className = 'save-status' + (state ? ' ' + state : '');
  }

  function updateHistoryButtons() {
    if (el.btnUndo) el.btnUndo.disabled = history.index <= 0;
    if (el.btnRedo) el.btnRedo.disabled = history.index >= history.stack.length - 1;
  }

  function resetHistory() {
    history.stack = [JSON.stringify(doc)];
    history.index = 0;
    updateHistoryButtons();
  }

  function pushHistory() {
    if (history.applying || !doc) return;
    const snap = JSON.stringify(doc);
    if (history.index >= 0 && history.stack[history.index] === snap) return;
    history.stack = history.stack.slice(0, history.index + 1);
    history.stack.push(snap);
    if (history.stack.length > history.max) history.stack.shift();
    else history.index++;
    updateHistoryButtons();
  }

  function applyHistory() {
    history.applying = true;
    doc = cloneDoc(JSON.parse(history.stack[history.index]));
    MegstudioData.normalizeDocument(doc);
    if (!doc.pages.some(function (p) { return p.id === currentPageId; })) {
      currentPageId = doc.pages[0] && doc.pages[0].id;
    }
    const page = currentPage();
    setSelection(page ? selectedBlockIds.filter(function (id) {
      return page.blocks.some(function (b) { return b.id === id; });
    }) : null);
    syncSelectors();
    renderAll();
    scheduleSave();
    updateHistoryButtons();
    history.applying = false;
  }

  function undo() { if (history.index <= 0) return; history.index--; applyHistory(); }
  function redo() { if (history.index >= history.stack.length - 1) return; history.index++; applyHistory(); }

  function commitChange(recordHistory) {
    if (window.MegstudioLayers && doc) {
      (doc.pages || []).concat(doc.masters || []).forEach(MegstudioLayers.syncGroupBounds);
    }
    if (recordHistory !== false) pushHistory();
    collabDirty = true;
    if (window.MegstudioEditorial) MegstudioEditorial.syncArticleStatsBadges(doc);
    renderAll();
    scheduleSave();
  }

  function scheduleSave() {
    if (window.MegstudioDraft && fileId && doc) {
      MegstudioDraft.cacheDraft(fileId, doc, fileName);
    }
    clearTimeout(saveTimer);
    setSaveStatus('saving');
    saveTimer = setTimeout(save, 1200);
  }

  function isFlowmapShell() {
    return shellMode && shellDoc && shellDoc.product === 'flowmap';
  }

  async function save() {
    if (!fileId || !doc || saving) return;
    saving = true;
    setSaveStatus('saving');
    try {
      if (window.MegstudioBrand && MegstudioBrand.normalizeBrandDoc) {
        MegstudioBrand.normalizeBrandDoc(doc);
      }
      let thumbnail = null;
      if (window.MegstudioThumb && doc.pages && doc.pages[0]) {
        thumbnail = await MegstudioThumb.capturePageThumb(doc, doc.pages[0]);
      }
      if (isFlowmapShell()) shellDoc.canvas = doc;
      const saveData = isFlowmapShell() ? shellDoc : doc;
      const payload = { data: saveData, name: fileName, revision: canvasRevision };
      if (thumbnail) payload.thumbnail = thumbnail;
      const r = await fetch(API + '/files/' + fileId, {
        method: 'PUT',
        headers: {
          Authorization: 'Bearer ' + TOKEN,
          'Content-Type': 'application/json',
          'X-Canvas-Revision': String(canvasRevision),
        },
        body: JSON.stringify(payload),
      });
      if (r.status === 409) {
        const conflict = await r.json().catch(async function () { return {}; });
        setSaveStatus('error', 'Edit conflict — reload to sync');
        if (conflict.server_data && await MoreDialog.confirm('Someone else saved changes. Reload their version now?')) {
          if (isFlowmapShell() && conflict.server_data.canvas) {
            shellDoc = conflict.server_data;
            doc = MegstudioData.normalizeDocument(conflict.server_data.canvas);
          } else {
            doc = MegstudioData.normalizeDocument(conflict.server_data);
          }
          canvasRevision = conflict.revision || canvasRevision;
          renderAll();
        }
        return;
      }
      if (!r.ok) throw new Error('save failed');
      const saved = await r.json().catch(function () { return {}; });
      if (saved.revision) canvasRevision = saved.revision;
      else if (saved.file && saved.file.revision) canvasRevision = saved.file.revision;
      setSaveStatus('');
      collabDirty = false;
      if (window.MegstudioDraft) MegstudioDraft.clearCachedDraft(fileId);
      if (window.MegstudioCollab) MegstudioCollab.broadcast(doc);
    } catch (_) {
      setSaveStatus('error');
    } finally {
      saving = false;
    }
  }

  async function uploadImage(file) {
    const fd = new FormData();
    fd.append('file', file);
    const r = await fetch(API + '/assets', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + TOKEN },
      body: fd,
    });
    if (!r.ok) {
      const err = await r.json().catch(function () { return {}; });
      throw new Error(err.error || 'Upload failed');
    }
    const d = await r.json();
    assetsCache = null;
    if (d.asset && d.asset.id && window.moreSpine && moreSpine.recordAsset) {
      moreSpine.recordAsset(d.asset.id);
    }
    return d.asset || null;
  }

  async function fetchAssets() {
    if (assetsCache) return assetsCache;
    const r = await fetch(API + '/assets?type=image', { headers: { Authorization: 'Bearer ' + TOKEN } });
    if (!r.ok) throw new Error('Couldn’t load images');
    const d = await r.json();
    assetsCache = d.assets || [];
    return assetsCache;
  }

  function spineRecordAssetFromUrl(url) {
    if (!url || !window.moreSpine) return;
    const match = (assetsCache || []).find(function (a) { return a && a.url === url; });
    if (match && match.id && moreSpine.recordAsset) moreSpine.recordAsset(match.id);
    else if (moreSpine.findCloudAssetByUrl) {
      moreSpine.listCloudAssets().then(function () {
        const a = moreSpine.findCloudAssetByUrl(url);
        if (a && a.id && moreSpine.recordAsset) moreSpine.recordAsset(a.id);
      }).catch(async function () {});
    }
  }

  function applyRemoteDoc(remoteDoc) {
    doc = MegstudioData.normalizeDocument(remoteDoc);
    if (window.MegstudioTypography) MegstudioTypography.injectCustomFonts(doc);
    if (window.MegstudioPrint) MegstudioPrint.applyCanvasPrintModes(doc);
    collabDirty = false;
    renderAll();
  }

  function findBlockAnywhere(id) {
    if (!doc || !id) return null;
    const pages = (doc.pages || []).concat(doc.masters || []);
    for (let i = 0; i < pages.length; i++) {
      const blocks = pages[i].blocks || [];
      for (let j = 0; j < blocks.length; j++) {
        if (blocks[j] && blocks[j].id === id) return blocks[j];
      }
    }
    return null;
  }

  function applyPhotoLabResult() {
    if (!window.PhotoLabHandoff || !doc || !fileId) return;
    const result = PhotoLabHandoff.peekResult();
    if (!result || result.returnTo !== 'megstudio' || result.returnFile !== fileId || !result.src) return;
    const block = findBlockAnywhere(result.returnTarget);
    if (!block || block.type !== 'image') return;
    PhotoLabHandoff.clearResult();
    block.src = result.poster || result.src;
    if (result.photoFile) block.photolabFile = result.photoFile;
    if (result.poster) block.poster = result.poster;
    commitChange();
    setSaveStatus('', 'Photo updated');
  }

  async function editBlockInPhotoLab(block) {
    if (!block || !block.src || !fileId || !window.PhotoLabHandoff) return;
    try {
      await save();
      const originalSrc = block.src;
      await PhotoLabHandoff.open({
        embedded: true,
        onApply: function (result) {
          const current = findBlockAnywhere(block.id);
          if (!current || current.src !== originalSrc) throw new Error('The image changed while PhotoLab was open. Reopen it to edit the current image.');
          const page = blocksPage();
          if (window.MegstudioLayers && MegstudioLayers.layerState(page, current).locked) throw new Error('Unlock the image before applying edits.');
          current.src = result.poster || result.src;
          current.photolabFile = result.photoFile;
          current.crop = null;
          commitChange();
          setSaveStatus('', 'Photo updated');
        },
        src: block.src,
        fileId: block.photolabFile || '',
        name: block.layerName || fileName || 'Photo',
        returnTo: 'megstudio',
        returnFile: fileId,
        returnTarget: block.id,
        returnHref: 'megstudio.html#file=' + encodeURIComponent(fileId),
      });
    } catch (err) {
      setSaveStatus('error', (err && err.message) || 'Could not open PhotoLab');
    }
  }

  async function loadFile(id) {
    const r = await fetch(API + '/files/' + id, { headers: { Authorization: 'Bearer ' + TOKEN } });
    if (r.status === 401) throw new Error('Session expired — please sign in again.');
    if (r.status === 403) throw new Error('You do not have access to this magazine.');
    if (r.status === 404) throw new Error('Magazine not found — it may have been deleted.');
    if (!r.ok) throw new Error('Could not load magazine (HTTP ' + r.status + ').');
    const d = await r.json();
    const file = d.file || {};
    let raw = file.data;
    const kind = file.kind || '';
    shellDoc = null;
    shellMode = false;

    if (raw && raw.product === 'flowmap') {
      shellDoc = raw;
      shellMode = true;
      if (!raw.canvas) {
        raw.canvas = MegstudioData.createDocument('feature');
        shellDoc.canvas = raw.canvas;
      }
      raw = raw.canvas;
    } else if (!raw || raw.product !== 'megstudio') {
      if (kind === 'megstudio' || kind === 'flowmap') {
        raw = MegstudioData.createDocument('feature');
      } else {
        throw new Error('This file is not a Megstudio magazine.');
      }
    }
    fileId = id;
    fileName = file.name || 'Untitled magazine';
    if (window.moreSpine && moreSpine.rememberProject) moreSpine.rememberProject(fileId, 'megstudio');
    canvasRevision = file.revision || 1;
    let serverDoc = MegstudioData.normalizeDocument(raw);
    if (!serverDoc || serverDoc.product !== 'megstudio') throw new Error('Invalid magazine data.');
    if (!serverDoc.pages || !serverDoc.pages.length) {
      serverDoc.pages = [MegstudioData.createPage('Page 1')];
    }
    if (window.MegstudioDraft && MegstudioDraft.hasPendingDraft(id, file.updated_at)) {
      const cached = MegstudioDraft.loadCachedDraft(id);
      const when = cached && cached.savedAt ? cached.savedAt.replace('T', ' ').slice(0, 16) : 'recently';
      if (cached && await MoreDialog.confirm('Restore local draft from ' + when + '? (Cancel loads the saved server version)')) {
        doc = MegstudioData.normalizeDocument(cached.doc);
        fileName = cached.fileName || fileName;
      } else {
        MegstudioDraft.clearCachedDraft(id);
        doc = serverDoc;
      }
    } else {
      doc = serverDoc;
    }
    if (window.MegstudioTypography) MegstudioTypography.injectCustomFonts(doc);
    if (window.MegstudioPrint) MegstudioPrint.applyCanvasPrintModes(doc);
    currentPageId = doc.pages[0].id;
    if (el.title) el.title.value = fileName;
    afterStructureChange();
    syncSelectors();
    initStageBinding();
    renderAll();
    applyPhotoLabResult();
    syncModeSelector();
    resetHistory();
    if (window.MegstudioBrand && MegstudioBrand.hydrateOnOpen) {
      MegstudioBrand.hydrateOnOpen(doc).then(function (applied) {
        const next = applied
          ? Promise.resolve(true)
          : (MegstudioBrand.applyWorkspaceDefaultIfNeeded
            ? MegstudioBrand.applyWorkspaceDefaultIfNeeded(doc)
            : Promise.resolve(false));
        return next.then(function (did) {
          if (applied || did) {
            if (window.MegstudioTypography) MegstudioTypography.injectCustomFonts(doc);
            renderAll();
          }
        });
      }).catch(function () {});
    }
    if (window.MegstudioCollab) {
      MegstudioCollab.connect(id, function (remoteDoc) {
        if (window.MegstudioWorkflow && MegstudioWorkflow.shouldDeferRemote(doc, remoteDoc, collabDirty)) {
          MegstudioWorkflow.queueRemoteDoc(remoteDoc);
          MegstudioWorkflow.bindCollabBanner({
            review: function () {
              const pending = MegstudioWorkflow.peekRemoteDoc();
              MegstudioWorkflow.openCollabReviewModal(doc, pending, function () {
                applyRemoteDoc(pending);
                MegstudioWorkflow.clearRemoteDoc();
                setSaveStatus('', 'Collaborator version applied');
              }, function () {
                MegstudioWorkflow.clearRemoteDoc();
              });
            },
            accept: function () {
              applyRemoteDoc(MegstudioWorkflow.peekRemoteDoc());
              MegstudioWorkflow.clearRemoteDoc();
              setSaveStatus('', 'Collaborator version applied');
            },
            dismiss: function () {
              MegstudioWorkflow.clearRemoteDoc();
            },
          });
          setSaveStatus('', 'Collaborator update pending');
          return;
        }
        applyRemoteDoc(remoteDoc);
        setSaveStatus('', 'Updated by collaborator');
      });
    }
    applyPendingLibraryInsert();
    try { showOnboardingIfNeeded(); } catch (wizErr) { console.warn('[megstudio] onboarding wizard:', wizErr); }
    const commentsMenu = document.getElementById('menu-show-comments');
    if (commentsMenu) commentsMenu.classList.toggle('checked', showComments);
  }

  function applyPendingLibraryInsert() {
    try {
      const imgRaw = sessionStorage.getItem('more_meg_insert');
      if (imgRaw) {
        sessionStorage.removeItem('more_meg_insert');
        const data = JSON.parse(imgRaw);
        if (data.url) insertImageFromUrl(data.url, data.credit);
      }
      const blockRaw = sessionStorage.getItem('more_meg_block');
      if (blockRaw) {
        sessionStorage.removeItem('more_meg_block');
        const block = JSON.parse(blockRaw);
        const page = currentPage();
        if (page && block) {
          const nb = MegstudioData.cloneBlock(block);
          nb.zIndex = MegstudioData.nextZIndex(page);
          page.blocks.push(nb);
          selectedBlockId = nb.id;
          commitChange();
        }
      }
    } catch (_) { /* ignore */ }
  }

  function syncSelectors() {
    if (el.formatSelect && doc) el.formatSelect.value = doc.format || 'letter';
    if (el.themeSelect && doc) el.themeSelect.value = doc.theme || 'classic';
    syncMenuChecks();
  }

  function updatePageNav() {
    const label = document.getElementById('page-nav-label');
    if (!label || !doc || !doc.pages) return;
    const idx = pageIndex(currentPageId);
    if (MegstudioData.formatSpreadNavLabel) {
      label.textContent = MegstudioData.formatSpreadNavLabel(doc, currentPageId, spreadMode && !masterEditId);
    } else {
      label.textContent = 'Page ' + (idx + 1) + ' of ' + doc.pages.length;
    }
    const prev = document.getElementById('btn-page-prev');
    const next = document.getElementById('btn-page-next');
    if (spreadMode && !masterEditId) {
      const pair = MegstudioData.getSpreadPair(doc, currentPageId);
      const leftIdx = pair.length ? pageIndex(pair[0].id) : idx;
      const rightIdx = pair.length ? pageIndex(pair[pair.length - 1].id) : idx;
      if (prev) prev.disabled = leftIdx <= 0;
      if (next) next.disabled = rightIdx >= doc.pages.length - 1;
    } else {
      if (prev) prev.disabled = idx <= 0;
      if (next) next.disabled = idx >= doc.pages.length - 1;
    }
  }

  function goToPage(delta) {
    if (!doc) return;
    let target = null;
    if (spreadMode && !masterEditId) {
      const pair = MegstudioData.getSpreadPair(doc, currentPageId);
      if (pair.length) {
        const edge = delta > 0 ? pair[pair.length - 1] : pair[0];
        const ei = pageIndex(edge.id);
        target = doc.pages[ei + delta] || null;
      }
    }
    if (!target) {
      const idx = pageIndex(currentPageId);
      target = doc.pages[idx + delta];
    }
    if (!target) return;
    currentPageId = target.id;
    setSelection(null);
    renderAll();
  }

  function menuDropdownFor(wrap) {
    if (!wrap) return null;
    return wrap._menuDropdown || wrap.querySelector('.menu-dropdown');
  }

  function restoreMenuDropdown(wrap) {
    const dd = menuDropdownFor(wrap);
    if (!dd) return;
    dd.classList.remove('is-fixed', 'meg-menu-open');
    dd.style.top = '';
    dd.style.left = '';
    dd.style.minWidth = '';
    dd.style.maxHeight = '';
    if (dd.parentNode !== wrap) {
      const trigger = wrap.querySelector('.menu-trigger');
      if (trigger && trigger.nextSibling) wrap.insertBefore(dd, trigger.nextSibling);
      else wrap.appendChild(dd);
    }
    wrap._menuDropdown = null;
  }

  function closeAllMenus() {
    document.querySelectorAll('.menu-wrap.open').forEach(function (w) {
      w.classList.remove('open');
      restoreMenuDropdown(w);
    });
    // Orphan portaled menus (safety)
    document.querySelectorAll('.menu-dropdown.meg-menu-open').forEach(function (dd) {
      dd.classList.remove('is-fixed', 'meg-menu-open');
      dd.style.top = '';
      dd.style.left = '';
      dd.style.minWidth = '';
      dd.style.maxHeight = '';
    });
    const ship = document.querySelector('.export-wrap.open');
    if (ship) {
      ship.classList.remove('open');
      const caret = document.getElementById('btn-export');
      if (caret) caret.setAttribute('aria-expanded', 'false');
    }
  }

  function positionOpenMenu(wrap) {
    if (!wrap) return;
    const trigger = wrap.querySelector('.menu-trigger');
    const dd = menuDropdownFor(wrap) || wrap.querySelector('.menu-dropdown');
    if (!trigger || !dd) return;
    wrap._menuDropdown = dd;
    // Portal to body so chrome overflow/stacking cannot clip the panel
    if (dd.parentNode !== document.body) document.body.appendChild(dd);
    const rect = trigger.getBoundingClientRect();
    dd.classList.add('is-fixed', 'meg-menu-open');
    dd.style.minWidth = Math.max(168, Math.ceil(rect.width)) + 'px';
    dd.style.maxHeight = Math.min(window.innerHeight - 16, 520) + 'px';
    let top = rect.bottom + 4;
    let left = rect.left;
    dd.style.top = top + 'px';
    dd.style.left = left + 'px';
    requestAnimationFrame(function () {
      if (!dd.classList.contains('meg-menu-open')) return;
      const box = dd.getBoundingClientRect();
      if (left + box.width > window.innerWidth - 8) {
        left = Math.max(8, window.innerWidth - box.width - 8);
      }
      if (top + box.height > window.innerHeight - 8) {
        top = Math.max(8, rect.top - box.height - 4);
      }
      dd.style.top = top + 'px';
      dd.style.left = left + 'px';
    });
  }

  function syncMenuChecks() {
    document.querySelectorAll('.menu-item.menu-check[data-check]').forEach(function (item) {
      const btn = document.getElementById(item.dataset.check);
      item.classList.toggle('checked', !!(btn && btn.classList.contains('active')));
    });
  }

  function syncToolButtons() {
    document.querySelectorAll('[data-rail-tool]').forEach(function (btn) {
      const id = btn.dataset.railTool;
      let on = false;
      if (id === 'select') on = !shapeDrawTool && canvasTool === 'select' && activeRailTool === 'select';
      else if (id === 'hand') on = !shapeDrawTool && canvasTool === 'hand' && activeRailTool === 'hand';
      else if (id === 'shape') on = !!shapeDrawTool || activeRailTool === 'shape';
      else if (id === 'text') on = !!pendingPlace && TEXT_TYPES.indexOf(pendingPlace) >= 0;
      else if (id === 'insert') on = pendingPlace === 'image' || pendingPlace === 'frame' || pendingPlace === 'table' || pendingPlace === 'chart';
      btn.classList.toggle('active', on);
      btn.classList.remove('panel-active');
    });
    document.querySelectorAll('[data-rail-shape]').forEach(function (btn) {
      const on = shapeDrawTool === btn.dataset.railShape;
      btn.classList.toggle('active', on);
      btn.classList.remove('panel-active');
    });
    document.querySelectorAll('[data-rail-place]').forEach(function (btn) {
      btn.classList.toggle('active', pendingPlace === btn.dataset.railPlace);
      btn.classList.remove('panel-active');
    });
    document.querySelectorAll('[data-rail-action]').forEach(function (btn) {
      btn.classList.toggle('active', activeRailTool === btn.dataset.railAction);
      btn.classList.remove('panel-active');
    });
    document.querySelectorAll('[data-rail-panel]').forEach(function (btn) {
      const on = sidebarTab === btn.dataset.railPanel;
      btn.classList.toggle('panel-active', on);
      btn.classList.remove('active');
    });
    document.querySelectorAll('[data-canvas-tool]').forEach(function (btn) {
      btn.classList.toggle('active', !shapeDrawTool && btn.dataset.canvasTool === canvasTool);
    });
  }

  function openToolsCategory(cat) {
    toolsCategoryFilter = cat || '';
    switchSidebarTab('tools');
    renderToolsPanel();
  }

  function refreshModuleMenus() {
    if (!window.MegstudioMenubar) return;
    MegstudioMenubar.renderModuleMenus(document.getElementById('module-menus-anchor'), doc);
  }

  function initAppMenus() {
    const menuRoots = document.querySelectorAll('.app-menus');
    if (!menuRoots.length) return;

    const actions = {
      dashboard: function () {
        window.location.href = 'dashboard.html#megstudio';
      },
      'new-issue-setup': function () { showOnboardingIfNeeded(); },
      'import-json': function () { document.getElementById('btn-import-json').click(); },
      'export-json': function () { document.getElementById('btn-export-json').click(); },
      'export-html': function () { guardedExport(function () { document.getElementById('btn-export-html').click(); }, 'HTML export'); },
      'export-pdf': function () { guardedExport(function () { document.getElementById('btn-export-pdf').click(); }, 'PDF export'); },
      'server-pdf': function () { guardedExport(downloadServerPdf, 'Server PDF'); },
      print: function () {
        guardedExport(function () {
          if (window.MegstudioExport) MegstudioExport.printAll(doc, fileName);
        }, 'Print');
      },
      undo: undo,
      redo: redo,
      group: groupSelection,
      ungroup: ungroupSelection,
      'toggle-grid': function () { document.getElementById('btn-toggle-grid').click(); },
      'toggle-snap': function () { document.getElementById('btn-toggle-snap').click(); },
      'toggle-margins': function () { document.getElementById('btn-toggle-margins').click(); },
      'toggle-bleed': function () { document.getElementById('btn-toggle-bleed').click(); },
      'toggle-rulers': function () { document.getElementById('btn-toggle-rulers').click(); },
      'toggle-spread': function () { document.getElementById('btn-toggle-spread').click(); },
      'toggle-proof': toggleProofMode,
      'toggle-comments': function () {
        showComments = !showComments;
        const item = document.getElementById('menu-show-comments');
        if (item) item.classList.toggle('checked', showComments);
        renderCanvas();
        setSaveStatus('', showComments ? 'Comments visible' : 'Comments hidden');
      },
      'shape-library': openShapeLibrary,
      'open-shape-rail': function () {
        const flyout = document.getElementById('shape-tools-flyout');
        if (flyout) {
          flyout.classList.remove('hidden');
          activeRailTool = 'shape';
          syncToolButtons();
          const rail = document.getElementById('btn-rail-shape');
          if (rail) rail.setAttribute('aria-expanded', 'true');
        } else {
          openShapeLibrary();
        }
      },
      'open-tools': function () { openToolsCategory(''); },
      'open-typography': function () { openToolsCategory('Typography'); },
      'open-images': function () { openToolsCategory('Images'); },
      'open-layout': function () { openToolsCategory('Layout'); },
      'open-magazine': function () { openToolsCategory('Magazine'); },
      'open-print': function () { openToolsCategory('Print'); },
      'open-data': function () { openToolsCategory('Data'); },
      'open-editorial': function () { openToolsCategory('Editorial'); },
      'open-workflow': function () { openToolsCategory('Workflow'); },
      'open-publish': function () {
        if (window.MegstudioPublishDesk) MegstudioPublishDesk.openPublishDesk(toolContext());
        else openToolsCategory('Publish');
      },
      'open-distribute': function () {
        if (window.MegstudioPublishDesk) MegstudioPublishDesk.openPublishDesk(toolContext());
      },
      'open-publish-desk': function () {
        if (window.MegstudioPublishDesk) MegstudioPublishDesk.openPublishDesk(toolContext());
      },
      'open-readly-preview': function () {
        window.open(readlyPreviewUrl(), '_blank');
      },
      'wf-insert': function () {
        setPlaceBlock('body');
        setSaveStatus('', 'Click the page to place body text');
      },
      'open-issue-props': function () {
        propsFocus = 'issue';
        selectedBlockId = null;
        selectedBlockIds = [];
        syncChromeContext();
        renderProps();
        setSaveStatus('', 'Issue properties');
      },
      'open-brand': function () { openToolsCategory('Brand'); },
      'open-newspaper': function () { openToolsCategory('Newspaper'); },
      'open-operations': function () { openToolsCategory('Operations'); },
      'open-ecosystem': function () { openToolsCategory('Ecosystem'); },
      'open-assets': function () { switchSidebarTab('assets'); },
      'open-styles': function () { switchSidebarTab('styles'); },
      shortcuts: function () {
        if (window.MegstudioShortcuts) MegstudioShortcuts.open();
      },
    };

    function runMenuItem(item) {
      if (!item) return;
      if (item.dataset.action) {
        const act = actions[item.dataset.action];
        if (act) act();
      } else if (item.dataset.tool) {
        runMagazineTool(item.dataset.tool);
      } else if (item.dataset.format) {
        applyFormat(item.dataset.format);
        if (el.formatSelect) el.formatSelect.value = item.dataset.format;
      } else if (item.dataset.theme) {
        applyTheme(item.dataset.theme);
        if (el.themeSelect) el.themeSelect.value = item.dataset.theme;
      } else if (item.dataset.shape) {
        setShapeTool(item.dataset.shape);
      } else if (item.dataset.place) {
        setPlaceBlock(item.dataset.place);
      } else if (item.dataset.align) {
        alignBlocks(item.dataset.align);
      }
      closeAllMenus();
      syncMenuChecks();
    }

    menuRoots.forEach(function (menus) {
      if (menus.dataset.menuDelegated === '1') return;
      menus.dataset.menuDelegated = '1';
      menus.addEventListener('click', function (e) {
        const trigger = e.target.closest('.menu-trigger');
        if (trigger && menus.contains(trigger)) {
          e.stopPropagation();
          const wrap = trigger.closest('.menu-wrap');
          const wasOpen = wrap.classList.contains('open');
          closeAllMenus();
          if (!wasOpen) {
            wrap.classList.add('open');
            positionOpenMenu(wrap);
          }
          syncMenuChecks();
          return;
        }

        const item = e.target.closest(
          '.menu-item[data-action], .menu-item[data-tool], .menu-item[data-format], .menu-item[data-theme], .menu-item[data-shape], .menu-item[data-place], .menu-item[data-align]'
        );
        if (!item || !menus.contains(item)) return;
        e.stopPropagation();
        runMenuItem(item);
      });
    });

    if (!document.documentElement.dataset.megMenuPortalBound) {
      document.documentElement.dataset.megMenuPortalBound = '1';
      document.addEventListener('click', function (e) {
        const item = e.target.closest(
          '.menu-dropdown.meg-menu-open .menu-item[data-action], .menu-dropdown.meg-menu-open .menu-item[data-tool], .menu-dropdown.meg-menu-open .menu-item[data-format], .menu-dropdown.meg-menu-open .menu-item[data-theme], .menu-dropdown.meg-menu-open .menu-item[data-shape], .menu-dropdown.meg-menu-open .menu-item[data-place], .menu-dropdown.meg-menu-open .menu-item[data-align]'
        );
        if (!item) return;
        e.stopPropagation();
        runMenuItem(item);
      });
    }

    document.addEventListener('click', function (e) {
      if (e.target.closest('.menu-wrap, .export-wrap, .menu-trigger, .menu-dropdown')) return;
      closeAllMenus();
      ['shape-tools-flyout', 'text-tools-flyout', 'insert-tools-flyout', 'panel-switch-flyout'].forEach(function (id) {
        const node = document.getElementById(id);
        if (node) node.classList.add('hidden');
      });
    });

    window.addEventListener('resize', closeAllMenus);
    window.addEventListener('scroll', closeAllMenus, true);
    initWorkflowBar(actions);

    const modeSel = document.getElementById('pub-mode-select');
    if (modeSel && !modeSel.dataset.modeBound) {
      modeSel.dataset.modeBound = '1';
      modeSel.addEventListener('change', function () {
        if (!doc || !window.MegstudioWorkspace) return;
        MegstudioWorkspace.setMode(doc, modeSel.value);
        toolsCategoryFilter = '';
        scheduleSave();
        renderToolsPanel();
        refreshModuleMenus();
        setSaveStatus('', 'Mode: ' + (MegstudioWorkspace.MODES[modeSel.value] || {}).label);
      });
    }
  }

  function initStageBinding() {
    if (stageBinding) stageBinding.destroy && stageBinding.destroy();
    stageBinding = MegstudioEditor.attachStage({
      stageEl: el.pageStage,
      getPage: function () {
        if (masterEditId) return canvasPage();
        if (selectedBlockIds.length) {
          const pages = spreadMode ? spreadPages() : doc.pages;
          for (let i = 0; i < pages.length; i++) {
            if (pages[i].blocks.some(function (b) { return selectedBlockIds.indexOf(b.id) >= 0; })) return pages[i];
          }
        }
        return canvasPage();
      },
      getSelectedId: function () { return selectedBlockId; },
      getSelectedIds: function () { return selectedBlockIds.slice(); },
      getTool: function () { return canvasTool; },
      getZoom: function () { return zoom; },
      getSnapEnabled: function () { return snapToGrid; },
      getGridSize: function () { return MegstudioEditor.GRID_SIZE; },
      getDoc: function () { return doc; },
      getPages: function () {
        if (spreadMode && !masterEditId) return spreadPages();
        const p = canvasPage();
        return p ? [p] : [];
      },
      isPageEditLocked: function () {
        const page = canvasPage();
        if (!page) return false;
        if (window.MegstudioNewsroom && !MegstudioNewsroom.canEditPage(doc, page)) return true;
        return !!page.editLocked;
      },
      getPlaceBlock: function () { return pendingPlace; },
      onPlaceBlock: function (type, x, y) {
        const page = canvasPage();
        if (page && window.MegstudioNewsroom && !MegstudioNewsroom.canEditPage(doc, page)) {
          setSaveStatus('', 'Locked for your newsroom role');
          return;
        }
        if (page && page.editLocked) {
          setSaveStatus('', 'Page is locked');
          return;
        }
        if (type === 'chart') insertChartAt(x, y);
        else if (type === 'table') insertTableAt(x, y);
        else addBlockAt(type, x, y);
      },
      getShapeTool: function () { return shapeDrawTool; },
      nextZIndex: function () {
        const page = blocksPage();
        return page ? MegstudioData.nextZIndex(page) : 1;
      },
      onShapeCreated: function (block) {
        const page = blocksPage();
        if (!page || !block || page.editLocked) return;
        const nb = MegstudioData.createBlock('shape', block);
        Object.assign(nb, block);
        nb.id = MegstudioData.uid('blk');
        page.blocks.push(nb);
        pushHistory();
        setShapeTool(null);
        setSelection(nb.id);
        renderAll();
        scheduleSave();
      },
      onCancelShapeTool: function () { setShapeTool(null); },
      onSelect: function (id, opts) {
        opts = opts || {};
        if (Array.isArray(id)) {
          setSelection(id);
        } else if (id == null) {
          setSelection(null);
        } else if (opts.additive && opts.toggle) {
          toggleInSelection(id);
        } else if (opts.additive) {
          if (selectedBlockIds.indexOf(id) < 0) {
            selectedBlockIds.push(id);
            selectedBlockId = selectedBlockIds[0] || null;
          }
        } else {
          setSelection(id);
        }
        if (selectedBlockId && !masterEditId) {
          const pages = spreadMode ? spreadPages() : doc.pages;
          pages.forEach(function (p) {
            if (p.blocks.some(function (b) { return b.id === selectedBlockId; })) currentPageId = p.id;
          });
        }
        if (stageBinding && stageBinding.syncSelection) stageBinding.syncSelection();
        else renderCanvas();
        renderProps();
        renderTextToolbar();
        if (sidebarTab === 'layers') renderLayerList();
      },
      onBlockChange: function (_b, full) {
        if (el.pageStage && el.pageStage.querySelector('.inline-editor')) return;
        renderCanvas();
        renderPageList();
        renderLayerList();
        if (full) renderProps();
        scheduleSave();
      },
      onHistoryPush: pushHistory,
      onDragEnd: function () {
        commitChange();
      },
    });
  }

  async function applyFormat(fmt) {
    if (!doc) return;
    if (fmt === 'custom') {
      if (!window.MegstudioProof) return;
      const size = await MegstudioProof.promptCustomSize(doc);
      if (!size) return;
      commitChange();
      return;
    }
    if (window.MegstudioProof) {
      const size = MegstudioProof.applyPageSize(doc, fmt);
      if (!size) return;
      commitChange();
      return;
    }
    const f = MegstudioData.FORMATS[fmt];
    if (!f) return;
    doc.format = fmt;
    doc.pages.forEach(function (p) {
      p.width = f.width;
      p.height = f.height;
    });
    commitChange();
  }

  function applyTheme(themeId) {
    MegstudioData.applyTheme(doc, themeId);
    commitChange();
  }

  function afterStructureChange() {
    MegstudioData.syncPageNumbers(doc);
    if (doc.issue && doc.issue.date) {
      (doc.pages || []).forEach(function (p) {
        (p.blocks || []).forEach(function (b) {
          if (b.type === 'dateline' && !b.text) b.text = doc.issue.date;
        });
      });
    }
    MegstudioData.autoApplyTocIfEnabled(doc);
    if (window.MegstudioEditorial) MegstudioEditorial.syncArticleStatsBadges(doc);
    if (window.MegstudioMagazine) {
      MegstudioMagazine.syncContinuationMarkers(doc);
      if (doc.runningHeader && doc.mastheadText) {
        (doc.pages || []).forEach(function (page, i) {
          if (i === 0) return;
          const header = (page.blocks || []).find(function (b) { return b.headerRole; });
          if (header) header.text = doc.mastheadText.toUpperCase();
        });
      }
    }
  }

  function applyOnboarding(opts) {
    if (!opts || !doc) return;
    pushHistory();
    MegstudioData.applyTemplateToDocument(doc, opts.templateId || 'feature');
    MegstudioData.finalizeNewDocument(doc, opts);
    currentPageId = doc.pages[0] && doc.pages[0].id;
    selectedBlockId = null;
    if (opts.publication) {
      doc.mastheadText = opts.publication;
      if (doc.issue) doc.issue.publication = opts.publication;
    }
    commitChange();
    fitZoom();
    setSaveStatus('', 'Issue setup complete');
  }

  function showOnboardingIfNeeded() {
    if (!window.MegstudioMagazine || !MegstudioData.needsOnboarding(doc)) return;
    MegstudioMagazine.openOnboardingWizard(doc, {
      onSkip: function () { scheduleSave(); },
      onApply: function (opts) { applyOnboarding(opts); },
    });
  }

  async function guardedExport(run, label) {
    if (window.MegstudioPreflight) {
      const ok = MegstudioPreflight.gateExport(doc, {
        onFixed: function () {
          commitChange();
          if (typeof render === 'function') render();
          else if (typeof renderAll === 'function') renderAll();
        },
        onPass: function () {
          commitChange();
          run();
        },
      });
      if (ok) run();
      else setSaveStatus('', 'Clear preflight blockers before ' + (label || 'export'));
      return;
    }
    if (!window.MegstudioMagazine) {
      run();
      return;
    }
    const issues = MegstudioMagazine.runPreflight(doc);
    const errors = issues.filter(function (i) { return i.level === 'error'; });
    const warns = issues.filter(function (i) { return i.level === 'warn'; });
    if (!issues.length) {
      run();
      return;
    }
    if (errors.length) {
      MegstudioMagazine.openPreflightModal(doc, function () {
        MegstudioMagazine.autoFixPreflight(doc);
        commitChange();
        run();
      });
      setSaveStatus('', 'Fix preflight issues before ' + (label || 'export'));
      return;
    }
    if (warns.length && !await MoreDialog.confirm(warns.length + ' preflight warning(s). ' + (label || 'Export') + ' anyway?')) return;
    run();
  }

  function movePage(id, dir) {
    const i = pageIndex(id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= doc.pages.length) return;
    const tmp = doc.pages[i];
    doc.pages[i] = doc.pages[j];
    doc.pages[j] = tmp;
    afterStructureChange();
    commitChange();
  }

  function deletePage(id) {
    if (doc.pages.length <= 1) return;
    doc.pages = doc.pages.filter(function (p) { return p.id !== id; });
    if (currentPageId === id) currentPageId = doc.pages[0].id;
    selectedBlockId = null;
    afterStructureChange();
    commitChange();
  }

  function duplicatePage(id) {
    const src = doc.pages.find(function (p) { return p.id === id; });
    if (!src) return;
    const copy = MegstudioData.clonePage(src);
    doc.pages.splice(pageIndex(id) + 1, 0, copy);
    currentPageId = copy.id;
    selectedBlockId = null;
    afterStructureChange();
    commitChange();
  }

  function renamePage(id, name) {
    const p = doc.pages.find(function (x) { return x.id === id; });
    if (!p) return;
    p.name = name.trim() || p.name;
    afterStructureChange();
    commitChange();
  }

  function spreadPages() {
    if (!spreadMode || !doc || masterEditId) return [];
    return MegstudioData.getSpreadPair(doc, currentPageId);
  }

  function renderPageList() {
    if (!doc) return;
    const q = sidebarTab === 'pages' ? sidebarSearch.toLowerCase().trim() : '';
    const pages = doc.pages.map(function (p, i) { return { page: p, index: i }; }).filter(function (row) {
      if (!q) return true;
      const label = (row.index + 1) + ' ' + row.page.name;
      return label.toLowerCase().indexOf(q) >= 0;
    });
    el.pageList.innerHTML = pages.map(function (row) {
      const p = row.page;
      const i = row.index;
      const status = p.approvalStatus || 'draft';
      const statusColor = (window.MegstudioWorkflow && MegstudioWorkflow.APPROVAL_COLORS)
        ? (MegstudioWorkflow.APPROVAL_COLORS[status] || MegstudioWorkflow.APPROVAL_COLORS.draft || '#9CA3AF')
        : '#9CA3AF';
      const lockMark = p.editLocked
        ? '<span class="page-lock-mark" title="Locked from edits">' +
          '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true">' +
          '<rect x="3" y="7" width="10" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/>' +
          '<path d="M5.5 7V5a2.5 2.5 0 015 0v2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>' +
          '</svg></span>'
        : '';
      const master = p.masterId ? MegstudioData.getMaster(doc, p.masterId) : null;
      const role = MegstudioData.spreadRoleLabel ? MegstudioData.spreadRoleLabel(p.spreadRole) : (p.spreadRole || '');
      const chips =
        '<div class="page-chips">' +
        (role ? '<span class="page-chip role-' + esc(p.spreadRole || 'single') + '">' + esc(role) + '</span>' : '') +
        (master ? '<span class="page-chip master" title="Master">' + esc(master.name) + '</span>' : '') +
        '</div>';
      return '<div class="page-item' + (p.id === currentPageId ? ' active' : '') + '" data-id="' + p.id + '">' +
        '<div class="page-thumb"><div class="page-thumb-inner" data-thumb="' + p.id + '"></div></div>' +
        '<div class="page-item-row">' +
        '<div class="page-meta"><div class="page-name" title="' + esc(p.name) + '">' +
        '<span class="page-status-dot" style="background:' + statusColor + '"></span>' +
        lockMark + (i + 1) + ' ' + esc(p.name) + '</div>' + chips + '</div>' +
        '<div class="page-actions">' +
        '<button type="button" class="page-act" data-act="up"' + (i === 0 ? ' disabled' : '') + ' title="Move up">↑</button>' +
        '<button type="button" class="page-act" data-act="down"' + (i === doc.pages.length - 1 ? ' disabled' : '') + ' title="Move down">↓</button>' +
        '<button type="button" class="page-act" data-act="dup" title="Duplicate">⧉</button>' +
        '<button type="button" class="page-act danger" data-act="del"' + (doc.pages.length <= 1 ? ' disabled' : '') + ' title="Delete">×</button>' +
        '</div></div></div>';
    }).join('') || '<div class="empty-panel">No pages match your search.</div>';

    el.pageList.querySelectorAll('.page-item').forEach(function (node) {
      node.addEventListener('click', function (e) {
        if (e.target.closest('.page-act')) return;
        currentPageId = node.dataset.id;
        selectedBlockId = null;
        renderAll();
      });
      node.querySelector('.page-name').addEventListener('dblclick', async function (e) {
        e.stopPropagation();
        const p = doc.pages.find(function (x) { return x.id === node.dataset.id; });
        const next = await inspectPrompt('Page name', p.name);
        if (next != null) renamePage(node.dataset.id, next);
      });
    });

    el.pageList.querySelectorAll('.page-act').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (btn.disabled) return;
        const id = btn.closest('.page-item').dataset.id;
        const act = btn.dataset.act;
        if (act === 'up') movePage(id, -1);
        else if (act === 'down') movePage(id, 1);
        else if (act === 'dup') duplicatePage(id);
        else if (act === 'del') deletePage(id);
      });
    });

    doc.pages.forEach(function (p) {
      const thumb = el.pageList.querySelector('[data-thumb="' + p.id + '"]');
      if (thumb) {
        thumb.style.width = (p.width || 816) + 'px';
        thumb.style.height = (p.height || 1056) + 'px';
        thumb.innerHTML = MegstudioEditor.renderPageInner(p, { preview: true });
      }
    });

    renderMastersStrip();
  }

  function renderMastersStrip() {
    const strip = document.getElementById('masters-strip');
    if (!strip || !doc) return;
    const page = currentPage();
    const masters = doc.masters || [];
    strip.innerHTML =
      '<div class="panel-head">Masters</div>' +
      (masters.length
        ? masters.map(function (m) {
            const n = MegstudioData.pagesUsingMaster(doc, m.id).length;
            const active = page && page.masterId === m.id;
            return '<button type="button" class="master-item' + (active ? ' is-active' : '') + '" data-master-id="' + m.id + '" title="Apply to current page">' +
              '<span class="master-item-name">' + esc(m.name) + '</span>' +
              '<span class="master-item-meta">' + n + 'p</span></button>';
          }).join('')
        : '<div class="empty-panel" style="padding:4px 2px">No masters yet.</div>') +
      '<button type="button" class="tb-btn full" id="btn-new-master-from-page">+ From current page</button>' +
      '<button type="button" class="tb-btn full" id="btn-edit-active-master"' + (!(page && page.masterId) ? ' disabled' : '') + '>Edit applied master</button>';

    strip.querySelectorAll('.master-item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const p = currentPage();
        if (!p) return;
        p.masterId = btn.dataset.masterId;
        commitChange();
        setSaveStatus('', 'Master applied');
      });
      btn.addEventListener('dblclick', function (e) {
        e.preventDefault();
        enterMasterEdit(btn.dataset.masterId);
      });
    });
    const createBtn = strip.querySelector('#btn-new-master-from-page');
    if (createBtn) {
      createBtn.addEventListener('click', async function () {
        const p = currentPage();
        if (!p) return;
        const name = await inspectPrompt('Master name', (p.name || 'Page') + ' master');
        if (!name) return;
        const m = MegstudioData.createMaster(name, p.blocks);
        doc.masters.push(m);
        p.masterId = m.id;
        commitChange();
        setSaveStatus('', 'Master saved');
      });
    }
    const editBtn = strip.querySelector('#btn-edit-active-master');
    if (editBtn) {
      editBtn.addEventListener('click', function () {
        const p = currentPage();
        if (p && p.masterId) enterMasterEdit(p.masterId);
      });
    }
  }

  function renderLayerList() {
    if (!el.layerList) return;
    const page = blocksPage();
    if (!page) {
      el.layerList.innerHTML = '<div class="empty-panel">' + (masterEditId ? 'No blocks on this master.' : 'No blocks on this page.') + '</div>';
      return;
    }
    if (!window.MegstudioLayers) {
      el.layerList.innerHTML = '<div class="empty-panel">Layer module not loaded.</div>';
      return;
    }
    const focused = document.activeElement;
    const focusedRow = focused && focused.closest && focused.closest('#layer-list .layer-item');
    const focusId = focusedRow && focusedRow.dataset.id;
    const focusAction = focused && focused.dataset && focused.dataset.layer;
    const q = sidebarTab === 'layers' ? sidebarSearch.trim() : '';
    el.layerList.innerHTML = MegstudioLayers.renderLayerListHtml(page, {
      search: q,
      selectedIds: selectedBlockIds,
      blockLabelFn: MegstudioData.blockLabel.bind(MegstudioData),
      emptyMessage: masterEditId ? 'No blocks on this master.' : 'No blocks on this page.',
    });
    MegstudioLayers.bindLayerList(el.layerList, page, {
      blockLabelFn: MegstudioData.blockLabel.bind(MegstudioData),
      prompt: function (label, def) { return inspectPrompt(label, def); },
      onSelect: function (id, shift) {
        if (shift) toggleInSelection(id);
        else setSelection(id);
        renderAll();
      },
      onCommit: function () { commitChange(); },
      nestSelectionUnder: function (parentId) {
        if (!selectedBlockIds.length) {
          setSaveStatus('', 'Select layers to nest');
          return;
        }
        pushHistory();
        selectedBlockIds.forEach(function (cid) {
          if (cid !== parentId) MegstudioLayers.nestUnder(cid, parentId, page);
        });
        commitChange();
      },
      openVersions: function (b) {
        MegstudioLayers.openVersionModal(b, function (vid) {
          pushHistory();
          MegstudioLayers.restoreLayerVersion(b, vid);
          commitChange();
          setSaveStatus('', 'Layer version restored');
        });
      },
    });
    if (focusId) {
      const row = Array.from(el.layerList.querySelectorAll('.layer-item')).find(function (node) { return node.dataset.id === focusId; });
      if (row) {
        const control = focusAction && Array.from(row.querySelectorAll('[data-layer]')).find(function (node) { return node.dataset.layer === focusAction; });
        (control || row).focus({ preventScroll: true });
      }
    }
  }

  async function renderAssetList() {
    if (!el.assetList) return;
    if (window.moreLoad) moreLoad.pane(el.assetList, 'Loading assets…');
    else el.assetList.innerHTML = '<div class="empty-panel">Loading assets…</div>';
    let assets;
    try {
      assets = await fetchAssets();
    } catch (err) {
      const msg = window.moreLoad
        ? moreLoad.say((err && err.message) || 'Couldn’t load images')
        : 'Couldn’t load images. Try again.';
      if (window.moreLoad) moreLoad.failInline(el.assetList, { message: msg, retry: renderAssetList });
      else el.assetList.innerHTML = '<div class="empty-panel">' + msg + '</div>';
      return;
    }
    if (!assets.length) {
      el.assetList.innerHTML = '<div id="spine-recent-assets-meg"></div><div class="empty-panel">No images yet. Upload one below.</div>';
    } else {
      el.assetList.innerHTML = '<div id="spine-recent-assets-meg"></div>' + assets.map(function (a) {
        return '<button type="button" class="asset-item" data-url="' + esc(a.url) + '" data-id="' + esc(a.id || '') + '" title="' + esc(a.name) + '">' +
          '<img src="' + esc(a.url) + '" alt=""/><span>' + esc(a.name) + '</span></button>';
      }).join('');
      el.assetList.querySelectorAll('.asset-item').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          if (btn.dataset.id && window.moreSpine && moreSpine.recordAsset) {
            moreSpine.recordAsset(btn.dataset.id);
          }
          insertImageFromUrl(btn.dataset.url);
        });
      });
    }
    const recentHost = el.assetList.querySelector('#spine-recent-assets-meg');
    if (recentHost && window.moreSpine && moreSpine.mountFrequentAssets) {
      moreSpine.mountFrequentAssets(recentHost, function (item) {
        if (item && item.url) insertImageFromUrl(item.url);
      }, { label: 'Recent across tools', limit: 8, thumbSize: 44, margin: '0 0 10px' });
    }
  }

  function insertImageFromUrl(url, credit) {
    const page = blocksPage();
    if (!page) return;
    spineRecordAssetFromUrl(url);
    const nb = MegstudioData.createBlock('image', {
      x: 80, y: 80, src: url, text: '', zIndex: MegstudioData.nextZIndex(page),
    });
    page.blocks.push(nb);
    if (credit) {
      page.blocks.push(MegstudioData.createBlock('credit', {
        x: 80, y: 80 + (nb.height || 240) + 4, width: nb.width || 280, height: 20,
        text: credit, zIndex: MegstudioData.nextZIndex(page),
      }));
    }
    selectedBlockId = nb.id;
    commitChange();
  }

  function switchSidebarTab(tab) {
    sidebarTab = tab;
    const titles = {
      pages: 'PAGES',
      layers: 'LAYERS',
      tools: 'TOOLS',
      assets: 'ASSETS',
      templates: 'TEMPLATES',
      styles: 'STYLES',
    };
    const placeholders = {
      pages: 'Search pages…',
      layers: 'Search layers…',
      tools: 'Search ' + (window.MegstudioTools ? MegstudioTools.TOOLS.length : 60) + '+ tools…',
      assets: 'Search assets…',
      templates: 'Search templates…',
      styles: 'Search styles…',
    };
    const titleEl = document.getElementById('sb-panel-title');
    const searchEl = document.getElementById('sb-search');
    if (titleEl) titleEl.textContent = titles[tab] || tab.toUpperCase();
    if (searchEl) {
      searchEl.placeholder = placeholders[tab] || 'Search…';
      searchEl.value = sidebarSearch;
      searchEl.classList.toggle('hidden', ['pages', 'layers', 'tools', 'assets', 'templates', 'styles'].indexOf(tab) < 0);
    }
    document.querySelectorAll('.sb-panel').forEach(function (panel) {
      panel.classList.toggle('hidden', panel.dataset.panel !== tab);
    });
    if (tab === 'assets') renderAssetList();
    if (tab === 'layers') renderLayerList();
    if (tab === 'tools') renderToolsPanel();
    if (tab === 'styles') renderStylesPanel();
    if (tab === 'templates') renderTemplatesPanel();
    if (tab === 'pages') renderPageList();
    syncToolButtons();
  }

  function renderTemplatesPanel() {
    const list = document.getElementById('templates-list');
    if (!list || !doc || !window.MegstudioData) return;
    const q = sidebarSearch.toLowerCase().trim();
    const items = MegstudioData.TEMPLATES.filter(function (t) {
      if (!q) return true;
      return (t.label + ' ' + t.desc).toLowerCase().indexOf(q) >= 0;
    });
    list.innerHTML = items.map(function (t) {
      return '<button type="button" class="template-item" data-template="' + t.id + '">' +
        '<span class="template-name">' + esc(t.label) + '</span>' +
        '<span class="template-desc">' + esc(t.desc) + ' · ' + t.pages.length + ' pages</span></button>';
    }).join('') || '<div class="empty-panel">No templates match your search.</div>';
    list.querySelectorAll('[data-template]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        appendTemplatePages(btn.dataset.template);
      });
    });
  }

  async function appendTemplatePages(templateId) {
    const tpl = MegstudioData.TEMPLATES.find(function (t) { return t.id === templateId; });
    if (!tpl || !doc) return;
    if (!await MoreDialog.confirm('Add ' + tpl.pages.length + ' pages from “' + tpl.label + '”?')) return;
    pushHistory();
    const fmt = doc.format || tpl.format || 'letter';
    tpl.pages.forEach(function (pg) {
      doc.pages.push(MegstudioData.createPage(pg.name, pg.preset, fmt));
    });
    if (window.MegstudioMagazine) {
      MegstudioMagazine.syncPageNumbering(doc);
      if (doc.autoToc) MegstudioMagazine.generateToc(doc);
    } else {
      MegstudioData.applyFoliosAll(doc, doc.mastheadText || 'Publication');
    }
    currentPageId = doc.pages[doc.pages.length - 1].id;
    selectedBlockId = null;
    afterStructureChange();
    commitChange();
    setSaveStatus('', 'Added ' + tpl.label);
  }

  function renderStylesPanel() {
    const list = document.getElementById('styles-list');
    if (!list || !doc) return;
    const styles = doc.textStyles || [];
    if (!styles.length) {
      list.innerHTML = '<div class="empty-panel">No styles yet. Add one to build your style sheet.</div>';
      return;
    }
    list.innerHTML = styles.map(function (s) {
      return '<div class="style-item" data-id="' + s.id + '">' +
        '<div class="style-item-head"><input class="style-name" value="' + esc(s.name) + '"/></div>' +
        '<div class="prop-row">' +
        '<div class="prop"><label>Size</label><input type="number" class="style-fs" min="8" max="120" value="' + (s.fontSize || 14) + '"/></div>' +
        '<div class="prop"><label>Weight</label><select class="style-weight">' +
        '<option value="300"' + (s.fontWeight === 300 ? ' selected' : '') + '>Light</option>' +
        '<option value="400"' + ((s.fontWeight || 400) === 400 ? ' selected' : '') + '>Regular</option>' +
        '<option value="600"' + (s.fontWeight === 600 ? ' selected' : '') + '>Bold</option>' +
        '<option value="700"' + (s.fontWeight === 700 ? ' selected' : '') + '>Heavy</option>' +
        '</select></div></div>' +
        '<div class="prop-row">' +
        '<div class="prop"><label>Align</label><select class="style-align">' +
        ['left', 'center', 'right'].map(function (a) {
          return '<option value="' + a + '"' + ((s.align || 'left') === a ? ' selected' : '') + '>' + a + '</option>';
        }).join('') + '</select></div>' +
        '<div class="prop"><label>Color</label><input type="color" class="style-color" value="' + (s.color && s.color.startsWith('#') ? s.color : '#374151') + '"/></div></div>' +
        '<div class="prop"><label><input type="checkbox" class="style-uppercase"' + (s.uppercase ? ' checked' : '') + '/> All caps</label></div>' +
        '<button type="button" class="tb-btn danger style-del">Delete style</button>' +
        '</div>';
    }).join('');

    list.querySelectorAll('.style-item').forEach(function (node) {
      const id = node.dataset.id;
      const saveStyle = function (props) {
        MegstudioData.updateTextStyle(doc, id, props);
        scheduleSave();
        renderCanvas();
      };
      node.querySelector('.style-name').addEventListener('change', function (e) {
        saveStyle({ name: e.target.value.trim() || 'Style' });
      });
      node.querySelector('.style-fs').addEventListener('change', function (e) {
        saveStyle({ fontSize: parseInt(e.target.value, 10) || 14 });
      });
      node.querySelector('.style-weight').addEventListener('change', function (e) {
        saveStyle({ fontWeight: parseInt(e.target.value, 10) });
      });
      node.querySelector('.style-align').addEventListener('change', function (e) {
        saveStyle({ align: e.target.value });
      });
      node.querySelector('.style-color').addEventListener('input', function (e) {
        saveStyle({ color: e.target.value });
      });
      node.querySelector('.style-uppercase').addEventListener('change', function (e) {
        saveStyle({ uppercase: e.target.checked });
      });
      node.querySelector('.style-del').addEventListener('click', async function () {
        if (!await MoreDialog.confirm('Delete this style? Blocks using it will revert to custom.')) return;
        pushHistory();
        MegstudioData.deleteTextStyle(doc, id);
        commitChange();
        renderStylesPanel();
      });
    });
  }

  async function saveBlockToLibrary(block) {
    if (!fileId || !TOKEN) {
      setSaveStatus('error', 'Save the magazine first');
      return;
    }
    const name = await inspectPrompt('Library item name', block.type + ' block');
    if (!name) return;
    try {
      const r = await fetch(API + '/library', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          kind: 'megstudio-block',
          payload: { block: MegstudioData.cloneBlock(block) },
        }),
      });
      if (!r.ok) throw new Error('Save failed');
      setSaveStatus('', 'Saved to library');
    } catch (err) {
      setSaveStatus('error', err.message || 'Library save failed');
    }
  }

  function toolContext() {
    return {
      doc: doc,
      fileName: fileName,
      page: currentPage,
      selectedBlock: selectedBlock,
      selectedIds: function () { return selectedBlockIds.slice(); },
      selectBlock: function (id) { selectedBlockId = id; },
      commit: function () { commitChange(); },
      render: renderAll,
      addPage: addPage,
      toggleProof: toggleProofMode,
      toast: function (msg) { setSaveStatus('', msg); },
      prompt: function (label, def, opts) { return inspectPrompt(label, def, opts); },
      copyPrompt: function (label, value) { return inspectCopy(label, value); },
      enterMasterEdit: enterMasterEdit,
      openTextTab: function () {
        switchSidebarTab('props');
        setPropsTab('text');
        renderProps();
        requestAnimationFrame(function () {
          const font = el.props && el.props.querySelector('#prop-font');
          if (font) font.focus();
        });
      },
      triggerImageUpload: function (block) { triggerImageUpload(block || null); },
      openImageTab: function () {
        switchSidebarTab('props');
        setPropsTab('design');
        renderProps();
      },
      groupSelection: groupSelection,
      openLayersTab: function () { switchSidebarTab('layers'); },
      scheduleSave: scheduleSave,
      createReaderShare: createReaderShare,
      runPublishPackage: runPublishPackage,
      publishReader: createReaderShare,
      shipProof: shipPrintProof,
      downloadPressPackage: downloadPressPackage,
      downloadRipPackage: downloadRipPackage,
      downloadPdfx: downloadPdfx,
      saveLibraryBlock: saveBlockToLibrary,
      fileId: fileId,
      api: API,
      token: TOKEN,
      reload: function () { if (fileId) loadFile(fileId); },
      save: save,
      commit: commitChange,
      toast: function (msg) { setSaveStatus('', msg); },
      allTools: function () { return window.MegstudioTools ? MegstudioTools.TOOLS : []; },
      selectedBlock: selectedBlock,
    };
  }

  function syncModeSelector() {
    const sel = document.getElementById('pub-mode-select');
    if (!sel || !doc || !window.MegstudioWorkspace) return;
    sel.value = MegstudioWorkspace.getMode(doc);
    refreshModuleMenus();
  }

  function initWorkflowBar(actionMap) {
    const bar = document.getElementById('workflow-bar');
    if (!bar || !window.MegstudioWorkspace) return;
    bar.innerHTML = MegstudioWorkspace.PRIMARY_ACTIONS.map(function (a) {
      const cls = 'wf-btn'
        + (a.primary ? ' wf-btn-primary' : '')
        + (a.secondary ? ' wf-btn-secondary' : '');
      const attr = a.tool ? ' data-tool="' + a.tool + '"' : ' data-action="' + a.action + '"';
      return '<button type="button" class="' + cls + '"' + attr + ' title="' + esc(a.label) + '">' +
        '<span class="wf-btn-icon">' + esc(a.icon) + '</span>' + esc(a.label) + '</button>';
    }).join('');
    bar.querySelectorAll('[data-action]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const act = actionMap[btn.dataset.action];
        if (act) act();
      });
    });
    bar.querySelectorAll('[data-tool]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const tool = MegstudioTools.TOOLS.find(function (t) { return t.id === btn.dataset.tool; });
        if (tool && tool.run) tool.run(toolContext());
      });
    });
  }

  function readlyPreviewUrl() {
    if (!doc || !window.MegstudioWorkspace) return '/readly';
    const pub = doc.mastheadText || (doc.issue && doc.issue.publication) || 'publication';
    const slug = pub.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'publication';
    return MegstudioWorkspace.readlyHubPath(slug);
  }

  function renderToolsPanel() {
    const list = document.getElementById('tools-list');
    const search = document.getElementById('sb-search');
    if (!list || !window.MegstudioTools) return;
    const WS = window.MegstudioWorkspace;
    const q = (sidebarTab === 'tools' && search ? search.value : sidebarSearch || '').toLowerCase().trim();
    const ctx = toolContext();
    const allFiltered = WS
      ? WS.filterTools(MegstudioTools.TOOLS, doc, { query: q, category: toolsCategoryFilter || null })
      : MegstudioTools.TOOLS.filter(function (t) {
        if (toolsCategoryFilter && t.category !== toolsCategoryFilter) return false;
        if (!q) return true;
        return (t.label + ' ' + t.desc).toLowerCase().indexOf(q) >= 0;
      });
    const categories = WS ? WS.categoriesForDoc(doc) : MegstudioTools.CATEGORIES;

    let html = '';
    if (WS) {
      const ctxIds = WS.contextualToolIds(doc, ctx);
      if (ctxIds.length) {
        html += '<div class="tools-contextual"><div class="tools-contextual-label">For selection</div><div class="tools-contextual-row">';
        ctxIds.forEach(function (id) {
          const t = MegstudioTools.TOOLS.find(function (x) { return x.id === id; });
          if (t) html += '<button type="button" class="tools-ctx-chip" data-tool="' + t.id + '">' + esc(t.label) + '</button>';
        });
        html += '</div></div>';
      }
    }

    if (!toolsCategoryFilter && !q) {
      html += '<div class="tools-pack-label">Groups</div>';
      categories.forEach(function (cat) {
        const total = WS
          ? WS.filterTools(MegstudioTools.TOOLS, doc, { category: cat }).length
          : MegstudioTools.TOOLS.filter(function (t) { return t.category === cat; }).length;
        if (!total) return;
        html += '<button type="button" class="tool-pack" data-tools-cat="' + esc(cat) + '">' +
          '<span class="tool-pack-label">' + esc(cat) + '</span>' +
          '<span class="tool-pack-count">' + total + '</span></button>';
      });
      list.innerHTML = html;
      list.querySelectorAll('[data-tools-cat]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          toolsCategoryFilter = btn.dataset.toolsCat || '';
          renderToolsPanel();
        });
      });
      list.querySelectorAll('[data-tool]').forEach(function (btn) {
        btn.addEventListener('click', function () { runMagazineTool(btn.dataset.tool); });
      });
      return;
    }

    html += '<div class="tools-filters">';
    html += '<button type="button" class="tools-filter-chip' + (!toolsCategoryFilter ? ' active' : '') + '" data-tools-cat="">Groups</button>';
    categories.forEach(function (cat) {
      const count = allFiltered.filter(function (t) {
        return WS ? WS.displayCategory(t.category) === cat : t.category === cat;
      }).length;
      if (!count && toolsCategoryFilter !== cat) {
        const total = WS
          ? WS.filterTools(MegstudioTools.TOOLS, doc, { category: cat }).length
          : MegstudioTools.TOOLS.filter(function (t) { return t.category === cat; }).length;
        if (!total) return;
      }
      html += '<button type="button" class="tools-filter-chip' + (toolsCategoryFilter === cat ? ' active' : '') + '" data-tools-cat="' + esc(cat) + '">' + esc(cat) + '</button>';
    });
    html += '</div>';

    categories.forEach(function (cat) {
      if (toolsCategoryFilter && toolsCategoryFilter !== cat) return;
      const items = allFiltered.filter(function (t) {
        return WS ? WS.displayCategory(t.category) === cat : t.category === cat;
      });
      if (!items.length) return;
      html += '<div class="tools-cat">' + cat + '</div>';
      items.forEach(function (t) {
        html += '<button type="button" class="tool-item" data-tool="' + t.id + '">' +
          '<span class="tool-item-label">' + esc(t.label) + '</span>' +
          '<span class="tool-item-desc">' + esc(t.desc) + '</span></button>';
      });
    });

    list.innerHTML = html || '<div class="empty-panel">No tools for this mode.</div>';
    list.querySelectorAll('[data-tools-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        toolsCategoryFilter = btn.dataset.toolsCat || '';
        renderToolsPanel();
      });
    });
    list.querySelectorAll('[data-tool]').forEach(function (btn) {
      btn.addEventListener('click', function () { runMagazineTool(btn.dataset.tool); });
    });
  }

  function canvasOpts(page) {
    const p = page || canvasPage();
    return {
      doc: doc,
      proofMode: proofMode,
      showComments: showComments,
      showResolvedComments: false,
      selectedId: selectedBlockId,
      selectedIds: selectedBlockIds.slice(),
      showGrid: showGrid,
      showMargins: showMargins,
      showBleed: showBleed || (doc && doc.showBleed),
      showBaseline: doc && doc.showBaseline,
      showGutter: doc && doc.showGutter,
      bleedSize: doc ? MegstudioData.getBleedSize(doc) : 9,
    };
  }

  function renderCanvas() {
    if (el.pageStage && el.pageStage.querySelector('.inline-editor')) return;
    const pages = spreadMode && !masterEditId ? spreadPages() : [canvasPage()].filter(Boolean);
    if (!pages.length) return;

    if (spreadMode && pages.length > 1) {
      el.pageStage.className = 'page-stage spread-host';
      el.pageStage.style.width = 'auto';
      el.pageStage.style.height = 'auto';
      el.pageStage.style.transform = 'scale(' + zoom + ')';
      el.pageStage.innerHTML = MegstudioEditor.renderStageHtml(pages, Object.assign({
        spread: true,
        currentPageId: currentPageId,
        pageIds: pages.map(function (p) { return p.id; }),
      }, canvasOpts()));
    } else {
      const page = pages[0];
      el.pageStage.className = 'page-stage';
      el.pageStage.style.width = page.width + 'px';
      el.pageStage.style.height = page.height + 'px';
      el.pageStage.style.transform = 'scale(' + zoom + ')';
      el.pageStage.innerHTML = MegstudioEditor.renderPageInner(page, canvasOpts());
    }
    if (stageBinding) stageBinding.bindBlocks();
    bindWorkflowCanvasHandlers();
    el.zoomLabel.textContent = Math.round(zoom * 100) + '%';
    updateTextToolbar();
    const rulerPage = pages[0];
    if (showRulers && rulerPage) {
      updateRulers(rulerPage);
      if (el.rulerH) el.rulerH.style.transform = 'scale(' + zoom + ')';
      if (el.rulerV) el.rulerV.style.transform = 'scale(' + zoom + ')';
      if (el.canvasViewport) el.canvasViewport.classList.add('rulers-on');
    } else if (el.canvasViewport) el.canvasViewport.classList.remove('rulers-on');
    syncZoomShell();
    updateCanvasCursor();
    if (window.MegstudioPrint && doc) MegstudioPrint.applyCanvasPrintModes(doc);
  }

  function fitZoom() {
    const page = currentPage();
    if (!page || !el.canvasScroll) return;
    zoom = AUTO_ZOOM;
    renderCanvas();
    centerStageInView();
  }

  function paintBlockImage(block) {
    if (!block || !el.pageStage) return false;
    const node = el.pageStage.querySelector('.block[data-id="' + block.id + '"]');
    if (!node) return false;
    let img = node.querySelector('img');
    if (!img && block.src) {
      node.textContent = '';
      img = document.createElement('img');
      img.alt = '';
      img.draggable = false;
      img.style.objectFit = block.objectFit || 'cover';
      node.appendChild(img);
    }
    if (img && block.src) img.src = block.src;
    return !!img;
  }

  function runTypeBehind(imageBlock, onlyBlock) {
    const page = blocksPage();
    if (!page || !imageBlock || !window.MegstudioImages || !MegstudioImages.putTypeBehind) return;
    setSaveStatus('', 'Putting type behind the photo…');
    MegstudioImages.putTypeBehind(page, imageBlock, onlyBlock ? { block: onlyBlock } : null).then(function (result) {
      if (!result.ok) {
        setSaveStatus('', 'Overlap the title with the photo first');
        return;
      }
      commitChange();
      setSaveStatus('', 'Type sits behind the subject');
    }).catch(function (err) {
      setSaveStatus('error', (err && err.message) || 'Could not cut out the subject');
    });
  }

  let imageUploadBusy = false;

  function triggerImageUpload(targetBlock) {
    if (!el.imageUpload || imageUploadBusy) return;
    el.imageUpload.onchange = async function () {
      const file = el.imageUpload.files && el.imageUpload.files[0];
      el.imageUpload.value = '';
      if (!file) return;
      let localUrl = URL.createObjectURL(file);
      let block = targetBlock;
      imageUploadBusy = true;
      try {
        if (block) {
          block.src = localUrl;
          block.text = '';
          if (!paintBlockImage(block)) renderCanvas();
        } else {
          const page = blocksPage();
          if (!page) throw new Error('No page');
          block = MegstudioData.createBlock('image', {
            x: 80, y: 80, src: localUrl, text: '', zIndex: MegstudioData.nextZIndex(page),
          });
          page.blocks.push(block);
          setSelection(block.id);
          renderCanvas();
        }
        if (stageBinding && stageBinding.syncSelection) stageBinding.syncSelection();
        setSaveStatus('saving', 'Uploading…');
        const asset = await uploadImage(file);
        const url = asset && asset.url;
        if (!url) throw new Error('Upload failed');
        block.src = url;
        block.text = '';
        if (!paintBlockImage(block)) renderCanvas();
        if (stageBinding && stageBinding.syncSelection) stageBinding.syncSelection();
        commitChange();
        URL.revokeObjectURL(localUrl);
        localUrl = '';
        setSaveStatus('', 'Image added');
        if (block.templateSlot === 'cover-subject') runTypeBehind(block);
      } catch (err) {
        localUrl = '';
        setSaveStatus('error', err.message || 'Upload failed');
      } finally {
        imageUploadBusy = false;
      }
    };
    el.imageUpload.click();
  }

  function renderTextToolbar() {
    if (!el.textToolbar) return;
    const b = selectedBlock();
    const textTypes = TEXT_TYPES;
    if (!b || textTypes.indexOf(b.type) < 0) {
      el.textToolbar.classList.add('hidden');
      return;
    }
    el.textToolbar.classList.remove('hidden');
    el.textToolbar.querySelectorAll('[data-text]').forEach(function (btn) {
      const act = btn.dataset.text;
      if (act === 'bold') btn.classList.toggle('active', b.fontWeight >= 600);
      if (act === 'italic') btn.classList.toggle('active', b.fontStyle === 'italic');
      if (act === 'left') btn.classList.toggle('active', b.align === 'left');
      if (act === 'center') btn.classList.toggle('active', b.align === 'center');
      if (act === 'right') btn.classList.toggle('active', b.align === 'right');
    });
  }

  function updateTextToolbar() {
    renderTextToolbar();
  }

  function spineRecordColor(hex) {
    if (window.moreSpine && moreSpine.recordColor && hex) moreSpine.recordColor(hex);
  }

  function spineRecordFont(stack) {
    if (window.moreSpine && moreSpine.recordFont && stack) moreSpine.recordFont(stack);
  }

  function ensureFontSelectOption(sel, stack) {
    if (!sel || !stack) return;
    const exists = Array.prototype.some.call(sel.options, function (o) { return o.value === stack; });
    if (exists) return;
    const opt = document.createElement('option');
    opt.value = stack;
    opt.textContent = (window.moreSpine && moreSpine.fontShortLabel)
      ? moreSpine.fontShortLabel(stack)
      : String(stack).split(',')[0].trim();
    sel.appendChild(opt);
  }

  function mountBrandColorRow(parentEl, onPick) {
    if (!parentEl || !doc || !window.MegstudioBrand || !MegstudioBrand.paletteFromDoc) return null;
    const palette = MegstudioBrand.paletteFromDoc(doc);
    let host = parentEl.querySelector('[data-spine-brand-colors]');
    if (!host) {
      host = document.createElement('div');
      host.className = 'spine-row spine-brand-colors';
      host.setAttribute('data-spine-brand-colors', '1');
      parentEl.appendChild(host);
    }
    const entries = [
      { key: 'headline', label: 'Headline' },
      { key: 'body', label: 'Body' },
      { key: 'accent', label: 'Accent' },
      { key: 'pageBg', label: 'Page' },
    ].filter(function (e) { return palette.colors[e.key]; });
    host.innerHTML =
      '<span class="spine-row-label">' + esc(palette.label) + '</span>' +
      entries.map(function (e) {
        return '<button type="button" class="spine-swatch" data-hex="' + esc(palette.colors[e.key]) +
          '" title="' + esc(e.label + ' · ' + palette.colors[e.key]) + '" style="background:' + esc(palette.colors[e.key]) + '"></button>';
      }).join('');
    host.querySelectorAll('.spine-swatch').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        const hex = btn.dataset.hex;
        if (typeof onPick === 'function') onPick(hex);
        spineRecordColor(hex);
      });
    });
    return host;
  }

  function mountBrandFontRow(parentEl, onPick) {
    if (!parentEl || !doc || !window.MegstudioBrand || !MegstudioBrand.paletteFromDoc) return null;
    const palette = MegstudioBrand.paletteFromDoc(doc);
    let host = parentEl.querySelector('[data-spine-brand-fonts]');
    if (!host) {
      host = document.createElement('div');
      host.className = 'spine-row spine-brand-fonts';
      host.setAttribute('data-spine-brand-fonts', '1');
      parentEl.appendChild(host);
    }
    const entries = [
      { key: 'headline', label: 'Headline' },
      { key: 'body', label: 'Body' },
    ].filter(function (e) { return palette.fonts[e.key]; });
    host.innerHTML =
      '<span class="spine-row-label">Brand type</span>' +
      entries.map(function (e) {
        const stack = palette.fonts[e.key];
        const short = (window.moreSpine && moreSpine.fontShortLabel)
          ? moreSpine.fontShortLabel(stack)
          : String(stack).split(',')[0].trim();
        return '<button type="button" class="spine-font-chip" data-stack="' + esc(stack) +
          '" title="' + esc(e.label + ' · ' + stack) + '" style="font-family:' + esc(stack) + '">' + esc(short) + '</button>';
      }).join('');
    host.querySelectorAll('.spine-font-chip').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        const stack = btn.dataset.stack;
        if (typeof onPick === 'function') onPick(stack);
        spineRecordFont(stack);
      });
    });
    return host;
  }

  function mountSpineColorHost(propEl, onPick) {
    if (!propEl) return;
    mountBrandColorRow(propEl, onPick);
    if (window.moreSpine && moreSpine.mountFrequentColors) {
      moreSpine.mountFrequentColors(propEl, onPick, { label: 'Often used', limit: 10, margin: '4px 0 0' });
    }
  }

  function mountSpineFontHost(propEl, onPick) {
    if (!propEl) return;
    mountBrandFontRow(propEl, onPick);
    if (window.moreSpine && moreSpine.mountFrequentFonts) {
      moreSpine.mountFrequentFonts(propEl, onPick, { label: 'Often used', limit: 8, margin: '4px 0 0' });
    }
  }

  function mountSpineInPageProps(page) {
    const bgProp = el.props.querySelector('#page-bg') && el.props.querySelector('#page-bg').closest('.prop');
    if (bgProp) {
      mountSpineColorHost(bgProp, function (hex) {
        const input = el.props.querySelector('#page-bg');
        if (input) input.value = hex;
        page.background = hex;
        spineRecordColor(hex);
        renderCanvas();
        renderPageList();
        scheduleSave();
        pushHistory();
      });
    }
    const brandHost = el.props.querySelector('#props-brand-spine');
    if (brandHost && window.MegstudioBrand && MegstudioBrand.paletteFromDoc) {
      const palette = MegstudioBrand.paletteFromDoc(doc);
      brandHost.innerHTML =
        '<p class="props-hint-sm">' + esc(palette.source === 'kit' ? 'Brand kit' : 'Theme') +
        ': <strong>' + esc(palette.label) + '</strong></p>' +
        '<div class="spine-row spine-brand-colors" data-static-brand="1">' +
        '<span class="spine-row-label">Colors</span>' +
        ['headline', 'body', 'accent', 'pageBg'].map(function (key) {
          const hex = palette.colors[key];
          if (!hex) return '';
          return '<button type="button" class="spine-swatch" data-apply="bg" data-hex="' + esc(hex) +
            '" title="' + esc(key + ' · ' + hex) + '" style="background:' + esc(hex) + '"></button>';
        }).join('') + '</div>' +
        '<div class="spine-row spine-brand-fonts" data-static-brand="1">' +
        '<span class="spine-row-label">Fonts</span>' +
        ['headline', 'body'].map(function (key) {
          const stack = palette.fonts[key];
          if (!stack) return '';
          const short = (window.moreSpine && moreSpine.fontShortLabel)
            ? moreSpine.fontShortLabel(stack) : String(stack).split(',')[0].trim();
          return '<span class="spine-font-chip is-static" style="font-family:' + esc(stack) + '" title="' + esc(stack) + '">' + esc(short) + '</span>';
        }).join('') + '</div>' +
        '<div class="prop-row page-btns">' +
        '<button type="button" class="tb-btn" id="prop-brand-apply">Apply kit…</button>' +
        '<button type="button" class="tb-btn" id="prop-brand-save">Save kit…</button>' +
        '</div>';
      brandHost.querySelectorAll('.spine-swatch[data-apply="bg"]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const hex = btn.dataset.hex;
          const input = el.props.querySelector('#page-bg');
          if (input) input.value = hex;
          page.background = hex;
          spineRecordColor(hex);
          renderCanvas();
          renderPageList();
          scheduleSave();
          pushHistory();
        });
      });
      const applyBtn = brandHost.querySelector('#prop-brand-apply');
      if (applyBtn && MegstudioBrand.openBrandKitPicker) {
        applyBtn.addEventListener('click', function () {
          MegstudioBrand.openBrandKitPicker(doc, function (label) {
            commitChange();
            setSaveStatus('', 'Brand: ' + label);
          });
        });
      }
      const saveBtn = brandHost.querySelector('#prop-brand-save');
      if (saveBtn && MegstudioBrand.saveBrandKitFromDoc) {
        saveBtn.addEventListener('click', async function () {
          const name = await inspectPrompt('Brand kit name', doc.mastheadText || 'My publication');
          if (!name) return;
          MegstudioBrand.saveBrandKitFromDoc(doc, name.trim() || 'My brand');
          setSaveStatus('', 'Brand kit saved');
          renderProps();
        });
      }
      if (window.moreSpine && moreSpine.mountFrequentColors) {
        moreSpine.mountFrequentColors(brandHost, function (hex) {
          const input = el.props.querySelector('#page-bg');
          if (input) input.value = hex;
          page.background = hex;
          spineRecordColor(hex);
          renderCanvas();
          renderPageList();
          scheduleSave();
          pushHistory();
        }, { label: 'Often used', limit: 10, margin: '8px 0 0' });
      }
    }
  }

  function mountSpineInBlockProps(b) {
    const colorProp = el.props.querySelector('#prop-color') && el.props.querySelector('#prop-color').closest('.prop');
    if (colorProp) {
      mountSpineColorHost(colorProp, function (hex) {
        const input = el.props.querySelector('#prop-color');
        if (input) input.value = hex;
        patchBlock(b, { color: hex });
        spineRecordColor(hex);
      });
    }
    const fillProp = el.props.querySelector('#prop-fill') && el.props.querySelector('#prop-fill').closest('.prop');
    if (fillProp) {
      mountSpineColorHost(fillProp, function (hex) {
        const input = el.props.querySelector('#prop-fill');
        if (input) input.value = hex;
        patchBlock(b, { fill: hex });
        spineRecordColor(hex);
      });
    }
    const strokeProp = el.props.querySelector('#prop-stroke') && el.props.querySelector('#prop-stroke').closest('.prop');
    if (strokeProp) {
      mountSpineColorHost(strokeProp, function (hex) {
        const input = el.props.querySelector('#prop-stroke');
        if (input) input.value = hex;
        patchBlock(b, { stroke: hex });
        spineRecordColor(hex);
      });
    }
    const chartColorProp = el.props.querySelector('#prop-chart-color') && el.props.querySelector('#prop-chart-color').closest('.prop');
    if (chartColorProp) {
      mountSpineColorHost(chartColorProp, function (hex) {
        const input = el.props.querySelector('#prop-chart-color');
        if (input) input.value = hex;
        patchBlock(b, { chartColor: hex });
        spineRecordColor(hex);
      });
    }
    const fontProp = el.props.querySelector('#prop-font') && el.props.querySelector('#prop-font').closest('.prop');
    if (fontProp) {
      mountSpineFontHost(fontProp, function (stack) {
        const sel = el.props.querySelector('#prop-font');
        ensureFontSelectOption(sel, stack);
        if (sel) sel.value = stack;
        patchBlock(b, { fontFamily: stack });
        spineRecordFont(stack);
      });
    }
  }

  function patchBlock(b, props, record, opts) {
    opts = opts || {};
    const page = blocksPage();
    if (window.MegstudioLayers && page) {
      if (MegstudioLayers.layerState(page, b).locked && Object.keys(props).some(function (key) { return key !== 'locked' && key !== 'layerHidden'; })) {
        setSaveStatus('', 'Unlock this layer or its group before editing');
        return;
      }
      MegstudioLayers.transformGroup(page, b, props);
    }
    Object.assign(b, props);
    if (window.MegstudioLayers && page) MegstudioLayers.syncGroupBounds(page);
    if (b.componentId && window.MegstudioLayout) {
      MegstudioLayout.pushComponentEdits(doc, b);
    }
    if (record !== false) pushHistory();
    if (!el.pageStage || !el.pageStage.querySelector('.inline-editor')) {
      renderCanvas();
    }
    renderPageList();
    renderLayerList();
    if (!opts.skipProps) renderProps();
    scheduleSave();
  }

  function renderPageProps() {
    const page = currentPage();
    if (!page) return;
    const issue = doc.issue || {};
    const masters = doc.masters || [];
    const issueOpen = propsFocus === 'issue';
    const issueBody =
      '<div class="prop"><label>Publication</label><input id="issue-pub" type="text" value="' + esc(issue.publication || doc.mastheadText || '') + '"/></div>' +
      '<div class="prop"><label>Cover line</label><input id="issue-cover-line" type="text" value="' + esc(issue.coverLine || '') + '"/></div>' +
      '<div class="prop-row"><div class="prop"><label>Volume</label><input id="issue-vol" type="text" value="' + esc(issue.volume || '') + '"/></div>' +
      '<div class="prop"><label>Number</label><input id="issue-num" type="text" value="' + esc(issue.number || '') + '"/></div></div>' +
      '<div class="prop-row"><div class="prop"><label>Date</label><input id="issue-date" type="text" value="' + esc(issue.date || '') + '"/></div>' +
      '<div class="prop"><label>Price</label><input id="issue-price" type="text" value="' + esc(issue.price || '') + '"/></div></div>';
    const docBody =
      '<div class="prop"><label>Theme</label><select id="prop-doc-theme">' +
      MegstudioData.THEMES.map(function (t) {
        return '<option value="' + t.id + '"' + ((doc.theme || 'classic') === t.id ? ' selected' : '') + '>' + esc(t.label) + '</option>';
      }).join('') + '</select></div>' +
      '<div class="prop"><label><input type="checkbox" id="prop-auto-toc"' + (doc.autoToc ? ' checked' : '') + '/> Auto-update TOC on page changes</label></div>' +
      '<div class="prop"><label><input type="checkbox" id="prop-running-header"' + (doc.runningHeader !== false ? ' checked' : '') + '/> Running headers on inside pages</label></div>';
    const brandSpineBody = '<div id="props-brand-spine" class="props-brand-spine"></div>';
    const master = page.masterId ? MegstudioData.getMaster(doc, page.masterId) : null;
    const masterUses = master && MegstudioData.pagesUsingMaster
      ? MegstudioData.pagesUsingMaster(doc, page.masterId).length
      : 0;
    const masterSpreadBody =
      '<div class="prop"><label>Master</label><select id="page-master"><option value="">None</option>' +
      masters.map(function (m) {
        return '<option value="' + m.id + '"' + (page.masterId === m.id ? ' selected' : '') + '>' + esc(m.name) + '</option>';
      }).join('') + '</select></div>' +
      '<p class="props-hint-sm">' +
      (master
        ? esc(master.name) + ' applies to ' + masterUses + ' page' + (masterUses === 1 ? '' : 's') + '.'
        : 'Masters share folio, headers, and repeating chrome across pages.') +
      '</p>' +
      '<div class="prop-row page-btns">' +
      '<button type="button" class="tb-btn" id="page-edit-master"' + (!page.masterId ? ' disabled' : '') + '>Edit master</button>' +
      '<button type="button" class="tb-btn" id="page-save-master">Save as master</button>' +
      '</div>' +
      '<div class="prop"><label>Spread role</label><select id="page-spread-role">' +
      '<option value="single"' + (page.spreadRole === 'single' ? ' selected' : '') + '>Single (cover)</option>' +
      '<option value="left"' + (page.spreadRole === 'left' ? ' selected' : '') + '>Left page</option>' +
      '<option value="right"' + (page.spreadRole === 'right' ? ' selected' : '') + '>Right page</option>' +
      '</select></div>' +
      '<div class="prop-row page-btns">' +
      '<button type="button" class="tb-btn" id="page-toggle-spread">' +
      (spreadMode ? 'Exit spread view' : 'View facing spread') +
      '</button></div>';
    const pageMoreBody =
      '<div class="prop"><label>Margin guide (px)</label><input id="page-margin" type="number" min="0" max="200" value="' + (page.margin || 56) + '"/></div>' +
      '<div class="prop"><label>Approval status</label><select id="page-approval">' +
      (window.MegstudioWorkflow ? MegstudioWorkflow.APPROVAL_STATUSES : ['draft', 'proof', 'approved']).map(function (s) {
        const label = MegstudioWorkflow ? (MegstudioWorkflow.APPROVAL_LABELS[s] || s) : s;
        return '<option value="' + s + '"' + ((page.approvalStatus || 'draft') === s ? ' selected' : '') + '>' + esc(label) + '</option>';
      }).join('') + '</select></div>' +
      '<div class="prop"><label><input type="checkbox" id="page-edit-lock"' + (page.editLocked ? ' checked' : '') + '/> Lock page from edits</label></div>';
    const designHtml =
      '<p class="props-empty-lead">Nothing selected. Edit this page, or click a block on the canvas.</p>' +
      '<h3>Page</h3>' +
      '<div class="prop"><label>Name</label><input id="page-name" type="text" value="' + esc(page.name) + '"/></div>' +
      '<div class="prop"><label>Background</label><input id="page-bg" type="color" value="' + (page.background && page.background.startsWith('#') ? page.background : '#ffffff') + '"/></div>' +
      propsDetails('Brand & type', brandSpineBody, true, 'props-brand-type') +
      propsDetails('Master & spread', masterSpreadBody, true, 'props-master-spread') +
      propsDetails('More page options', pageMoreBody, !!(page.editLocked)) +
      propsDetails('Issue', issueBody, issueOpen, 'props-issue') +
      propsDetails('Document', docBody, false);
    const textHtml =
      '<p class="props-hint">Select a text block to edit typography, or use the Text tool to place a frame.</p>' +
      '<div class="prop"><label>Text style preset</label><select id="page-style-pick"><option value="">—</option>' +
      (doc.textStyles || []).map(function (s) {
        return '<option value="' + s.id + '">' + esc(s.name) + '</option>';
      }).join('') + '</select></div>' +
      '<button type="button" class="tb-btn full" id="page-open-styles">Manage text styles</button>';
    const insertBody =
      '<div class="add-blocks">' +
      BLOCK_TYPES.map(function (t) {
        return '<button type="button" class="chip" data-add="' + t + '">' + t + '</button>';
      }).join('') +
      '<button type="button" class="chip chip-upload" data-upload>Upload image</button>' +
      '<button type="button" class="chip chip-upload" data-assets>Open assets</button>' +
      '<button type="button" class="chip chip-upload" data-library>From Library</button>' +
      '</div>';
    const arrangeHtml =
      '<div class="prop-row page-btns">' +
      '<button type="button" class="tb-btn" id="page-dup">Duplicate page</button>' +
      '<button type="button" class="tb-btn danger" id="page-del"' + (doc.pages.length <= 1 ? ' disabled' : '') + '>Delete page</button>' +
      '</div>' +
      propsDetails('Page tools',
        '<div class="prop-row page-btns">' +
        '<button type="button" class="tb-btn" id="page-sync-num">Sync page #s</button>' +
        '<button type="button" class="tb-btn" id="page-sync-toc">Update TOC</button>' +
        '</div>', false) +
      propsDetails('Insert block', insertBody, false);
    el.props.innerHTML = propsPane('design', designHtml) + propsPane('text', textHtml) + propsPane('arrange', arrangeHtml);
    updatePropsTabState(false);
    setPropsTab(propsTab === 'text' ? 'design' : propsTab);
    syncChromeContext();
    if (issueOpen) {
      const issueEl = el.props.querySelector('#props-issue');
      if (issueEl) {
        issueEl.open = true;
        const first = issueEl.querySelector('input');
        if (first) setTimeout(function () { first.focus(); }, 0);
      }
      propsFocus = null;
    }

    el.props.querySelector('#prop-doc-theme').addEventListener('change', function (e) {
      applyTheme(e.target.value);
      if (el.themeSelect) el.themeSelect.value = e.target.value;
    });
    el.props.querySelector('#prop-auto-toc').addEventListener('change', function (e) {
      doc.autoToc = e.target.checked;
      scheduleSave();
    });
    el.props.querySelector('#prop-running-header').addEventListener('change', function (e) {
      doc.runningHeader = e.target.checked;
      if (window.MegstudioMagazine && doc.runningHeader && doc.mastheadText) {
        MegstudioMagazine.manageHeadersFooters(doc, doc.mastheadText);
      }
      commitChange();
    });
    const pubInput = el.props.querySelector('#issue-pub');
    if (pubInput) {
      pubInput.addEventListener('change', function (e) {
        if (!doc.issue) doc.issue = {};
        doc.issue.publication = e.target.value.trim();
        doc.mastheadText = doc.issue.publication;
        afterStructureChange();
        commitChange();
      });
    }
    const coverInput = el.props.querySelector('#issue-cover-line');
    if (coverInput) {
      coverInput.addEventListener('change', function (e) {
        if (!doc.issue) doc.issue = {};
        doc.issue.coverLine = e.target.value.trim();
        commitChange();
      });
    }
    ['vol', 'num', 'date', 'price'].forEach(function (k) {
      const node = el.props.querySelector('#issue-' + k);
      if (!node) return;
      node.addEventListener('change', function (e) {
        if (!doc.issue) doc.issue = {};
        doc.issue[k === 'vol' ? 'volume' : k === 'num' ? 'number' : k] = e.target.value;
        afterStructureChange();
        commitChange();
      });
    });
    el.props.querySelector('#page-master').addEventListener('change', function (e) {
      page.masterId = e.target.value || null;
      commitChange();
    });
    el.props.querySelector('#page-edit-master') && el.props.querySelector('#page-edit-master').addEventListener('click', function () {
      if (page.masterId) enterMasterEdit(page.masterId);
    });
    el.props.querySelector('#page-spread-role') && el.props.querySelector('#page-spread-role').addEventListener('change', function (e) {
      page.spreadRole = e.target.value;
      commitChange();
    });
    el.props.querySelector('#page-toggle-spread') && el.props.querySelector('#page-toggle-spread').addEventListener('click', function () {
      const btn = document.getElementById('btn-toggle-spread');
      if (btn) btn.click();
      else {
        spreadMode = !spreadMode;
        syncSpreadChrome();
        fitZoom();
      }
    });
    el.props.querySelector('#page-approval') && el.props.querySelector('#page-approval').addEventListener('change', function (e) {
      page.approvalStatus = e.target.value;
      commitChange();
    });
    el.props.querySelector('#page-edit-lock') && el.props.querySelector('#page-edit-lock').addEventListener('change', function (e) {
      page.editLocked = e.target.checked;
      commitChange();
    });
    el.props.querySelector('#page-save-master') && el.props.querySelector('#page-save-master').addEventListener('click', async function () {
      const name = await inspectPrompt('Master name', page.name + ' master');
      if (!name) return;
      const m = MegstudioData.createMaster(name, page.blocks);
      doc.masters.push(m);
      page.masterId = m.id;
      commitChange();
      setSaveStatus('', 'Master saved');
    });
    el.props.querySelector('#page-style-pick').addEventListener('change', function (e) {
      const b = selectedBlock();
      if (!b || !e.target.value) return;
      MegstudioData.applyTextStyle(b, e.target.value, doc);
      commitChange();
    });
    el.props.querySelector('#page-name').addEventListener('change', function (e) {
      page.name = e.target.value.trim() || page.name;
      commitChange();
    });
    el.props.querySelector('#page-bg').addEventListener('input', function (e) {
      page.background = e.target.value;
      renderCanvas();
      renderPageList();
      scheduleSave();
    });
    el.props.querySelector('#page-bg').addEventListener('change', function (e) {
      spineRecordColor(e.target.value);
      pushHistory();
    });
    el.props.querySelector('#page-margin').addEventListener('change', function (e) {
      page.margin = parseInt(e.target.value, 10) || 56;
      commitChange();
    });
    el.props.querySelector('#page-dup').addEventListener('click', function () { duplicatePage(page.id); });
    el.props.querySelector('#page-del').addEventListener('click', function () { deletePage(page.id); });
    el.props.querySelector('#page-sync-num').addEventListener('click', function () {
      afterStructureChange();
      commitChange();
    });
    el.props.querySelector('#page-sync-toc').addEventListener('click', function () {
      MegstudioData.applyTocToDocument(doc);
      commitChange();
    });
    el.props.querySelectorAll('[data-add]').forEach(function (btn) {
      btn.addEventListener('click', function () { addBlock(btn.dataset.add); });
    });
    el.props.querySelector('[data-upload]').addEventListener('click', function () { triggerImageUpload(null); });
    el.props.querySelector('[data-assets]').addEventListener('click', function () { switchSidebarTab('assets'); });
    el.props.querySelector('[data-library]') && el.props.querySelector('[data-library]').addEventListener('click', function () {
      openLibraryPicker();
    });
    el.props.querySelector('#page-open-styles') && el.props.querySelector('#page-open-styles').addEventListener('click', async function () {
      switchSidebarTab('styles');
    });
    mountSpineInPageProps(page);
  }

  async function openLibraryPicker() {
    try {
      const r = await fetch(API + '/library', { headers: { Authorization: 'Bearer ' + TOKEN } });
      if (!r.ok) throw new Error();
      const d = await r.json();
      const items = (d.items || []).filter(function (it) {
        return it.kind === 'megstudio-block' || it.kind === 'component';
      });
      if (!items.length) { setSaveStatus('', 'No library blocks — save from dashboard Library'); return; }
      const names = items.map(function (it, i) { return (i + 1) + '. ' + it.name; }).join('\n');
      const pick = await inspectPrompt('Insert library block (enter number):\n' + names);
      if (!pick) return;
      const idx = parseInt(pick, 10) - 1;
      const item = items[idx];
      if (!item || !item.payload || !item.payload.block) return;
      const page = currentPage();
      const nb = MegstudioData.cloneBlock(item.payload.block);
      nb.zIndex = MegstudioData.nextZIndex(page);
      page.blocks.push(nb);
      selectedBlockId = nb.id;
      commitChange();
    } catch (_) {
      setSaveStatus('error', 'Library unavailable');
    }
  }

  async function createReaderShare() {
    if (window.MegstudioPublishDesk) {
      MegstudioPublishDesk.openPublishDesk(toolContext());
      return;
    }
    if (!fileId) {
      setSaveStatus('error', 'Save the magazine before publishing');
      return;
    }
    if (window.MegstudioPublish) {
      const issues = MegstudioPublish.publishChecklist(doc);
      const errors = issues.filter(function (i) { return i.level === 'error'; });
      if (errors.length) {
        setSaveStatus('error', errors[0].msg);
        MegstudioPublish.openPublishModal(doc, toolContext());
        return;
      }
      MegstudioPublish.prepareForPublish(doc);
    }
    await save();
    try {
      let readerUrl = '';
      let hostedUrl = '';
      if (window.MegstudioPlatform) {
        const pub = await MegstudioPlatform.publishEdition(toolContext());
        readerUrl = pub.edition && pub.edition.reader_url ? pub.edition.reader_url : '';
        hostedUrl = pub.edition && pub.edition.hosted_url ? pub.edition.hosted_url : '';
      } else {
        const r = await fetch(API + '/files/' + fileId + '/editions/publish', {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
          body: '{}',
        });
        if (!r.ok) throw new Error('Publish failed');
        const d = await r.json();
        readerUrl = d.edition && d.edition.reader_url ? d.edition.reader_url : '';
        hostedUrl = d.edition && d.edition.hosted_url ? d.edition.hosted_url : '';
      }
      if (!doc.publish) doc.publish = {};
      doc.publish.readerUrl = readerUrl;
      doc.publish.hostedUrl = hostedUrl;
      if (hostedUrl) doc.publish.feedUrl = hostedUrl.replace(/\/read$/, '/feed');
      scheduleSave();
      const copyUrl = hostedUrl || readerUrl;
      if (copyUrl && navigator.clipboard) {
        await navigator.clipboard.writeText(copyUrl);
        setSaveStatus('', 'Hosted edition published · link copied');
      } else {
        await inspectCopy('Hosted edition link', copyUrl);
        setSaveStatus('', 'Hosted edition published');
      }
    } catch (err) {
      setSaveStatus('error', err.message || 'Publish failed');
    }
  }

  async function runPublishPackage() {
    if (!fileId) {
      setSaveStatus('error', 'Save the magazine before publishing');
      return;
    }
    if (window.MegstudioPublish) MegstudioPublish.prepareForPublish(doc);
    await save();
    setSaveStatus('saving', 'Building publish package…');
    try {
      await createReaderShare();
      if (window.MegstudioEpub) {
        await MegstudioEpub.downloadEpub(doc, fileName);
      }
      await downloadServerPrintPdf({ marks: true });
      setSaveStatus('', 'Publish package: reader link, EPUB, print PDF');
    } catch (err) {
      setSaveStatus('error', err.message || 'Publish package failed');
    }
  }

  async function createShareLink() {
    if (!fileId) return;
    try {
      const r = await fetch(API + '/files/' + fileId + '/shares', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'viewer', label: 'Magazine preview' }),
      });
      if (!r.ok) throw new Error();
      const d = await r.json();
      const url = d.share && d.share.url ? d.share.url : '';
      if (url && navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setSaveStatus('', 'Share link copied');
      } else {
        await inspectCopy('Share link', url);
      }
    } catch (_) {
      setSaveStatus('error', 'Share failed');
    }
  }

  async function pollJob(jobId, onStatus) {
    const maxAttempts = 120;
    for (let i = 0; i < maxAttempts; i++) {
      const r = await fetch(API + '/jobs/' + jobId, {
        headers: { Authorization: 'Bearer ' + TOKEN },
      });
      const data = await r.json().catch(function () { return {}; });
      if (!r.ok) throw new Error(data.error || 'Job status failed');
      const job = data.job;
      if (onStatus) onStatus(job);
      if (job.status === 'succeeded') return job;
      if (job.status === 'failed' || job.status === 'cancelled') {
        throw new Error(job.error || 'Job failed');
      }
      await new Promise(function (resolve) { setTimeout(resolve, 1500); });
    }
    throw new Error('PDF job timed out');
  }

  async function downloadJobArtifact(job, downloadName) {
    const r = await fetch(API + '/jobs/' + job.id + '/download', {
      headers: { Authorization: 'Bearer ' + TOKEN },
    });
    if (!r.ok) {
      const err = await r.json().catch(function () { return {}; });
      throw new Error(err.error || 'Download failed');
    }
    const blob = await r.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = downloadName || (job.result && job.result.filename) || 'download.pdf';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function shipPrintProof() {
    if (!window.MegstudioProof) {
      downloadServerPrintPdf({ marks: true });
      return;
    }
    MegstudioProof.openProofChecklist(doc, {
      onPrepare: function () {
        if (window.MegstudioColor) MegstudioColor.preparePrintIntent(doc);
        const bleedBtn = document.getElementById('btn-toggle-bleed');
        if (bleedBtn) bleedBtn.classList.add('active');
        commitChange();
        render();
      },
      onShip: async function () {
        if (window.MegstudioColor) MegstudioColor.preparePrintIntent(doc);
        downloadServerPrintPdf({ marks: true });
      },
    });
  }

  async function downloadPdfx(version) {
    if (!fileId) {
      setSaveStatus('error', 'Save the magazine before PDF/X export');
      return;
    }
    const v = version === '4' ? '4' : '1a';
    if (window.MegstudioPdfx) MegstudioPdfx.enablePdfxIntent(doc, v);
    if (window.MegstudioPreflight) MegstudioPreflight.stampPreflight(doc);
    await save();
    setSaveStatus('saving', 'PDF/X-' + v + '-intent…');
    try {
      const q = ['marks=1', 'pdfx=' + encodeURIComponent(v), 'sync=1'];
      if (doc.printExport && doc.printExport.preset) {
        q.push('preset=' + encodeURIComponent(doc.printExport.preset));
      }
      const r = await fetch(API + '/files/' + fileId + '/export/pdf?' + q.join('&'), {
        headers: { Authorization: 'Bearer ' + TOKEN },
      });
      if (!r.ok) {
        const err = await r.json().catch(function () { return {}; });
        throw new Error(err.error || 'PDF/X export failed');
      }
      const blob = await r.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = (fileName || 'edition').replace(/[^\w\-]+/g, '-') + '-pdfx' + v + '.pdf';
      a.click();
      URL.revokeObjectURL(a.href);
      setSaveStatus('', 'PDF/X-' + v + '-intent downloaded');
    } catch (err) {
      setSaveStatus('error', err.message || 'PDF/X export failed');
    }
  }

  async function downloadPressPackage() {
    if (!fileId) {
      setSaveStatus('error', 'Save the magazine before press package export');
      return;
    }
    if (window.MegstudioPackage) MegstudioPackage.normalizePackageDoc(doc);
    if (window.MegstudioPreflight) MegstudioPreflight.stampPreflight(doc);
    await save();
    setSaveStatus('saving', 'Building press package…');
    try {
      const pkg = doc.pressPackage || {};
      const q = [];
      if (pkg.impose) q.push('impose=' + encodeURIComponent(pkg.impose));
      if (pkg.creep) q.push('creep=' + encodeURIComponent(pkg.creep));
      const qs = q.length ? '?' + q.join('&') : '';
      const r = await fetch(API + '/files/' + fileId + '/export/press-package' + qs, {
        headers: { Authorization: 'Bearer ' + TOKEN },
      });
      if (!r.ok) {
        const err = await r.json().catch(function () { return {}; });
        throw new Error(err.error || 'Press package failed');
      }
      const blob = await r.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = (fileName || 'edition').replace(/[^\w\-]+/g, '-') + '-press.zip';
      a.click();
      URL.revokeObjectURL(a.href);
      setSaveStatus('', 'Press package downloaded');
    } catch (err) {
      setSaveStatus('error', err.message || 'Press package failed');
    }
  }

  async function downloadRipPackage() {
    if (!fileId) {
      setSaveStatus('error', 'Save the magazine before RIP package export');
      return;
    }
    if (window.MegstudioRip) {
      MegstudioRip.normalizeRipDoc(doc);
      const report = MegstudioRip.validatePdfxAgainstProfile(doc);
      if (!report.ok) {
        MegstudioRip.openRipDesk(doc, toolContext());
        setSaveStatus('', 'Fix RIP blockers before download');
        return;
      }
    }
    if (window.MegstudioPackage) MegstudioPackage.normalizePackageDoc(doc);
    if (window.MegstudioPreflight) MegstudioPreflight.stampPreflight(doc);
    await save();
    setSaveStatus('saving', 'Building RIP package…');
    try {
      const pkg = doc.pressPackage || {};
      const q = [];
      if (pkg.impose) q.push('impose=' + encodeURIComponent(pkg.impose));
      if (pkg.creep) q.push('creep=' + encodeURIComponent(pkg.creep));
      const qs = q.length ? '?' + q.join('&') : '';
      const r = await fetch(API + '/files/' + fileId + '/export/rip-package' + qs, {
        headers: { Authorization: 'Bearer ' + TOKEN },
      });
      if (!r.ok) {
        const err = await r.json().catch(function () { return {}; });
        throw new Error(err.error || 'RIP package failed');
      }
      const blob = await r.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = (fileName || 'edition').replace(/[^\w\-]+/g, '-') + '-rip.zip';
      a.click();
      URL.revokeObjectURL(a.href);
      setSaveStatus('', 'RIP package downloaded');
    } catch (err) {
      setSaveStatus('error', err.message || 'RIP package failed');
    }
  }

  async function downloadServerPrintPdf(extraOpts) {
    if (!fileId) {
      setSaveStatus('error', 'Save the magazine before server PDF export');
      return;
    }
    const btn = document.getElementById('btn-server-pdf');
    if (btn) btn.disabled = true;
    const impose = extraOpts && extraOpts.impose ? extraOpts.impose : '';
    const label = impose === 'booklet' ? 'Booklet PDF…' : (impose === '2up' ? '2-up PDF…' : 'Server PDF…');
    setSaveStatus('saving', label);
    try {
      if (window.MegstudioPrintshop) {
        MegstudioPrintshop.normalizePrintshopDoc(doc);
        if (impose) doc.printExport.impose = impose;
      }
      const marks = extraOpts && extraOpts.marks != null ? extraOpts.marks : true;
      const q = window.MegstudioPrintshop
        ? MegstudioPrintshop.buildExportQuery(doc, Object.assign({ marks: marks }, extraOpts || {}))
        : '?marks=' + (marks ? '1' : '0') + (impose ? '&impose=' + impose : '');
      const r = await fetch(API + '/files/' + fileId + '/export/pdf' + q, {
        headers: { Authorization: 'Bearer ' + TOKEN },
      });
      const ct = (r.headers.get('content-type') || '');
      if (r.status === 202 || ct.includes('application/json')) {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || 'PDF failed');
        setSaveStatus('saving', 'Rendering PDF…');
        const job = await pollJob(data.job_id, function (j) {
          if (j.status === 'queued') setSaveStatus('saving', 'PDF queued…');
          else if (j.status === 'running') setSaveStatus('saving', 'Rendering PDF…');
        });
        const suffix = impose ? '-' + impose : '';
        const name = (fileName || 'magazine').replace(/[^\w\-]+/g, '-').toLowerCase() + suffix + '.pdf';
        await downloadJobArtifact(job, name);
      } else {
        if (!r.ok) {
          const err = await r.json().catch(function () { return {}; });
          throw new Error(err.error || 'PDF failed');
        }
        const blob = await r.blob();
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        const suffix = impose ? '-' + impose : '';
        a.download = (fileName || 'magazine').replace(/[^\w\-]+/g, '-').toLowerCase() + suffix + '.pdf';
        a.click();
        URL.revokeObjectURL(a.href);
      }
      setSaveStatus('', impose ? 'Imposed PDF saved' : 'Server PDF saved');
      scheduleSave();
    } catch (err) {
      setSaveStatus('error', err.message || 'Server PDF failed');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  async function downloadServerPdf() {
    if (!fileId) return;
    const btn = document.getElementById('btn-server-pdf');
    if (btn) btn.disabled = true;
    setSaveStatus('saving', 'Server PDF…');
    try {
      const marks = await MoreDialog.confirm('Include crop marks and bleed on server PDF?') ? true : false;
      if (window.MegstudioPrintshop) MegstudioPrintshop.normalizePrintshopDoc(doc);
      const q = window.MegstudioPrintshop
        ? MegstudioPrintshop.buildExportQuery(doc, { marks: marks })
        : '?marks=' + (marks ? '1' : '0');
      const r = await fetch(API + '/files/' + fileId + '/export/pdf' + q, {
        headers: { Authorization: 'Bearer ' + TOKEN },
      });
      const ct = (r.headers.get('content-type') || '');
      if (r.status === 202 || ct.includes('application/json')) {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || 'PDF failed');
        setSaveStatus('saving', 'Rendering PDF…');
        const job = await pollJob(data.job_id);
        await downloadJobArtifact(job, (fileName || 'magazine').replace(/[^\w\-]+/g, '-').toLowerCase() + '.pdf');
      } else {
        if (!r.ok) {
          const err = await r.json().catch(function () { return {}; });
          throw new Error(err.error || 'PDF failed');
        }
        const blob = await r.blob();
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = (fileName || 'magazine').replace(/[^\w\-]+/g, '-').toLowerCase() + '.pdf';
        a.click();
        URL.revokeObjectURL(a.href);
      }
      setSaveStatus('', 'Server PDF saved');
    } catch (err) {
      setSaveStatus('error', err.message || 'Server PDF failed');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function toggleProofMode() {
    proofMode = !proofMode;
    const btn = document.getElementById('btn-proof');
    if (btn) btn.classList.toggle('active', proofMode);
    syncMenuChecks();
    renderCanvas();
    setSaveStatus('', proofMode ? 'Proofing mode on' : 'Proofing mode off');
  }

  function bindWorkflowCanvasHandlers() {
    if (!el.pageStage || !window.MegstudioWorkflow) return;
    el.pageStage.querySelectorAll('.comment-pin').forEach(function (pin) {
      pin.addEventListener('click', async function (e) {
        e.stopPropagation();
        MegstudioWorkflow.openCommentThread(doc, pin.dataset.commentId, function () { commitChange(); });
      });
    });
    const commentMode = MegstudioWorkflow.isCommentPlaceMode();
    const placeMode = proofMode || commentMode;
    if (!placeMode) return;
    el.pageStage.querySelectorAll('.page-stage, .spread-page').forEach(function (stage) {
      stage.addEventListener('dblclick', async function onWorkflowClick(e) {
        if (e.target.closest('.block') || e.target.closest('.comment-pin') || e.target.closest('.proof-pin')) return;
        if (!e.target.classList.contains('page-bg') && !e.target.classList.contains('page-stage') && !e.target.closest('.page-bg')) return;
        const pageNode = e.currentTarget;
        const pageId = pageNode.dataset.pageId || currentPageId;
        const page = doc.pages.find(function (p) { return p.id === pageId; }) || currentPage();
        if (!page || page.editLocked) return;
        const rect = pageNode.getBoundingClientRect();
        const x = Math.round((e.clientX - rect.left) / zoom);
        const y = Math.round((e.clientY - rect.top) / zoom);
        if (proofMode) {
          await addProofNote(x, y);
          return;
        }
        if (commentMode) {
          const text = await inspectPrompt('Comment');
          if (text == null || !text.trim()) return;
          MegstudioWorkflow.addComment(doc, page.id, x, y, text.trim());
          commitChange();
        }
      });
    });
  }

  async function addProofNote(x, y) {
    const page = currentPage();
    if (!page) return;
    const text = await inspectPrompt('Proof note');
    if (text == null || !text.trim()) return;
    if (!doc.proofNotes) doc.proofNotes = [];
    doc.proofNotes.push({
      id: MegstudioData.uid('proof'),
      pageId: page.id,
      x: x, y: y,
      text: text.trim(),
      createdAt: new Date().toISOString(),
    });
    commitChange();
  }

  function renderProps() {
    const b = selectedBlock();
    if (!b) {
      renderPageProps();
      return;
    }

    const isText = TEXT_TYPES.indexOf(b.type) >= 0
      || (b.type === 'shape' && window.MegstudioShapes && MegstudioShapes.acceptsText(b));
    const chain = (b.type === 'body' && window.MegstudioThread) ? MegstudioThread.getChain(doc, b.id) : [];
    const threadInfo = chain.length > 1
      ? '<div class="prop thread-info">Text thread: ' + chain.length + ' linked frames</div>'
      : (b.threadNext ? '<div class="prop thread-info">Linked to next frame ↳</div>' : '');
    const filterOpts = window.MegstudioImages
      ? MegstudioImages.FILTER_PRESETS.map(function (p) {
        return '<option value="' + esc(p.id) + '"' + ((b.imageFilter || '') === p.id ? ' selected' : '') + '>' + esc(p.label) + '</option>';
      }).join('')
      : '';
    const maskOpts = window.MegstudioImages
      ? MegstudioImages.MASK_PRESETS.map(function (p) {
        return '<option value="' + esc(p.id) + '"' + ((b.imageMask || '') === p.id ? ' selected' : '') + '>' + esc(p.label) + '</option>';
      }).join('')
      : '';
    const layoutFieldsHtml = window.MegstudioLayout
      ? propsDetails('Layout anchors',
        '<div class="prop-row">' +
        '<div class="prop"><label>Anchor H</label><select id="prop-anchor-h">' +
        ['', 'left', 'center', 'right'].map(function (a) {
          return '<option value="' + a + '"' + ((b.anchorH || '') === a ? ' selected' : '') + '>' + (a || 'none') + '</option>';
        }).join('') + '</select></div>' +
        '<div class="prop"><label>Anchor V</label><select id="prop-anchor-v">' +
        ['', 'top', 'center', 'bottom'].map(function (a) {
          return '<option value="' + a + '"' + ((b.anchorV || '') === a ? ' selected' : '') + '>' + (a || 'none') + '</option>';
        }).join('') + '</select></div></div>' +
        '<div class="prop-row">' +
        '<div class="prop"><label>Constraint H</label><select id="prop-constraint-h">' +
        ['fixed', 'stretch'].map(function (a) {
          return '<option value="' + a + '"' + ((b.constraintH || 'fixed') === a ? ' selected' : '') + '>' + a + '</option>';
        }).join('') + '</select></div>' +
        '<div class="prop"><label>Constraint V</label><select id="prop-constraint-v">' +
        ['fixed', 'stretch'].map(function (a) {
          return '<option value="' + a + '"' + ((b.constraintV || 'fixed') === a ? ' selected' : '') + '>' + a + '</option>';
        }).join('') + '</select></div></div>' +
        (b.componentId ? '<div class="prop thread-info">Linked component</div>' : '') +
        '<div class="prop-row page-btns">' +
        '<button type="button" class="tb-btn" id="prop-link-component">Link component</button>' +
        '<button type="button" class="tb-btn" id="prop-save-section">Save as section</button>' +
        '</div>', !!(b.anchorH || b.anchorV || b.componentId))
      : '';
    const layerFieldsHtml = propsDetails('Layer & versions',
      '<div class="prop-row">' +
      '<div class="prop"><label>Layer name</label><input id="prop-layer-name" type="text" value="' + esc(b.layerName || '') + '" placeholder="' + esc(MegstudioData.blockLabel(b)) + '"/></div>' +
      '<div class="prop"><label>Blend mode</label><select id="prop-blend">' +
      (window.MegstudioLayers ? MegstudioLayers.BLEND_MODES : ['normal']).map(function (m) {
        return '<option value="' + m + '"' + ((b.blendMode || 'normal') === m ? ' selected' : '') + '>' + m + '</option>';
      }).join('') + '</select></div></div>' +
      '<div class="prop-row page-btns">' +
      '<label><input type="checkbox" id="prop-layer-hidden"' + (b.layerHidden ? ' checked' : '') + '/> Hidden</label>' +
      '<button type="button" class="tb-btn" id="prop-layer-version-save">Save version</button>' +
      '<button type="button" class="tb-btn" id="prop-layer-version">History</button>' +
      '</div>', !!(b.layerHidden || (b.blendMode && b.blendMode !== 'normal')));
    const imageHtml = b.type === 'image'
      ? '<div class="prop"><label>Image URL</label><input id="prop-src" type="url" value="' + esc(b.src || '') + '" placeholder="https://…"/>' +
        '<button type="button" class="tb-btn upload-btn" id="prop-upload">Upload</button>' +
        '<button type="button" class="tb-btn upload-btn" id="prop-pick-asset">From library</button>' +
        '<button type="button" class="tb-btn upload-btn" id="prop-img-photolab">Edit photo · PhotoLab</button></div>' +
        '<div class="prop"><label>Fit</label><select id="prop-fit">' +
        ['cover', 'contain', 'fill'].map(function (f) {
          return '<option value="' + f + '"' + ((b.objectFit || 'cover') === f ? ' selected' : '') + '>' + f + '</option>';
        }).join('') + '</select></div>' +
        propsDetails('Adjustments',
          '<div class="prop-row">' +
          '<div class="prop"><label>Filter</label><select id="prop-img-filter">' + filterOpts + '</select></div>' +
          '<div class="prop"><label>Mask</label><select id="prop-img-mask">' + maskOpts + '</select></div></div>' +
          '<div class="prop-row">' +
          '<div class="prop"><label>Brightness</label><input id="prop-brightness" type="range" min="0" max="200" value="' + (b.brightness != null ? b.brightness : 100) + '"/></div>' +
          '<div class="prop"><label>Contrast</label><input id="prop-contrast" type="range" min="0" max="200" value="' + (b.contrast != null ? b.contrast : 100) + '"/></div></div>' +
          '<div class="prop-row">' +
          '<div class="prop"><label>Saturation</label><input id="prop-saturation" type="range" min="0" max="200" value="' + (b.saturation != null ? b.saturation : 100) + '"/></div>' +
          '<div class="prop"><label>Blur (px)</label><input id="prop-blur" type="number" min="0" max="20" step="0.5" value="' + (b.blur || 0) + '"/></div></div>' +
          '<div class="prop-row">' +
          '<div class="prop"><label>Corner radius</label><input id="prop-img-radius" type="number" min="0" max="200" value="' + (b.borderRadius || 0) + '"/></div>' +
          '<div class="prop"><label>Shadow blur</label><input id="prop-shadow-blur" type="number" min="0" max="48" value="' + (b.shadowBlur || 0) + '"/></div></div>',
          !!(b.imageFilter || b.imageMask || b.blur || b.shadowBlur || b.borderRadius)) +
        propsDetails('Image tools',
          '<div class="prop-row page-btns">' +
          '<button type="button" class="tb-btn" id="prop-img-crop">Crop</button>' +
          '<button type="button" class="tb-btn" id="prop-img-bg">Remove BG</button>' +
          '<button type="button" class="tb-btn" id="prop-img-edge">Refine edge</button>' +
          '<button type="button" class="tb-btn" id="prop-img-smart">Smart fill</button>' +
          '</div>' +
          '<div class="prop-row page-btns">' +
          '<button type="button" class="tb-btn" id="prop-img-upscale">Upscale 2×</button>' +
          '<button type="button" class="tb-btn" id="prop-img-enhance">Auto enhance</button>' +
          '<button type="button" class="tb-btn" id="prop-img-compress">Compress</button>' +
          '</div>', false)
      : '';
    const tableTsv = (b.type === 'table' && window.MegstudioDataviz) ? MegstudioDataviz.tableToTsv(b.tableData) : '';
    const chartLines = (b.type === 'chart' && window.MegstudioDataviz)
      ? (function () {
        const nb = MegstudioDataviz.normalizeChartBlock(b);
        return (nb.chartLabels || []).map(function (l, i) {
          return (l || '') + ',' + (nb.chartValues[i] != null ? nb.chartValues[i] : 0);
        }).join('\n');
      })()
      : '';
    const tableHtml = b.type === 'table'
      ? '<div class="prop"><label>Table data (tab-separated rows)</label><textarea id="prop-table-data" rows="6" spellcheck="false">' + esc(tableTsv) + '</textarea></div>' +
        '<div class="prop-row">' +
        '<label><input type="checkbox" id="prop-table-header"' + (b.tableHeader !== false ? ' checked' : '') + '/> Header row</label>' +
        '<div class="prop"><label>Font size</label><input id="prop-table-fs" type="number" min="8" max="24" value="' + (b.fontSize || 12) + '"/></div></div>' +
        '<div class="prop-row page-btns">' +
        '<button type="button" class="tb-btn" id="prop-table-csv">Import CSV</button>' +
        '<button type="button" class="tb-btn" id="prop-table-add-row">Add row</button>' +
        '</div>'
      : '';
    const chartHtml = b.type === 'chart'
      ? '<div class="prop"><label>Chart type</label><select id="prop-chart-type">' +
        ['bar', 'line'].map(function (t) {
          return '<option value="' + t + '"' + ((b.chartType || 'bar') === t ? ' selected' : '') + '>' + t + '</option>';
        }).join('') + '</select></div>' +
        '<div class="prop"><label>Title</label><input id="prop-chart-title" type="text" value="' + esc(b.chartTitle || '') + '"/></div>' +
        '<div class="prop"><label>Data (label,value per line)</label><textarea id="prop-chart-data" rows="5" spellcheck="false">' + esc(chartLines) + '</textarea></div>' +
        '<div class="prop"><label>Accent color</label><input id="prop-chart-color" type="color" value="' + (b.chartColor && b.chartColor.startsWith('#') ? b.chartColor : '#000000') + '"/></div>'
      : '';
    const barcodeHtml = b.type === 'barcode'
      ? '<div class="prop"><label>Code</label><input id="prop-barcode" type="text" value="' + esc(b.barcodeValue || '') + '" placeholder="977123456789"/></div>' +
        '<div class="prop"><label>Symbology</label><select id="prop-barcode-format">' +
        '<option value="ean13"' + ((b.barcodeFormat || 'ean13') === 'ean13' ? ' selected' : '') + '>EAN-13</option>' +
        '<option value="upca"' + (b.barcodeFormat === 'upca' ? ' selected' : '') + '>UPC-A</option>' +
        '</select></div>' +
        '<p class="props-hint">Quiet zone is the white margin. Keep the block inside the trim.</p>'
      : '';
    const shapeHtml = b.type === 'shape'
      ? '<div class="prop"><label>Shape type</label><select id="prop-shape-kind">' +
        ['rect', 'ellipse', 'polygon', 'line', 'arrow', 'star', 'path'].map(function (k) {
          return '<option value="' + k + '"' + ((b.shapeKind || 'rect') === k ? ' selected' : '') + '>' + k + '</option>';
        }).join('') + '</select></div>' +
        '<div class="prop-row">' +
        '<div class="prop"><label>Fill</label><input id="prop-fill" type="color" value="' + (b.fill && b.fill.startsWith('#') ? b.fill : '#E5E7EB') + '"/></div>' +
        '<div class="prop"><label>Stroke</label><input id="prop-stroke" type="color" value="' + (b.stroke && b.stroke.startsWith('#') ? b.stroke : '#374151') + '"/></div></div>' +
        '<div class="prop-row">' +
        '<div class="prop"><label>Stroke width</label><input id="prop-stroke-w" type="number" min="0" max="24" value="' + (b.strokeWidth || 0) + '"/></div>' +
        ((b.shapeKind === 'rect') ? '<div class="prop"><label>Corner radius</label><input id="prop-radius" type="number" min="0" max="200" value="' + (b.borderRadius || 0) + '"/></div>' : '') +
        ((b.shapeKind === 'polygon') ? '<div class="prop"><label>Sides</label><input id="prop-sides" type="number" min="3" max="12" value="' + (b.sides || 6) + '"/></div>' : '') +
        ((b.shapeKind === 'star') ? '<div class="prop"><label>Points</label><input id="prop-star-pts" type="number" min="3" max="12" value="' + (b.starPoints || 5) + '"/></div>' : '') +
        '</div>' +
        '<button type="button" class="tb-btn" id="prop-save-shape-lib">Save to shape library</button>'
      : (b.type === 'divider'
        ? '<div class="prop"><label>Fill</label><input id="prop-fill" type="color" value="' + (b.fill && b.fill.startsWith('#') ? b.fill : '#E5E7EB') + '"/></div>'
        : '');
    const designHtml =
      '<div class="prop"><label>Type</label><select id="prop-type">' +
      BLOCK_TYPES.map(function (t) {
        return '<option value="' + t + '"' + (b.type === t ? ' selected' : '') + '>' + t + '</option>';
      }).join('') + '</select></div>' +
      imageHtml + barcodeHtml + tableHtml + chartHtml + shapeHtml +
      '<div class="prop-row">' +
      '<div class="prop"><label>X</label><input id="prop-x" type="number" value="' + b.x + '"/></div>' +
      '<div class="prop"><label>Y</label><input id="prop-y" type="number" value="' + b.y + '"/></div></div>' +
      '<div class="prop-row">' +
      '<div class="prop"><label>Width</label><input id="prop-w" type="number" value="' + b.width + '"/></div>' +
      '<div class="prop"><label>Height</label><input id="prop-h" type="number" value="' + b.height + '"/></div></div>' +
      '<div class="prop-row">' +
      '<div class="prop"><label>Opacity</label><input id="prop-opacity" type="range" min="0.1" max="1" step="0.05" value="' + (b.opacity != null ? b.opacity : 1) + '"/></div>' +
      '<div class="prop"><label>Rotate</label><input id="prop-rot" type="number" value="' + (b.rotation || 0) + '"/></div></div>';
    const fontOpts = window.MegstudioTypography
      ? MegstudioTypography.fontList(doc).map(function (f) {
        return '<option value="' + esc(f.stack) + '"' + ((b.fontFamily || '') === f.stack ? ' selected' : '') + '>' + esc(f.label) + '</option>';
      }).join('')
      : '';
    const otOpts = window.MegstudioTypography
      ? MegstudioTypography.OPENTYPE_PRESETS.map(function (p) {
        return '<option value="' + esc(p.id) + '"' + ((b.openTypeFeatures || '') === p.id ? ' selected' : '') + '>' + esc(p.label) + '</option>';
      }).join('')
      : '';
    const textHtml = isText
      ? '<div class="prop"><label>Text style</label><select id="prop-style">' +
        '<option value="">Custom</option>' +
        (doc.textStyles || []).map(function (s) {
          return '<option value="' + s.id + '"' + (b.textStyleId === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>';
        }).join('') + '</select></div>' +
        '<div class="prop"><label>Text</label><textarea id="prop-text" spellcheck="' + (b.spellCheck !== false ? 'true' : 'false') + '">' + esc(b.text || '') + '</textarea></div>' +
        threadInfo +
        (b.type === 'body'
          ? propsDetails('Text flow',
            '<div class="prop-row page-btns">' +
            '<button type="button" class="tb-btn" id="prop-thread-page">Link to next page</button>' +
            '<button type="button" class="tb-btn" id="prop-thread">Link on this page</button>' +
            '<button type="button" class="tb-btn" id="prop-auto-paginate-run">Auto paginate</button>' +
            '</div>' +
            '<div class="prop-row">' +
            '<label><input type="checkbox" id="prop-auto-paginate"' + (b.autoPaginate !== false ? ' checked' : '') + '/> Auto-create pages when text overflows</label>' +
            '</div>', !!(b.threadNext || chain.length > 1))
          : '') +
        '<div class="prop"><label>Font</label><select id="prop-font">' + fontOpts + '</select></div>' +
        '<div class="prop-row">' +
        '<div class="prop"><label>Size</label><input id="prop-fs" type="number" min="8" max="200" value="' + (b.fontSize || 14) + '"/></div>' +
        '<div class="prop"><label>Leading</label><input id="prop-leading" type="number" min="0.8" max="3" step="0.05" value="' + (b.lineHeight || 1.4) + '"/></div></div>' +
        '<div class="prop-row">' +
        '<div class="prop"><label>Align</label><select id="prop-align">' +
        ['left', 'center', 'right', 'justify'].map(function (a) {
          return '<option value="' + a + '"' + ((b.align || 'left') === a ? ' selected' : '') + '>' + a + '</option>';
        }).join('') + '</select></div>' +
        '<div class="prop"><label>Weight</label><select id="prop-weight"><option value="300"' + (b.fontWeight === 300 ? ' selected' : '') + '>Light</option><option value="400"' + ((b.fontWeight || 400) === 400 ? ' selected' : '') + '>Regular</option><option value="600"' + (b.fontWeight === 600 ? ' selected' : '') + '>Bold</option><option value="700"' + (b.fontWeight === 700 ? ' selected' : '') + '>Heavy</option></select></div></div>' +
        '<div class="prop"><label>Color</label><input id="prop-color" type="color" value="' + (b.color && b.color.startsWith('#') ? b.color : '#111827') + '"/></div>' +
        propsDetails('More typography',
          '<div class="prop-row page-btns">' +
          '<button type="button" class="tb-btn" id="prop-font-upload">Upload font</button>' +
          '<button type="button" class="tb-btn" id="prop-font-pairing">Pairing</button>' +
          '</div>' +
          '<div class="prop-row">' +
          '<div class="prop"><label>Tracking (px)</label><input id="prop-tracking" type="number" step="0.5" value="' + (b.letterSpacing || 0) + '"/></div>' +
          '<div class="prop"><label>Kerning (px)</label><input id="prop-kerning" type="number" step="0.5" value="' + (b.kerning || 0) + '"/></div></div>' +
          '<div class="prop-row">' +
          '<div class="prop"><label>Stroke</label><input id="prop-stroke-w" type="number" min="0" max="12" step="0.5" value="' + (b.textStrokeWidth || 0) + '"/></div>' +
          '<div class="prop"><label>Stroke color</label><input id="prop-stroke-c" type="color" value="' + (/^#[0-9a-fA-F]{6}$/.test(b.textStrokeColor || '') ? b.textStrokeColor : '#ffffff') + '"/></div></div>' +
          '<div class="prop-row">' +
          '<div class="prop"><label>Halo</label><input id="prop-halo" type="number" min="0" max="48" step="1" value="' + (b.textShadowBlur || 0) + '"/></div>' +
          '<div class="prop"><label>Halo color</label><input id="prop-halo-c" type="color" value="' + (/^#[0-9a-fA-F]{6}$/.test(b.textShadowColor || '') ? b.textShadowColor : '#ffffff') + '"/></div></div>' +
          '<div class="prop"><label>Scrim</label><select id="prop-scrim">' +
          '<option value=""' + (!b.textScrim ? ' selected' : '') + '>None</option>' +
          '<option value="dark"' + (b.textScrim === 'dark' ? ' selected' : '') + '>Darken behind this line</option>' +
          '<option value="light"' + (b.textScrim === 'light' ? ' selected' : '') + '>Lighten behind this line</option>' +
          '</select></div>' +
          '<div class="prop-row">' +
          '<div class="prop"><label>Paragraph gap</label><input id="prop-para-space" type="number" min="0" max="80" value="' + (b.paragraphSpacing || 0) + '"/></div>' +
          '<div class="prop"><label>Columns</label><input id="prop-columns" type="number" min="1" max="6" value="' + (b.columnCount || 1) + '"/></div></div>' +
          '<div class="prop-row">' +
          '<div class="prop"><label>Style</label><select id="prop-font-style"><option value="normal"' + ((b.fontStyle || 'normal') === 'normal' ? ' selected' : '') + '>Normal</option><option value="italic"' + (b.fontStyle === 'italic' ? ' selected' : '') + '>Italic</option></select></div>' +
          '<div class="prop"><label>OpenType</label><select id="prop-opentype">' + otOpts + '</select></div></div>' +
          '<div class="prop-row">' +
          '<label><input type="checkbox" id="prop-dropcap"' + (b.dropcap ? ' checked' : '') + '/> Drop cap</label>' +
          '<label><input type="checkbox" id="prop-uppercase"' + (b.uppercase ? ' checked' : '') + '/> All caps</label></div>' +
          '<div class="prop-row">' +
          '<label><input type="checkbox" id="prop-vertical"' + (b.textVertical ? ' checked' : '') + '/> Vertical</label>' +
          '<label><input type="checkbox" id="prop-hyphenate"' + (b.hyphenate ? ' checked' : '') + '/> Hyphenate</label></div>' +
          '<div class="prop-row">' +
          '<label><input type="checkbox" id="prop-text-wrap"' + (b.textWrap ? ' checked' : '') + '/> Wrap objects</label>' +
          '<label><input type="checkbox" id="prop-on-path"' + (b.textOnPath ? ' checked' : '') + '/> On path</label></div>' +
          '<div class="prop-row page-btns">' +
          '<button type="button" class="tb-btn" id="prop-spell">Spell check</button>' +
          '<button type="button" class="tb-btn" id="prop-ai-rewrite">AI rewrite</button>' +
          '<button type="button" class="tb-btn" id="prop-find-replace">Find &amp; replace</button>' +
          '</div>',
          !!(b.letterSpacing || b.kerning || b.columnCount > 1 || b.dropcap || b.hyphenate || b.textWrap || b.textStrokeWidth || b.textShadowBlur || b.textScrim))
      : '<div class="empty-panel">Select a text block to edit typography.</div>';
    const arrangeHtml =
      '<div class="prop-row">' +
      '<button type="button" class="tb-btn" id="prop-dup-block">Duplicate</button>' +
      '<button type="button" class="tb-btn" id="prop-front">To front</button>' +
      '<button type="button" class="tb-btn" id="prop-back">To back</button>' +
      '</div>' +
      '<div class="prop-row page-btns">' +
      '<button type="button" class="tb-btn" data-align="left">Align L</button>' +
      '<button type="button" class="tb-btn" data-align="center">Align C</button>' +
      '<button type="button" class="tb-btn" data-align="right">Align R</button>' +
      '</div>' +
      '<div class="prop"><label><input type="checkbox" id="prop-lock"' + (b.locked ? ' checked' : '') + '/> Lock block</label></div>' +
      layerFieldsHtml +
      layoutFieldsHtml +
      '<button type="button" class="tb-btn danger full" id="prop-delete">Delete block</button>' +
      '<button type="button" class="tb-btn full" id="prop-save-lib">Save block to Library</button>';
    el.props.innerHTML = propsPane('design', designHtml) + propsPane('text', textHtml) + propsPane('arrange', arrangeHtml);
    updatePropsTabState(isText);
    if (!isText && propsTab === 'text') setPropsTab('design');
    else setPropsTab(propsTab);
    syncChromeContext();

    const textEl = el.props.querySelector('#prop-text');
    if (textEl) {
      textEl.addEventListener('input', function (e) {
        patchBlock(b, { text: e.target.value }, false, { skipProps: true });
      });
      textEl.addEventListener('blur', function () {
        pushHistory();
        if (b.type === 'body' && window.MegstudioLayout && b.autoPaginate !== false && doc.autoPaginate !== false) {
          const r = MegstudioLayout.autoPaginateFromBlock(doc, b.id);
          if (r.pagesCreated) {
            if (window.MegstudioMagazine) MegstudioMagazine.syncContinuationMarkers(doc);
            afterStructureChange();
            setSaveStatus('', 'Created ' + r.pagesCreated + ' continuation page(s)');
          }
        } else if (window.MegstudioThread && b.type === 'body') {
          if (MegstudioThread.flowFromBlock(doc, b.id)) {
            renderCanvas();
            renderLayerList();
          }
        }
        renderProps();
      });
    }
    el.props.querySelector('#prop-style') && el.props.querySelector('#prop-style').addEventListener('change', function (e) {
      if (e.target.value) MegstudioData.applyTextStyle(b, e.target.value, doc);
      else b.textStyleId = null;
      commitChange();
    });
    el.props.querySelector('#prop-thread') && el.props.querySelector('#prop-thread').addEventListener('click', function () {
      const page = blocksPage();
      const nb = MegstudioData.createBlock('body', {
        x: b.x + b.width + 16, y: b.y, width: b.width, height: b.height,
        zIndex: MegstudioData.nextZIndex(page),
      });
      MegstudioData.linkThread(b, nb);
      page.blocks.push(nb);
      selectedBlockId = nb.id;
      if (window.MegstudioThread) MegstudioThread.flowFromBlock(doc, b.id);
      commitChange();
    });
    el.props.querySelector('#prop-thread-page') && el.props.querySelector('#prop-thread-page').addEventListener('click', function () {
      const pi = pageIndex(currentPageId);
      const nextRef = MegstudioData.findOrCreateNextFrame(doc, pi, b);
      if (!nextRef) {
        setSaveStatus('', 'Could not create continuation — check auto pagination');
        return;
      }
      if (nextRef.created) afterStructureChange();
      selectedBlockId = nextRef.block.id;
      currentPageId = nextRef.page.id;
      if (window.MegstudioThread) MegstudioThread.flowFromBlock(doc, b.id);
      commitChange();
      if (nextRef.created) setSaveStatus('', 'Created continuation page');
    });
    el.props.querySelector('#prop-auto-paginate') && el.props.querySelector('#prop-auto-paginate').addEventListener('change', function (e) {
      patchBlock(b, { autoPaginate: e.target.checked });
    });
    el.props.querySelector('#prop-auto-paginate-run') && el.props.querySelector('#prop-auto-paginate-run').addEventListener('click', function () {
      if (!window.MegstudioLayout) return;
      const r = MegstudioLayout.autoPaginateFromBlock(doc, b.id);
      if (r.pagesCreated) afterStructureChange();
      commitChange();
      setSaveStatus('', r.pagesCreated ? 'Created ' + r.pagesCreated + ' page(s)' : (r.changed ? 'Text reflowed' : 'No overflow'));
    });
    el.props.querySelector('#prop-anchor-h') && el.props.querySelector('#prop-anchor-h').addEventListener('change', function (e) {
      b.anchorH = e.target.value;
      if (window.MegstudioLayout) MegstudioLayout.applyAnchors(b, blocksPage(), doc);
      commitChange();
    });
    el.props.querySelector('#prop-anchor-v') && el.props.querySelector('#prop-anchor-v').addEventListener('change', function (e) {
      b.anchorV = e.target.value;
      if (window.MegstudioLayout) MegstudioLayout.applyAnchors(b, blocksPage(), doc);
      commitChange();
    });
    el.props.querySelector('#prop-constraint-h') && el.props.querySelector('#prop-constraint-h').addEventListener('change', function (e) {
      b.constraintH = e.target.value;
      if (window.MegstudioLayout) MegstudioLayout.applyConstraints(b, blocksPage(), doc);
      commitChange();
    });
    el.props.querySelector('#prop-constraint-v') && el.props.querySelector('#prop-constraint-v').addEventListener('change', function (e) {
      b.constraintV = e.target.value;
      if (window.MegstudioLayout) MegstudioLayout.applyConstraints(b, blocksPage(), doc);
      commitChange();
    });
    el.props.querySelector('#prop-link-component') && el.props.querySelector('#prop-link-component').addEventListener('click', function () {
      runMagazineTool('layout-link-component');
    });
    el.props.querySelector('#prop-save-section') && el.props.querySelector('#prop-save-section').addEventListener('click', async function () {
      if (!selectedBlockIds.length) {
        runMagazineTool('layout-save-section');
      } else {
        const name = await inspectPrompt('Section name', 'Section');
        if (!name) return;
        const page = blocksPage();
        if (page && window.MegstudioLayout) {
          MegstudioLayout.saveSection(doc, page, selectedBlockIds.slice(), name);
          commitChange();
        }
      }
    });
    el.props.querySelector('#prop-src') && el.props.querySelector('#prop-src').addEventListener('change', function (e) {
      patchBlock(b, { src: e.target.value.trim() });
    });
    el.props.querySelector('#prop-upload') && el.props.querySelector('#prop-upload').addEventListener('click', function () {
      triggerImageUpload(b);
    });
    el.props.querySelector('#prop-pick-asset') && el.props.querySelector('#prop-pick-asset').addEventListener('click', function () {
      switchSidebarTab('assets');
    });
    el.props.querySelector('#prop-fit') && el.props.querySelector('#prop-fit').addEventListener('change', function (e) {
      patchBlock(b, { objectFit: e.target.value });
    });
    el.props.querySelector('#prop-img-filter') && el.props.querySelector('#prop-img-filter').addEventListener('change', function (e) {
      patchBlock(b, { imageFilter: e.target.value });
    });
    el.props.querySelector('#prop-img-mask') && el.props.querySelector('#prop-img-mask').addEventListener('change', function (e) {
      patchBlock(b, { imageMask: e.target.value });
    });
    ['brightness', 'contrast', 'saturation'].forEach(function (key) {
      const node = el.props.querySelector('#prop-' + key);
      if (!node) return;
      node.addEventListener('input', function (e) {
        patchBlock(b, { [key]: parseFloat(e.target.value) || 100 }, false, { skipProps: true });
      });
      node.addEventListener('change', function () { pushHistory(); });
    });
    el.props.querySelector('#prop-blur') && el.props.querySelector('#prop-blur').addEventListener('change', function (e) {
      patchBlock(b, { blur: parseFloat(e.target.value) || 0 });
    });
    el.props.querySelector('#prop-img-radius') && el.props.querySelector('#prop-img-radius').addEventListener('change', function (e) {
      patchBlock(b, { borderRadius: parseInt(e.target.value, 10) || 0 });
    });
    el.props.querySelector('#prop-shadow-blur') && el.props.querySelector('#prop-shadow-blur').addEventListener('change', function (e) {
      const blur = parseInt(e.target.value, 10) || 0;
      patchBlock(b, blur ? { shadowBlur: blur, shadowY: 6 } : { shadowBlur: 0, shadowY: 0 });
    });
    el.props.querySelector('#prop-img-photolab') && el.props.querySelector('#prop-img-photolab').addEventListener('click', function () { editBlockInPhotoLab(b); });
    el.props.querySelector('#prop-img-crop') && el.props.querySelector('#prop-img-crop').addEventListener('click', function () {
      runMagazineTool('img-crop');
    });
    el.props.querySelector('#prop-img-bg') && el.props.querySelector('#prop-img-bg').addEventListener('click', function () {
      runMagazineTool('img-bg-remove');
    });
    el.props.querySelector('#prop-img-edge') && el.props.querySelector('#prop-img-edge').addEventListener('click', function () {
      runMagazineTool('img-edge-refine');
    });
    el.props.querySelector('#prop-img-smart') && el.props.querySelector('#prop-img-smart').addEventListener('click', function () {
      runMagazineTool('img-smart-fill');
    });
    el.props.querySelector('#prop-img-upscale') && el.props.querySelector('#prop-img-upscale').addEventListener('click', function () {
      runMagazineTool('img-ai-upscale');
    });
    el.props.querySelector('#prop-img-enhance') && el.props.querySelector('#prop-img-enhance').addEventListener('click', function () {
      runMagazineTool('img-auto-enhance');
    });
    el.props.querySelector('#prop-img-compress') && el.props.querySelector('#prop-img-compress').addEventListener('click', function () {
      runMagazineTool('img-compress');
    });
    ['x', 'y', 'w', 'h', 'fs', 'rot'].forEach(function (k) {
      const id = '#prop-' + k;
      const key = k === 'w' ? 'width' : k === 'h' ? 'height' : k === 'fs' ? 'fontSize' : k === 'rot' ? 'rotation' : k;
      const node = el.props.querySelector(id);
      if (node) node.addEventListener('change', function (e) {
        patchBlock(b, { [key]: parseFloat(e.target.value) || 0 });
      });
    });
    el.props.querySelector('#prop-align') && el.props.querySelector('#prop-align').addEventListener('change', function (e) {
      patchBlock(b, { align: e.target.value });
    });
    el.props.querySelector('#prop-weight') && el.props.querySelector('#prop-weight').addEventListener('change', function (e) {
      patchBlock(b, { fontWeight: parseInt(e.target.value, 10) });
    });
    el.props.querySelector('#prop-font-style') && el.props.querySelector('#prop-font-style').addEventListener('change', function (e) {
      patchBlock(b, { fontStyle: e.target.value });
    });
    const colorEl = el.props.querySelector('#prop-color');
    if (colorEl) {
      colorEl.addEventListener('input', function (e) {
        if (window.MegstudioColor) MegstudioColor.syncCmykFromHex(b, 'color', e.target.value);
        patchBlock(b, { color: e.target.value, colorCmyk: b.colorCmyk }, false, { skipProps: true });
      });
      colorEl.addEventListener('change', function (e) {
        if (window.MegstudioColor) MegstudioColor.syncCmykFromHex(b, 'color', e.target.value);
        spineRecordColor(e.target.value);
        pushHistory();
        renderProps();
      });
    }
    el.props.querySelector('#prop-fill') && el.props.querySelector('#prop-fill').addEventListener('input', function (e) {
      if (window.MegstudioColor) MegstudioColor.syncCmykFromHex(b, 'fill', e.target.value);
      patchBlock(b, { fill: e.target.value, fillCmyk: b.fillCmyk }, false, { skipProps: true });
    });
    el.props.querySelector('#prop-fill') && el.props.querySelector('#prop-fill').addEventListener('change', function (e) {
      if (window.MegstudioColor) MegstudioColor.syncCmykFromHex(b, 'fill', e.target.value);
      spineRecordColor(e.target.value);
      pushHistory();
    });
    el.props.querySelector('#prop-stroke') && el.props.querySelector('#prop-stroke').addEventListener('input', function (e) {
      if (window.MegstudioColor) MegstudioColor.syncCmykFromHex(b, 'stroke', e.target.value);
      patchBlock(b, { stroke: e.target.value, strokeCmyk: b.strokeCmyk }, false, { skipProps: true });
    });
    el.props.querySelector('#prop-stroke') && el.props.querySelector('#prop-stroke').addEventListener('change', function (e) {
      if (window.MegstudioColor) MegstudioColor.syncCmykFromHex(b, 'stroke', e.target.value);
      spineRecordColor(e.target.value);
      pushHistory();
    });
    if (window.MegstudioColor) {
      MegstudioColor.enrichPropsPanel(el.props, b, function () {
        pushHistory();
        commitChange();
        renderProps();
      });
    }
    el.props.querySelector('#prop-stroke-w') && el.props.querySelector('#prop-stroke-w').addEventListener('change', function (e) {
      patchBlock(b, { strokeWidth: parseInt(e.target.value, 10) || 0 });
    });
    el.props.querySelector('#prop-radius') && el.props.querySelector('#prop-radius').addEventListener('change', function (e) {
      patchBlock(b, { borderRadius: parseInt(e.target.value, 10) || 0 });
    });
    el.props.querySelector('#prop-sides') && el.props.querySelector('#prop-sides').addEventListener('change', function (e) {
      patchBlock(b, { sides: parseInt(e.target.value, 10) || 6 });
    });
    el.props.querySelector('#prop-star-pts') && el.props.querySelector('#prop-star-pts').addEventListener('change', function (e) {
      patchBlock(b, { starPoints: parseInt(e.target.value, 10) || 5 });
    });
    el.props.querySelector('#prop-shape-kind') && el.props.querySelector('#prop-shape-kind').addEventListener('change', function (e) {
      patchBlock(b, { shapeKind: e.target.value });
      renderProps();
    });
    el.props.querySelector('#prop-save-shape-lib') && el.props.querySelector('#prop-save-shape-lib').addEventListener('click', async function () {
      if (!window.MegstudioShapes) return;
      const name = await inspectPrompt('Shape name', MegstudioData.blockLabel(b));
      if (!name) return;
      MegstudioShapes.LIBRARY.push({
        id: 'custom-' + Date.now(),
        name: name.trim(),
        shapeKind: b.shapeKind || 'rect',
        width: b.width,
        height: b.height,
        fill: b.fill,
        stroke: b.stroke,
        strokeWidth: b.strokeWidth,
        borderRadius: b.borderRadius,
        sides: b.sides,
        starPoints: b.starPoints,
        pathData: b.pathData,
      });
      setSaveStatus('', 'Saved to shape library');
    });
    el.props.querySelector('#prop-opacity') && el.props.querySelector('#prop-opacity').addEventListener('input', function (e) {
      patchBlock(b, { opacity: parseFloat(e.target.value) }, false, { skipProps: true });
    });
    el.props.querySelector('#prop-opacity') && el.props.querySelector('#prop-opacity').addEventListener('change', function () {
      pushHistory();
    });
    el.props.querySelector('#prop-lock') && el.props.querySelector('#prop-lock').addEventListener('change', function (e) {
      patchBlock(b, { locked: e.target.checked });
    });
    el.props.querySelector('#prop-layer-name') && el.props.querySelector('#prop-layer-name').addEventListener('change', function (e) {
      patchBlock(b, { layerName: e.target.value.trim() });
    });
    el.props.querySelector('#prop-blend') && el.props.querySelector('#prop-blend').addEventListener('change', function (e) {
      patchBlock(b, { blendMode: e.target.value });
    });
    el.props.querySelector('#prop-layer-hidden') && el.props.querySelector('#prop-layer-hidden').addEventListener('change', function (e) {
      patchBlock(b, { layerHidden: e.target.checked });
    });
    el.props.querySelector('#prop-layer-version-save') && el.props.querySelector('#prop-layer-version-save').addEventListener('click', function () {
      if (window.MegstudioLayers) {
        MegstudioLayers.saveLayerVersion(b);
        pushHistory();
        setSaveStatus('', 'Layer version saved');
      }
    });
    el.props.querySelector('#prop-layer-version') && el.props.querySelector('#prop-layer-version').addEventListener('click', function () {
      if (!window.MegstudioLayers) return;
      MegstudioLayers.openVersionModal(b, function (vid) {
        pushHistory();
        MegstudioLayers.restoreLayerVersion(b, vid);
        commitChange();
      });
    });
    el.props.querySelector('#prop-dropcap') && el.props.querySelector('#prop-dropcap').addEventListener('change', function (e) {
      patchBlock(b, { dropcap: e.target.checked });
    });
    el.props.querySelector('#prop-uppercase') && el.props.querySelector('#prop-uppercase').addEventListener('change', function (e) {
      patchBlock(b, { uppercase: e.target.checked });
    });
    el.props.querySelector('#prop-font') && el.props.querySelector('#prop-font').addEventListener('change', function (e) {
      spineRecordFont(e.target.value);
      patchBlock(b, { fontFamily: e.target.value });
    });
    el.props.querySelector('#prop-leading') && el.props.querySelector('#prop-leading').addEventListener('change', function (e) {
      patchBlock(b, { lineHeight: parseFloat(e.target.value) || 1.4 });
    });
    el.props.querySelector('#prop-tracking') && el.props.querySelector('#prop-tracking').addEventListener('change', function (e) {
      patchBlock(b, { letterSpacing: parseFloat(e.target.value) || 0 });
    });
    el.props.querySelector('#prop-kerning') && el.props.querySelector('#prop-kerning').addEventListener('change', function (e) {
      patchBlock(b, { kerning: parseFloat(e.target.value) || 0 });
    });
    el.props.querySelector('#prop-stroke-w') && el.props.querySelector('#prop-stroke-w').addEventListener('change', function (e) {
      patchBlock(b, { textStrokeWidth: Math.max(0, parseFloat(e.target.value) || 0) });
    });
    el.props.querySelector('#prop-stroke-c') && el.props.querySelector('#prop-stroke-c').addEventListener('change', function (e) {
      patchBlock(b, { textStrokeColor: e.target.value });
    });
    el.props.querySelector('#prop-halo') && el.props.querySelector('#prop-halo').addEventListener('change', function (e) {
      patchBlock(b, { textShadowBlur: Math.max(0, parseFloat(e.target.value) || 0) });
    });
    el.props.querySelector('#prop-halo-c') && el.props.querySelector('#prop-halo-c').addEventListener('change', function (e) {
      patchBlock(b, { textShadowColor: e.target.value });
    });
    el.props.querySelector('#prop-scrim') && el.props.querySelector('#prop-scrim').addEventListener('change', function (e) {
      patchBlock(b, { textScrim: e.target.value || '' });
    });
    el.props.querySelector('#prop-barcode') && el.props.querySelector('#prop-barcode').addEventListener('change', function (e) {
      patchBlock(b, { barcodeValue: e.target.value });
    });
    el.props.querySelector('#prop-barcode-format') && el.props.querySelector('#prop-barcode-format').addEventListener('change', function (e) {
      patchBlock(b, { barcodeFormat: e.target.value === 'upca' ? 'upca' : 'ean13' });
    });
    el.props.querySelector('#prop-para-space') && el.props.querySelector('#prop-para-space').addEventListener('change', function (e) {
      patchBlock(b, { paragraphSpacing: parseInt(e.target.value, 10) || 0 });
    });
    el.props.querySelector('#prop-columns') && el.props.querySelector('#prop-columns').addEventListener('change', function (e) {
      patchBlock(b, { columnCount: Math.max(1, parseInt(e.target.value, 10) || 1) });
    });
    el.props.querySelector('#prop-opentype') && el.props.querySelector('#prop-opentype').addEventListener('change', function (e) {
      patchBlock(b, { openTypeFeatures: e.target.value });
    });
    el.props.querySelector('#prop-vertical') && el.props.querySelector('#prop-vertical').addEventListener('change', function (e) {
      patchBlock(b, { textVertical: e.target.checked });
    });
    el.props.querySelector('#prop-hyphenate') && el.props.querySelector('#prop-hyphenate').addEventListener('change', function (e) {
      patchBlock(b, { hyphenate: e.target.checked });
    });
    el.props.querySelector('#prop-text-wrap') && el.props.querySelector('#prop-text-wrap').addEventListener('change', function (e) {
      patchBlock(b, { textWrap: e.target.checked });
    });
    el.props.querySelector('#prop-on-path') && el.props.querySelector('#prop-on-path').addEventListener('change', function (e) {
      if (e.target.checked && !b.textOnPath) {
        patchBlock(b, {
          textOnPath: 'M 8,' + (b.height * 0.65) + ' Q ' + (b.width / 2) + ',12 ' + (b.width - 8) + ',' + (b.height * 0.65),
        });
      } else if (!e.target.checked) {
        patchBlock(b, { textOnPath: null });
      }
    });
    el.props.querySelector('#prop-font-upload') && el.props.querySelector('#prop-font-upload').addEventListener('click', function () {
      runMagazineTool('typo-font-upload');
    });
    el.props.querySelector('#prop-font-pairing') && el.props.querySelector('#prop-font-pairing').addEventListener('click', function () {
      runMagazineTool('typo-font-pairing');
    });
    el.props.querySelector('#prop-spell') && el.props.querySelector('#prop-spell').addEventListener('click', function () {
      runMagazineTool('typo-spell');
    });
    el.props.querySelector('#prop-ai-rewrite') && el.props.querySelector('#prop-ai-rewrite').addEventListener('click', function () {
      runMagazineTool('typo-ai-rewrite');
    });
    el.props.querySelector('#prop-find-replace') && el.props.querySelector('#prop-find-replace').addEventListener('click', function () {
      runMagazineTool('find-replace');
    });
    const tableDataEl = el.props.querySelector('#prop-table-data');
    if (tableDataEl && window.MegstudioDataviz) {
      tableDataEl.addEventListener('blur', function (e) {
        const data = MegstudioDataviz.tsvToTable(e.target.value);
        if (!data.length) return;
        pushHistory();
        b.tableData = data;
        b.width = Math.max(b.width || 200, Math.max.apply(null, data.map(function (r) { return r.length; })) * 96);
        b.height = Math.max(b.height || 80, data.length * 28 + 12);
        commitChange();
      });
    }
    el.props.querySelector('#prop-table-header') && el.props.querySelector('#prop-table-header').addEventListener('change', function (e) {
      patchBlock(b, { tableHeader: e.target.checked });
    });
    el.props.querySelector('#prop-table-fs') && el.props.querySelector('#prop-table-fs').addEventListener('change', function (e) {
      patchBlock(b, { fontSize: parseInt(e.target.value, 10) || 12 });
    });
    el.props.querySelector('#prop-table-csv') && el.props.querySelector('#prop-table-csv').addEventListener('click', async function () {
      if (!window.MegstudioDataviz) return;
      const csv = await inspectPrompt('Paste CSV or tab-separated data:');
      if (csv == null || !csv.trim()) return;
      if (MegstudioDataviz.applyCsvToTable(b, csv)) commitChange();
      else setSaveStatus('error', 'Could not parse CSV');
    });
    el.props.querySelector('#prop-table-add-row') && el.props.querySelector('#prop-table-add-row').addEventListener('click', function () {
      if (!Array.isArray(b.tableData)) b.tableData = [];
      const cols = b.tableData[0] ? b.tableData[0].length : 2;
      const row = [];
      for (let c = 0; c < cols; c++) row.push('');
      b.tableData.push(row);
      b.height = (b.tableData.length * 28) + 12;
      commitChange();
    });
    el.props.querySelector('#prop-chart-type') && el.props.querySelector('#prop-chart-type').addEventListener('change', function (e) {
      patchBlock(b, { chartType: e.target.value });
    });
    el.props.querySelector('#prop-chart-title') && el.props.querySelector('#prop-chart-title').addEventListener('change', function (e) {
      patchBlock(b, { chartTitle: e.target.value });
    });
    el.props.querySelector('#prop-chart-color') && el.props.querySelector('#prop-chart-color').addEventListener('change', function (e) {
      spineRecordColor(e.target.value);
      patchBlock(b, { chartColor: e.target.value });
    });
    const chartDataEl = el.props.querySelector('#prop-chart-data');
    if (chartDataEl && window.MegstudioDataviz) {
      chartDataEl.addEventListener('blur', function (e) {
        const labels = [];
        const values = [];
        e.target.value.split(/\r?\n/).forEach(function (line) {
          const trimmed = line.trim();
          if (!trimmed) return;
          const parts = trimmed.split(/[,\t]/);
          labels.push((parts[0] || '').trim());
          values.push(parseFloat(parts[1]) || 0);
        });
        if (!labels.length) return;
        pushHistory();
        b.chartLabels = labels;
        b.chartValues = values;
        commitChange();
      });
    }
    el.props.querySelector('#prop-type').addEventListener('change', function (e) {
      patchBlock(b, { type: e.target.value });
      renderProps();
    });
    el.props.querySelector('#prop-dup-block').addEventListener('click', function () { duplicateBlock(b); });
    el.props.querySelector('#prop-front').addEventListener('click', function () {
      const page = blocksPage();
      patchBlock(b, { zIndex: MegstudioData.nextZIndex(page) + 10 });
    });
    el.props.querySelector('#prop-back').addEventListener('click', function () {
      patchBlock(b, { zIndex: 1 });
    });
    el.props.querySelector('#prop-delete').addEventListener('click', function () {
      deleteSelectedBlock();
    });
    el.props.querySelectorAll('[data-align]').forEach(function (btn) {
      btn.addEventListener('click', function () { alignBlocks(btn.dataset.align); });
    });
    el.props.querySelector('#prop-save-lib') && el.props.querySelector('#prop-save-lib').addEventListener('click', async function () {
      const name = await inspectPrompt('Library name', MegstudioData.blockLabel(b));
      if (!name) return;
      try {
        const r = await fetch(API + '/library', {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: name, kind: 'megstudio-block', payload: { block: JSON.parse(JSON.stringify(b)) } }),
        });
        if (!r.ok) throw new Error();
        setSaveStatus('', 'Saved to Library');
      } catch (_) {
        setSaveStatus('error', 'Library save failed');
      }
    });
    mountSpineInBlockProps(b);
  }

  function addBlockAt(type, x, y) {
    const page = blocksPage();
    if (!page) return;
    const props = {
      x: Math.max(0, Math.round(x - 40)),
      y: Math.max(0, Math.round(y - 20)),
      zIndex: MegstudioData.nextZIndex(page),
    };
    if (type === 'frame') {
      type = 'image';
      props.text = 'Frame';
      props.src = '';
      props.width = 280;
      props.height = 200;
    } else if (type === 'image') {
      props.width = 280;
      props.height = 200;
      props.text = 'Image';
    } else if (TEXT_TYPES.indexOf(type) >= 0) {
      props.width = type === 'body' ? 320 : (type === 'caption' ? 260 : 400);
      props.height = type === 'body' ? 140 : (type === 'caption' ? 48 : 72);
      props.text = type === 'headline' ? 'Headline' : type === 'body' ? 'Body text…' : type === 'subhead' ? 'Subhead' : 'Caption';
      if (type === 'headline') props.fontSize = 36;
      if (type === 'subhead') props.fontSize = 22;
    }
    const nb = MegstudioData.createBlock(type, props);
    page.blocks.push(nb);
    clearPlaceMode();
    activeRailTool = 'select';
    setSelection(nb.id);
    commitChange();
    if (TEXT_TYPES.indexOf(nb.type) >= 0) setPropsTab('text');
    syncToolButtons();
  }

  function addBlock(type) {
    const page = blocksPage();
    if (!page) return;
    addBlockAt(type, 120, 120);
  }

  function initToolRail() {
    function closeFlyouts(except) {
      ['shape-tools-flyout', 'text-tools-flyout', 'insert-tools-flyout', 'panel-switch-flyout'].forEach(function (id) {
        if (except === id) return;
        const node = document.getElementById(id);
        if (node) node.classList.add('hidden');
      });
    }

    document.querySelectorAll('[data-rail-tool]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        if (btn.dataset.railTool === 'shape') {
          e.stopPropagation();
          const flyout = document.getElementById('shape-tools-flyout');
          if (flyout) {
            const open = flyout.classList.contains('hidden');
            closeFlyouts('shape-tools-flyout');
            flyout.classList.toggle('hidden', !open);
            btn.setAttribute('aria-expanded', open ? 'true' : 'false');
          }
          activeRailTool = 'shape';
          syncToolButtons();
          return;
        }
        if (btn.dataset.railTool === 'text') {
          e.stopPropagation();
          const flyout = document.getElementById('text-tools-flyout');
          if (flyout) {
            const open = flyout.classList.contains('hidden');
            closeFlyouts('text-tools-flyout');
            flyout.classList.toggle('hidden', !open);
            btn.setAttribute('aria-expanded', open ? 'true' : 'false');
          }
          activeRailTool = 'text';
          syncToolButtons();
          return;
        }
        if (btn.dataset.railTool === 'insert') {
          e.stopPropagation();
          const flyout = document.getElementById('insert-tools-flyout');
          if (flyout) {
            const open = flyout.classList.contains('hidden');
            closeFlyouts('insert-tools-flyout');
            flyout.classList.toggle('hidden', !open);
            btn.setAttribute('aria-expanded', open ? 'true' : 'false');
          }
          activeRailTool = 'insert';
          syncToolButtons();
          return;
        }
        closeFlyouts();
        setShapeTool(null);
        setCanvasTool(btn.dataset.railTool);
      });
    });

    document.querySelectorAll('[data-rail-shape]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setShapeTool(btn.dataset.railShape);
        closeFlyouts();
      });
    });

    document.querySelectorAll('[data-rail-place]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setPlaceBlock(btn.dataset.railPlace);
        closeFlyouts();
      });
    });

    document.querySelectorAll('#text-tools-flyout [data-place]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        setPlaceBlock(btn.dataset.place);
        closeFlyouts();
      });
    });

    document.querySelectorAll('[data-rail-action]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setShapeTool(null);
        setCanvasTool('select');
        if (btn.dataset.railAction === 'table') {
          setPlaceBlock('table');
        } else if (btn.dataset.railAction === 'chart') {
          setPlaceBlock('chart');
        }
        activeRailTool = btn.dataset.railAction;
        syncToolButtons();
      });
    });

    document.querySelectorAll('[data-rail-panel]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        sidebarSearch = '';
        const searchEl = document.getElementById('sb-search');
        if (searchEl) searchEl.value = '';
        closeFlyouts();
        switchSidebarTab(btn.dataset.railPanel);
      });
    });

    const panelTrigger = document.getElementById('sb-panel-trigger');
    if (panelTrigger) {
      panelTrigger.addEventListener('click', function (e) {
        e.stopPropagation();
        const flyout = document.getElementById('panel-switch-flyout');
        if (!flyout) return;
        const open = flyout.classList.contains('hidden');
        closeFlyouts('panel-switch-flyout');
        flyout.classList.toggle('hidden', !open);
        panelTrigger.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }

    document.getElementById('btn-rail-shape-library').addEventListener('click', function (e) {
      e.stopPropagation();
      openShapeLibrary();
    });

    const sbSearch = document.getElementById('sb-search');
    if (sbSearch) {
      sbSearch.addEventListener('input', function () {
        sidebarSearch = sbSearch.value;
        if (sidebarTab === 'pages') renderPageList();
        else if (sidebarTab === 'tools') renderToolsPanel();
        else if (sidebarTab === 'templates') renderTemplatesPanel();
        else if (sidebarTab === 'layers') renderLayerList();
        else if (sidebarTab === 'assets') renderAssetList();
        else if (sidebarTab === 'styles') renderStylesPanel();
      });
    }
  }

  function duplicateBlock(b) {
    const page = blocksPage();
    if (!page || !b) return;
    const copies = selectedBlockIds.length > 1 && selectedBlockIds.indexOf(b.id) >= 0
      ? selectedBlocks() : [b];
    const newIds = window.MegstudioLayers
      ? MegstudioLayers.duplicateLayers(page, copies.map(function (b) { return b.id; }), MegstudioData.cloneBlock)
      : copies.map(function (src) {
        const copy = MegstudioData.cloneBlock(src);
        copy.parentId = null;
        copy.groupId = null;
        copy.zIndex = MegstudioData.nextZIndex(page);
        page.blocks.push(copy);
        return copy.id;
      });
    setSelection(newIds.length === 1 ? newIds[0] : newIds);
    commitChange();
  }

  function addPage(preset) {
    const fmt = doc.format || 'letter';
    const n = doc.pages.length + 1;
    const presetDef = MegstudioData.PAGE_PRESETS.find(function (p) { return p.id === preset; });
    const label = presetDef ? presetDef.label : 'Page';
    const p = MegstudioData.createPage(label + ' ' + n, preset, fmt);
    doc.pages.push(p);
    currentPageId = p.id;
    setSelection(null);
    afterStructureChange();
    commitChange();
  }

  function deleteSelectedBlock() {
    const page = blocksPage();
    if (!page || !selectedBlockIds.length) return;
    const remove = {};
    const targets = window.MegstudioLayers ? MegstudioLayers.descendants(page, selectedBlockIds) : selectedBlocks();
    targets.forEach(function (b) {
      const locked = window.MegstudioLayers ? MegstudioLayers.layerState(page, b).locked : b.locked;
      if (!locked) remove[b.id] = true;
    });
    // A protected descendant keeps its ancestor group intact.
    targets.forEach(function (b) {
      if (remove[b.id]) return;
      let parent = b.parentId;
      const visited = new Set();
      while (parent && !visited.has(parent)) {
        visited.add(parent);
        delete remove[parent];
        const block = page.blocks.find(function (x) { return x.id === parent; });
        parent = block && block.parentId;
      }
    });
    if (!Object.keys(remove).length) {
      setSaveStatus('', 'Unlock the selection before deleting');
      return;
    }
    page.blocks = page.blocks.filter(function (x) { return !remove[x.id]; });
    setSelection(null);
    commitChange();
  }

  function nudgeBlock(dx, dy) {
    const page = blocksPage();
    const blocks = window.MegstudioLayers && page ? MegstudioLayers.descendants(page, selectedBlockIds) : selectedBlocks();
    if (!blocks.length) return;
    blocks.forEach(function (b) {
      if (window.MegstudioLayers ? MegstudioLayers.layerState(page, b).locked : b.locked) return;
      b.x = MegstudioEditor.snap(b.x + dx, snapToGrid, MegstudioEditor.GRID_SIZE);
      b.y = MegstudioEditor.snap(b.y + dy, snapToGrid, MegstudioEditor.GRID_SIZE);
    });
    commitChange();
  }

  function setCanvasTool(tool) {
    canvasTool = tool;
    if (tool !== 'shape') shapeDrawTool = null;
    if (tool === 'select') activeRailTool = pendingPlace ? activeRailTool : 'select';
    else if (tool === 'hand') {
      activeRailTool = 'hand';
      clearPlaceMode();
    }
    document.querySelectorAll('[data-canvas-tool]').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.canvasTool === tool);
    });
    document.querySelectorAll('[data-shape-tool]').forEach(function (btn) {
      btn.classList.toggle('active', false);
    });
    syncToolButtons();
    syncMenuChecks();
    updateCanvasCursor();
    updateToolModeLabel();
  }

  function setShapeTool(toolId) {
    shapeDrawTool = toolId || null;
    canvasTool = shapeDrawTool ? 'shape' : 'select';
    if (shapeDrawTool) {
      activeRailTool = shapeDrawTool;
      clearPlaceMode();
    } else activeRailTool = 'select';
    document.querySelectorAll('[data-canvas-tool]').forEach(function (btn) {
      btn.classList.toggle('active', !shapeDrawTool && btn.dataset.canvasTool === canvasTool);
    });
    document.querySelectorAll('[data-shape-tool]').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.shapeTool === shapeDrawTool);
    });
    if (el.canvasScroll) {
      el.canvasScroll.classList.toggle('shape-draw-mode', !!shapeDrawTool);
    }
    syncToolButtons();
    syncMenuChecks();
    updateCanvasCursor();
    updateToolModeLabel();
  }

  function buildShapeToolbar() {
    const host = document.getElementById('shape-tools');
    if (!host || !window.MegstudioShapes) return;
    MegstudioShapes.SHAPE_TOOLS.forEach(function (t) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tool-btn';
      btn.dataset.shapeTool = t.id;
      btn.title = t.label;
      btn.textContent = t.icon;
      btn.addEventListener('click', async function () {
        if (shapeDrawTool === t.id) setShapeTool(null);
        else setShapeTool(t.id);
      });
      host.appendChild(btn);
    });
  }

  function insertShapeBlock(block) {
    const page = blocksPage();
    if (!page || !block) return;
    const nb = MegstudioData.createBlock('shape', block);
    Object.assign(nb, block);
    nb.zIndex = MegstudioData.nextZIndex(page);
    page.blocks.push(nb);
    setSelection(nb.id);
    commitChange();
  }

  async function openShapeLibrary() {
    if (!window.MegstudioShapes) return;
    const items = MegstudioShapes.LIBRARY;
    const list = items.map(function (it, i) { return (i + 1) + '. ' + it.name; }).join('\n');
    const pick = await inspectPrompt('Insert shape (enter number):\n' + list);
    if (!pick) return;
    const item = items[parseInt(pick, 10) - 1];
    if (!item) return;
    const page = blocksPage();
    const block = MegstudioShapes.createFromLibraryItem(item, 120, 120, page ? MegstudioData.nextZIndex(page) : 1);
    insertShapeBlock(block);
    setSaveStatus('', 'Inserted ' + item.name);
  }

  function initPanAndZoom() {
    if (!el.canvasScroll) return;
    let panning = null;
    el.canvasScroll.addEventListener('mousedown', function (e) {
      if (canvasTool !== 'hand' && !spacePan) return;
      if (e.button !== 0 && e.button !== 1) return;
      panning = { x: e.clientX, y: e.clientY, sl: el.canvasScroll.scrollLeft, st: el.canvasScroll.scrollTop };
      el.canvasScroll.classList.add('pan-active');
      e.preventDefault();
    });
    document.addEventListener('mousemove', function (e) {
      if (!panning) return;
      el.canvasScroll.scrollLeft = panning.sl - (e.clientX - panning.x);
      el.canvasScroll.scrollTop = panning.st - (e.clientY - panning.y);
    });
    document.addEventListener('mouseup', function () {
      if (!panning) return;
      panning = null;
      updateCanvasCursor();
    });
    el.canvasScroll.addEventListener('wheel', function (e) {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.08 : 0.08;
      setZoomLevel(zoom + delta, { x: e.clientX, y: e.clientY });
    }, { passive: false });
  }

  function copyBlock() {
    const page = blocksPage();
    if (!page || !selectedBlockIds.length) return;
    const blocks = window.MegstudioLayers ? MegstudioLayers.descendants(page, selectedBlockIds) : selectedBlocks();
    const ids = new Set(blocks.map(function (b) { return b.id; }));
    clipboard = {
      rootIds: selectedBlockIds.filter(function (id) { return ids.has(id); }),
      blocks: cloneDoc(blocks).map(function (b) {
        if (!ids.has(b.parentId)) { b.parentId = null; b.groupId = null; }
        return b;
      }),
    };
  }

  function pasteBlock() {
    if (!clipboard) return;
    const page = blocksPage();
    if (!page) return;
    if (window.MegstudioLayers) {
      const source = { blocks: cloneDoc(clipboard.blocks) };
      const originalIds = new Set(source.blocks.map(function (b) { return b.id; }));
      const ids = MegstudioLayers.duplicateLayers(source, clipboard.rootIds, function (b) {
        return MegstudioData.cloneBlock(b, { x: 24, y: 24 });
      });
      source.blocks.filter(function (b) { return !originalIds.has(b.id); }).forEach(function (b) {
        b.zIndex = MegstudioData.nextZIndex(page);
        page.blocks.push(b);
      });
      MegstudioLayers.reindexZ(page);
      setSelection(ids);
    } else {
      const ids = clipboard.blocks.map(function (b) {
        const copy = MegstudioData.cloneBlock(b, { x: 24, y: 24 });
        copy.parentId = null;
        copy.groupId = null;
        copy.zIndex = MegstudioData.nextZIndex(page);
        page.blocks.push(copy);
        return copy.id;
      });
      setSelection(ids);
    }
    commitChange();
  }

  function alignBlocks(mode) {
    const page = masterEditId ? (currentPage() || doc.pages[0]) : currentPage();
    const b = selectedBlock();
    if (!page || !b) return;
    const m = page.margin || 56;
    const props = {};
    if (mode === 'left') props.x = m;
    else if (mode === 'center') props.x = Math.round((page.width - b.width) / 2);
    else if (mode === 'right') props.x = page.width - m - b.width;
    else if (mode === 'top') props.y = m;
    else if (mode === 'middle') props.y = Math.round((page.height - b.height) / 2);
    else if (mode === 'bottom') props.y = page.height - m - b.height;
    patchBlock(b, props);
  }

  function renderAll() {
    updateMasterBanner();
    renderPageList();
    renderLayerList();
    renderCanvas();
    renderProps();
    updatePageNav();
    if (sidebarTab === 'styles') renderStylesPanel();
    if (sidebarTab === 'templates') renderTemplatesPanel();
  }

  if (el.presetSelect) {
    el.presetSelect.innerHTML = MegstudioData.PAGE_PRESETS.map(function (p) {
      return '<option value="' + (p.id == null ? '' : p.id) + '">' + esc(p.label) + '</option>';
    }).join('');
  }

  document.getElementById('btn-add-page').addEventListener('click', function () {
    const preset = el.presetSelect ? el.presetSelect.value || null : null;
    addPage(preset || null);
  });

  document.getElementById('btn-exit-master') && document.getElementById('btn-exit-master').addEventListener('click', exitMasterEdit);
  document.getElementById('btn-add-style') && document.getElementById('btn-add-style').addEventListener('click', async function () {
    const name = await inspectPrompt('Style name', 'New style');
    if (!name) return;
    pushHistory();
    MegstudioData.addTextStyle(doc, name.trim());
    commitChange();
    switchSidebarTab('styles');
  });

  document.getElementById('btn-zoom-in').addEventListener('click', function () {
    setZoomLevel(Math.min(1.5, zoom + 0.1));
  });
  document.getElementById('btn-zoom-out').addEventListener('click', function () {
    setZoomLevel(Math.max(0.2, zoom - 0.1));
  });
  document.getElementById('btn-zoom-fit').addEventListener('click', fitZoom);

  document.querySelectorAll('[data-canvas-tool]').forEach(function (btn) {
    btn.addEventListener('click', function () { setCanvasTool(btn.dataset.canvasTool); });
  });

  document.getElementById('btn-open-styles') && document.getElementById('btn-open-styles').addEventListener('click', function () {
    switchSidebarTab('styles');
  });
  document.getElementById('btn-toggle-snap').addEventListener('click', function () {
    snapToGrid = !snapToGrid;
    document.getElementById('btn-toggle-snap').classList.toggle('active', snapToGrid);
    syncMenuChecks();
  });
  document.getElementById('btn-toggle-bleed').addEventListener('click', function () {
    showBleed = !showBleed;
    document.getElementById('btn-toggle-bleed').classList.toggle('active', showBleed);
    syncMenuChecks();
    renderCanvas();
  });
  document.getElementById('btn-toggle-rulers').addEventListener('click', function () {
    showRulers = !showRulers;
    document.getElementById('btn-toggle-rulers').classList.toggle('active', showRulers);
    syncMenuChecks();
    renderCanvas();
  });
  document.getElementById('btn-group').addEventListener('click', groupSelection);
  document.getElementById('btn-ungroup').addEventListener('click', ungroupSelection);
  const btnLayerGroup = document.getElementById('btn-layer-group');
  if (btnLayerGroup) btnLayerGroup.addEventListener('click', groupSelection);
  const btnLayerUngroup = document.getElementById('btn-layer-ungroup');
  if (btnLayerUngroup) btnLayerUngroup.addEventListener('click', ungroupSelection);
  const btnLayerVersion = document.getElementById('btn-layer-version');
  if (btnLayerVersion) btnLayerVersion.addEventListener('click', function () {
    const b = selectedBlock();
    if (!b) { setSaveStatus('', 'Select a layer'); return; }
    if (window.MegstudioLayers) {
      MegstudioLayers.saveLayerVersion(b);
      commitChange();
      setSaveStatus('', 'Layer version saved');
    }
  });
  document.getElementById('btn-shape-library').addEventListener('click', openShapeLibrary);

  document.getElementById('btn-toggle-grid').addEventListener('click', function () {
    showGrid = !showGrid;
    document.getElementById('btn-toggle-grid').classList.toggle('active', showGrid);
    syncMenuChecks();
    renderCanvas();
  });
  document.getElementById('btn-toggle-margins').addEventListener('click', function () {
    showMargins = !showMargins;
    document.getElementById('btn-toggle-margins').classList.toggle('active', showMargins);
    syncMenuChecks();
    renderCanvas();
  });
  function syncSpreadChrome() {
    const btn = document.getElementById('btn-toggle-spread');
    if (btn) {
      btn.classList.toggle('active', spreadMode);
      btn.setAttribute('aria-pressed', spreadMode ? 'true' : 'false');
    }
    syncMenuChecks();
  }

  document.getElementById('btn-toggle-spread').addEventListener('click', function () {
    spreadMode = !spreadMode;
    syncSpreadChrome();
    if (spreadMode) setSaveStatus('', 'Facing pages — use ← → to move by spread');
    fitZoom();
  });

  (function initViewFlyout() {
    const btn = document.getElementById('btn-view-more');
    const fly = document.getElementById('view-flyout');
    const wrap = document.getElementById('subbar-views');
    if (!btn || !fly || !wrap) return;
    function closeFlyout() {
      wrap.classList.remove('open');
      fly.classList.add('hidden');
      btn.setAttribute('aria-expanded', 'false');
    }
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      const open = !wrap.classList.contains('open');
      if (open) {
        wrap.classList.add('open');
        fly.classList.remove('hidden');
        btn.setAttribute('aria-expanded', 'true');
      } else {
        closeFlyout();
      }
    });
    document.addEventListener('click', function (e) {
      if (!wrap.contains(e.target)) closeFlyout();
    });
  })();

  document.getElementById('btn-page-prev').addEventListener('click', function () { goToPage(-1); });
  document.getElementById('btn-page-next').addEventListener('click', function () { goToPage(1); });

  document.querySelectorAll('[data-align]').forEach(function (btn) {
    btn.addEventListener('click', function () { alignBlocks(btn.dataset.align); });
  });

  el.textToolbar && el.textToolbar.querySelectorAll('[data-text]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const b = selectedBlock();
      if (!b) return;
      const act = btn.dataset.text;
      if (act === 'bold') patchBlock(b, { fontWeight: b.fontWeight >= 600 ? 400 : 600 });
      else if (act === 'italic') patchBlock(b, { fontStyle: b.fontStyle === 'italic' ? 'normal' : 'italic' });
      else if (act === 'left' || act === 'center' || act === 'right') patchBlock(b, { align: act });
      else if (act === 'up') patchBlock(b, { fontSize: (b.fontSize || 14) + 2 });
      else if (act === 'down') patchBlock(b, { fontSize: Math.max(8, (b.fontSize || 14) - 2) });
    });
  });

  document.getElementById('btn-asset-upload').addEventListener('click', function () { triggerImageUpload(null); });
  const libraryBtn = document.getElementById('btn-asset-library');
  if (libraryBtn) {
    libraryBtn.addEventListener('click', function () {
      if (!window.MoreLibrary) return;
      MoreLibrary.open({
        onPick: async function (item) {
          setSaveStatus('saving', 'Adding from library…');
          const source = item.kind === 'video'
            ? Object.assign({}, item, { src: item.poster || item.src })
            : item;
          if (item.kind === 'video' && !item.poster) throw new Error('This clip has no preview frame');
          const file = await MoreLibrary.toFile(source);
          const asset = await uploadImage(file);
          const url = asset && asset.url;
          if (!url) throw new Error('Upload failed');
          insertImageFromUrl(url, item.credit);
          assetsCache = null;
          renderAssetList();
        },
      });
    });
  }
  document.getElementById('btn-asset-refresh').addEventListener('click', function () {
    assetsCache = null;
    renderAssetList();
  });

  el.btnUndo && el.btnUndo.addEventListener('click', undo);
  el.btnRedo && el.btnRedo.addEventListener('click', redo);

  el.formatSelect && el.formatSelect.addEventListener('change', function () {
    applyFormat(el.formatSelect.value);
  });
  el.themeSelect && el.themeSelect.addEventListener('change', function () {
    applyTheme(el.themeSelect.value);
  });

  document.getElementById('btn-export-html').addEventListener('click', function () {
    if (window.MegstudioExport) MegstudioExport.downloadHtml(doc, fileName);
  });

  function exportJson() {
    const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (fileName || 'magazine').replace(/[^\w\-]+/g, '-').toLowerCase() + '.json';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function importJsonFile(file) {
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const parsed = MegstudioData.normalizeDocument(JSON.parse(reader.result));
        if (parsed.product !== 'megstudio' || !parsed.pages || !parsed.pages.length) {
          throw new Error('Not a Megstudio document');
        }
        doc = parsed;
        currentPageId = doc.pages[0].id;
        selectedBlockId = null;
        afterStructureChange();
        syncSelectors();
        resetHistory();
        renderAll();
        if (window.MegstudioBrand && MegstudioBrand.hydrateOnOpen) {
          MegstudioBrand.hydrateOnOpen(doc).then(function (applied) {
            if (applied) renderAll();
          }).catch(function () {});
        }
        scheduleSave();
        setSaveStatus('', 'Imported');
      } catch (err) {
        setSaveStatus('error', err.message || 'Invalid JSON');
      }
    };
    reader.readAsText(file);
  }

  document.getElementById('btn-export-json').addEventListener('click', exportJson);
  document.getElementById('btn-import-json').addEventListener('click', function () {
    if (el.jsonImport) el.jsonImport.click();
  });
  if (el.jsonImport) {
    el.jsonImport.addEventListener('change', function () {
      const f = el.jsonImport.files && el.jsonImport.files[0];
      el.jsonImport.value = '';
      if (f) importJsonFile(f);
    });
  }
  document.getElementById('btn-export-pdf').addEventListener('click', async function () {
    if (!window.MegstudioPdf) return;
    const btn = document.getElementById('btn-export-pdf');
    btn.disabled = true;
    setSaveStatus('saving', 'Building PDF…');
    try {
      await MegstudioPdf.downloadPdf(doc, fileName, function (cur, total) {
        setSaveStatus('saving', 'PDF page ' + cur + '/' + total + '…');
      });
      setSaveStatus('', 'PDF saved');
    } catch (err) {
      setSaveStatus('error', err.message || 'PDF failed');
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById('btn-export-print-pdf').addEventListener('click', async function () {
    if (!window.MegstudioPdf) return;
    const btn = document.getElementById('btn-export-print-pdf');
    btn.disabled = true;
    setSaveStatus('saving', 'Building print PDF…');
    try {
      await MegstudioPdf.downloadPrintPdf(doc, fileName, async function (cur, total) {
        setSaveStatus('saving', 'Print PDF page ' + cur + '/' + total + '…');
      });
      setSaveStatus('', 'Print PDF saved');
    } catch (err) {
      setSaveStatus('error', err.message || 'Print PDF failed');
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById('btn-tools').addEventListener('click', function () {
    switchSidebarTab('tools');
  });

  const btnShare = document.getElementById('btn-share');
  if (btnShare) btnShare.addEventListener('click', createShareLink);
  const btnServerPdf = document.getElementById('btn-server-pdf');
  if (btnServerPdf) btnServerPdf.addEventListener('click', downloadServerPdf);
  const btnProof = document.getElementById('btn-proof');
  if (btnProof) btnProof.addEventListener('click', toggleProofMode);

  document.getElementById('btn-preview').addEventListener('click', async function () {
    if (window.MegstudioExport && !MegstudioExport.openPreview(doc, fileName)) {
      await MoreDialog.alert('Allow pop-ups to preview.');
    }
  });

  el.title.addEventListener('change', function () {
    fileName = el.title.value.trim() || 'Untitled magazine';
    scheduleSave();
  });

  document.getElementById('btn-back').addEventListener('click', function () {
    window.location.href = 'dashboard.html#megstudio';
  });

  document.addEventListener('keydown', function (e) {
    const tag = (e.target && e.target.tagName) || '';
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target.isContentEditable
      || (el.pageStage && el.pageStage.querySelector('.inline-editor'));

    if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
      e.preventDefault();
      undo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
      e.preventDefault();
      redo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'c' && !typing) {
      if (selectedBlockId) { e.preventDefault(); copyBlock(); }
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'v' && !typing) {
      e.preventDefault();
      pasteBlock();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'd' && !typing) {
      e.preventDefault();
      const b = selectedBlock();
      if (b) duplicateBlock(b);
      return;
    }
    if (typing) return;
    if (e.code === 'Space' && !spacePan) {
      spacePan = true;
      updateCanvasCursor();
      return;
    }
    if (e.key === 'Escape') {
      if (pendingPlace) {
        clearPlaceMode();
        syncToolButtons();
        setSaveStatus('', 'Placement cancelled');
        return;
      }
      if (shapeDrawTool) {
        setShapeTool(null);
        return;
      }
    }
    if (e.key === 'v' || e.key === 'V') { setShapeTool(null); setCanvasTool('select'); return; }
    if (e.key === 'h' || e.key === 'H') { setShapeTool(null); setCanvasTool('hand'); return; }
    if (e.key === 'r' || e.key === 'R') { setShapeTool('rect'); return; }
    if (e.key === 'l' || e.key === 'L') { setShapeTool('line'); return; }
    if (e.key === 'e' || e.key === 'E') { if (!e.ctrlKey && !e.metaKey) { setShapeTool('ellipse'); return; } }
    if (e.key === 'p' || e.key === 'P') {
      if (!e.ctrlKey && !e.metaKey && !e.shiftKey) { setShapeTool('pen'); return; }
      if (e.shiftKey && !e.ctrlKey && !e.metaKey) { toggleProofMode(); return; }
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'g' && !e.shiftKey) {
      e.preventDefault();
      groupSelection();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'g' || e.key === 'G')) {
      e.preventDefault();
      ungroupSelection();
      return;
    }
    if (e.key === 'g' || e.key === 'G') {
      showGrid = !showGrid;
      document.getElementById('btn-toggle-grid').classList.toggle('active', showGrid);
      renderCanvas();
      return;
    }
    if (e.key === 'm' || e.key === 'M') {
      showMargins = !showMargins;
      document.getElementById('btn-toggle-margins').classList.toggle('active', showMargins);
      renderCanvas();
      return;
    }
    if (e.key === 's' || e.key === 'S') {
      spreadMode = !spreadMode;
      syncSpreadChrome();
      fitZoom();
      return;
    }
    if (e.key === 't' || e.key === 'T') {
      switchSidebarTab('tools');
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'e' || e.key === 'E')) {
      e.preventDefault();
      if (window.MegstudioEpub) MegstudioEpub.downloadEpub(doc, fileName);
      return;
    }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (selectedBlockId) {
        e.preventDefault();
        deleteSelectedBlock();
      }
      return;
    }
    if (selectedBlockId && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].indexOf(e.key) >= 0) {
      e.preventDefault();
      const step = e.shiftKey ? MegstudioEditor.SNAP * 4 : MegstudioEditor.SNAP;
      if (e.key === 'ArrowLeft') nudgeBlock(-step, 0);
      else if (e.key === 'ArrowRight') nudgeBlock(step, 0);
      else if (e.key === 'ArrowUp') nudgeBlock(0, -step);
      else if (e.key === 'ArrowDown') nudgeBlock(0, step);
    }
  });

  document.addEventListener('keyup', function (e) {
    if (e.code === 'Space' && spacePan) {
      spacePan = false;
      updateCanvasCursor();
    }
  });

  function hideStageMenu() {
    const menu = document.getElementById('meg-stage-menu');
    if (menu) menu.remove();
  }

  function showStageMenu(x, y, items) {
    hideStageMenu();
    const menu = document.createElement('div');
    menu.id = 'meg-stage-menu';
    menu.className = 'menu-dropdown is-fixed meg-ctx';
    menu.setAttribute('role', 'menu');
    menu.innerHTML = items.map(function (it) {
      if (it === 'sep') return '<div class="menu-sep"></div>';
      if (it.head) return '<div class="menu-label">' + esc(it.head) + '</div>';
      return '<button type="button" class="menu-item' + (it.danger ? ' danger' : '') + '" role="menuitem" data-act="' + esc(it.id) + '"' +
        (it.disabled ? ' disabled' : '') + '>' + esc(it.label) + '</button>';
    }).join('');
    document.body.appendChild(menu);
    const w = menu.offsetWidth || 180;
    const h = menu.offsetHeight || 40;
    menu.style.left = Math.max(8, Math.min(x, window.innerWidth - w - 8)) + 'px';
    menu.style.top = Math.max(8, Math.min(y, window.innerHeight - h - 8)) + 'px';
    menu.querySelectorAll('[data-act]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = btn.getAttribute('data-act');
        const item = items.find(function (it) { return it && it.id === id; });
        hideStageMenu();
        if (item && item.run && !item.disabled) item.run();
      });
    });
    setTimeout(function () {
      function onDoc(ev) {
        if (!menu.isConnected) return;
        if (!menu.contains(ev.target)) done();
      }
      function onKey(ev) {
        if (ev.key === 'Escape') done();
      }
      function done() {
        hideStageMenu();
        document.removeEventListener('mousedown', onDoc);
        document.removeEventListener('keydown', onKey);
      }
      document.addEventListener('mousedown', onDoc);
      document.addEventListener('keydown', onKey);
    }, 0);
  }

  function toggleGridFromMenu() {
    showGrid = !showGrid;
    const btn = document.getElementById('btn-toggle-grid');
    if (btn) btn.classList.toggle('active', showGrid);
    renderCanvas();
  }

  function toggleSpreadFromMenu() {
    spreadMode = !spreadMode;
    syncSpreadChrome();
    fitZoom();
  }

  function canvasMenuItems() {
    const items = [
      { head: 'Canvas' },
      { id: 'add-page', label: 'Add page', run: function () { addPage(null); } },
      { id: 'paste', label: 'Paste', disabled: !clipboard, run: pasteBlock },
      'sep',
      { id: 'fit', label: 'Fit page', run: fitZoom },
      { id: 'zin', label: 'Zoom in', run: function () { setZoomLevel(zoom + 0.1); } },
      { id: 'zout', label: 'Zoom out', run: function () { setZoomLevel(zoom - 0.1); } },
      { id: 'grid', label: showGrid ? 'Hide grid' : 'Show grid', run: toggleGridFromMenu },
    ];
    if (!masterEditId) {
      items.push({ id: 'spread', label: spreadMode ? 'Exit spread view' : 'View facing spread', run: toggleSpreadFromMenu });
    }
    return items;
  }

  function pageMenuItems(page) {
    const items = [{ head: 'Page' }];
    const idx = page && page.id ? pageIndex(page.id) : -1;
    items.push({ id: 'add-page', label: 'Add page', run: function () { addPage(null); } });
    if (page && !masterEditId && idx >= 0) {
      items.push({ id: 'dup-page', label: 'Duplicate page', run: function () { duplicatePage(page.id); } });
      items.push({
        id: 'rename-page',
        label: 'Rename page',
        run: async function () {
          const next = await inspectPrompt('Page name', page.name);
          if (next != null) renamePage(page.id, next);
        },
      });
      items.push({ id: 'up', label: 'Move page up', disabled: idx <= 0, run: function () { movePage(page.id, -1); } });
      items.push({ id: 'down', label: 'Move page down', disabled: idx >= doc.pages.length - 1, run: function () { movePage(page.id, 1); } });
      items.push({
        id: 'del-page',
        label: 'Delete page',
        danger: true,
        disabled: doc.pages.length <= 1,
        run: function () { deletePage(page.id); },
      });
    }
    items.push('sep');
    items.push({ id: 'paste', label: 'Paste', disabled: !clipboard, run: pasteBlock });
    items.push({ id: 'fit', label: 'Fit page', run: fitZoom });
    items.push({ id: 'grid', label: showGrid ? 'Hide grid' : 'Show grid', run: toggleGridFromMenu });
    if (!masterEditId) {
      items.push({ id: 'spread', label: spreadMode ? 'Exit spread view' : 'View facing spread', run: toggleSpreadFromMenu });
    }
    return items;
  }

  function blockMenuItems(block) {
    const items = [
      { head: 'Selection' },
      { id: 'cut', label: 'Cut', run: function () { copyBlock(); deleteSelectedBlock(); } },
      { id: 'copy', label: 'Copy', run: copyBlock },
      { id: 'paste', label: 'Paste', disabled: !clipboard, run: pasteBlock },
      { id: 'dup', label: 'Duplicate', run: function () { duplicateBlock(block); } },
      { id: 'del', label: 'Delete', danger: true, run: deleteSelectedBlock },
      'sep',
      { id: 'front', label: 'Bring to front', run: function () {
        const page = blocksPage();
        if (page) patchBlock(block, { zIndex: MegstudioData.nextZIndex(page) + 10 });
      } },
      { id: 'back', label: 'Send to back', run: function () { patchBlock(block, { zIndex: 1 }); } },
    ];
    if (block && block.type === 'image' && block.src && window.MegstudioImages && MegstudioImages.putTypeBehind) {
      items.push({
        id: 'type-behind',
        label: 'Text behind this photo',
        run: function () { runTypeBehind(block); },
      });
    }
    if (block && TEXT_TYPES.indexOf(block.type) >= 0 && window.MegstudioImages && MegstudioImages.frontImageUnder) {
      items.push({
        id: 'type-behind',
        label: 'Send behind photo',
        run: function () {
          const page = blocksPage();
          const image = page && MegstudioImages.frontImageUnder(page, block);
          if (!image) {
            setSaveStatus('', 'Overlap this text with a photo first');
            return;
          }
          runTypeBehind(image, block);
        },
      });
    }
    if (block && block.type === 'image' && block.src && window.PhotoLabHandoff) {
      items.push('sep');
      items.push({ id: 'photolab', label: 'Edit in PhotoLab', run: function () { editBlockInPhotoLab(block); } });
    }
    return items;
  }

  function onStageContextMenu(e) {
    if (!doc) return;
    const t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('.inline-editor, input, textarea, [contenteditable="true"]')) return;
    e.preventDefault();
    const blockNode = t.closest('.block');
    if (blockNode) {
      const block = findBlockAnywhere(blockNode.dataset.id);
      if (!block) return;
      const spread = blockNode.closest('[data-page-id]');
      if (spread && spread.dataset.pageId && !masterEditId && spread.dataset.pageId !== currentPageId) {
        currentPageId = spread.dataset.pageId;
      }
      if (selectedBlockIds.indexOf(block.id) < 0) setSelection(block.id);
      showStageMenu(e.clientX, e.clientY, blockMenuItems(block));
      return;
    }
    const pageNode = t.closest('.spread-page, #page-stage, .page-stage');
    if (pageNode) {
      const pid = pageNode.dataset && pageNode.dataset.pageId;
      if (pid && !masterEditId && pid !== currentPageId) {
        currentPageId = pid;
        setSelection(null);
        renderAll();
      }
      showStageMenu(e.clientX, e.clientY, pageMenuItems(currentPage() || canvasPage()));
      return;
    }
    showStageMenu(e.clientX, e.clientY, canvasMenuItems());
  }

  async function boot() {
    if (window.moreSpine) moreSpine.init({ tool: 'megstudio' });
    const hash = window.location.hash.replace(/^#/, '');
    const m = hash.match(/file=([^&]+)/);
    const shellMatch = hash.match(/shell=([^&]+)/);
    if (shellMatch && shellMatch[1] === 'flowmap') shellMode = true;
    if (!m) {
      window.location.href = 'dashboard.html#megstudio';
      return;
    }
    document.getElementById('btn-toggle-grid').classList.add('active');
    document.getElementById('btn-toggle-margins').classList.add('active');
    document.getElementById('btn-toggle-snap').classList.add('active');
    document.getElementById('btn-toggle-rulers').classList.add('active');
    setCanvasTool('select');
    buildShapeToolbar();
    initToolRail();
    if (window.MegstudioMenubar) {
      MegstudioMenubar.renderModuleMenus(document.getElementById('module-menus-anchor'));
    }
    initAppMenus();
    initPropsTabs();
    initExportMenu();
    switchSidebarTab('pages');
    initPanAndZoom();
    if (el.canvasScroll) {
      el.canvasScroll.addEventListener('contextmenu', onStageContextMenu);
      el.canvasScroll.addEventListener('scroll', hideStageMenu);
    }
    if (window.MegstudioShortcuts) MegstudioShortcuts.bind();
    await openMagazine(m[1]);
  }

  async function openMagazine(id) {
    if (window.moreLoad) moreLoad.boot(null, 'Opening magazine…');
    try {
      await loadFile(id);
      fitZoom();
      if (window.moreLoad) moreLoad.done();
    } catch (err) {
      console.error('[megstudio] load failed:', err);
      const msg = window.moreLoad
        ? moreLoad.say((err && err.message) || 'Couldn’t open magazine')
        : ((err && err.message) ? err.message : 'Couldn’t open magazine.');
      if (window.moreLoad) {
        moreLoad.fail(null, {
          message: msg,
          home: 'dashboard.html#megstudio',
          retry: function () { openMagazine(id); },
        });
      } else {
        await MoreDialog.alert(msg);
        window.location.href = 'dashboard.html#megstudio';
      }
    }
  }

  window.addEventListener('beforeunload', function () {
    if (window.MegstudioDraft && fileId && doc) {
      MegstudioDraft.cacheDraft(fileId, doc, fileName);
    }
  });

  boot();

  if (window.MegstudioPrintshop) {
    MegstudioPrintshop.downloadServerPrintPdf = downloadServerPrintPdf;
  }
})();
