/* studio-editor.js — Canvas rendering, drag, resize, guides */
(/** Initialize the studio editor module in its private scope. */ function (global) {
  'use strict';

  const SNAP = 8;
  const GRID_SIZE = 32;
  const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

  /** Visible image bounds inside a contain frame; the saved frame and crop remain unchanged. */
  function imageSelectionBounds(block, image) {
    if(!block || block.type!=='image' || block.objectFit!=='contain' || block.crop)return null;
    const sw=block.sourceWidth || (image && image.naturalWidth), sh=block.sourceHeight || (image && image.naturalHeight);
    if(!(sw>0 && sh>0 && block.width>0 && block.height>0))return null;
    // Canvas blocks have a one-pixel border on each side; object-fit uses the inner box.
    const frameWidth=Math.max(1,block.width-2), frameHeight=Math.max(1,block.height-2);
    const scale=Math.min(frameWidth/sw,frameHeight/sh), width=sw*scale,height=sh*scale;
    return {x:(frameWidth-width)/2,y:(frameHeight-height)/2,width,height};
  }
  function selectionBoundsStyle(bounds) {
    return 'left:'+bounds.x+'px;top:'+bounds.y+'px;width:'+bounds.width+'px;height:'+bounds.height+'px';
  }
  /** Attach selection chrome to the visible photo rather than its empty letterbox margins. */
  function selectionHandlesHtml(block, image, editable = true) {
    let handles = editable ? HANDLES.map(function (h) {
      return '<span class="resize-handle rh-' + h + '" data-handle="' + h + '"></span>';
    }).join('') : '';
    if(editable) handles += '<span class="rotate-handle" data-handle="rotate" title="Rotate (Shift: 15 degrees; Alt: 0.1 degrees)"></span>';
    const bounds=imageSelectionBounds(block,image);
    return bounds?'<div class="image-selection-bounds" style="'+selectionBoundsStyle(bounds)+'">'+handles+'</div>':handles;
  }

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /** Snap n and enabled and grid size. */
  function snap(n, enabled, gridSize) {
    if (!enabled) return Math.round(n);
    const step = gridSize || SNAP;
    return Math.round(n / step) * step;
  }

  /** Compute style attr. Returns the transformed text. */
  function styleAttr(css) {
    return String(css == null ? '' : css).replace(/"/g, '&quot;');
  }

  /** Block style. Returns the result of join. */
  function blockStyle(b, opts) {
    opts = opts || {};
    const doc = opts.doc;
    const pageBlocks = opts.pageBlocks;
    const rb = global.StudioTypography && doc
      ? StudioTypography.resolveTypo(b, doc)
      : (global.StudioData && global.StudioData.resolveBlockProps
        ? StudioData.resolveBlockProps(b, { textStyles: doc ? doc.textStyles : [] })
        : b);
    const rot = rb.rotation ? 'transform:rotate(' + rb.rotation + 'deg);transform-origin:center center;' : '';
    const opacity = rb.opacity != null && rb.opacity < 1 ? 'opacity:' + rb.opacity + ';' : '';
    const z = rb.zIndex != null ? 'z-index:' + rb.zIndex + ';' : '';
    const radius = rb.type !== 'image' && rb.borderRadius ? 'border-radius:' + rb.borderRadius + 'px;' : '';
    const typo = rb.type === 'image' ? '' : (global.StudioTypography
      ? StudioTypography.typographyCss(rb, doc)
      : [
        'font-size:' + (rb.fontSize || 14) + 'px',
        'font-family:' + (rb.fontFamily || 'Geist, system-ui, sans-serif'),
        'font-weight:' + (rb.fontWeight || 400),
        'font-style:' + (rb.fontStyle || 'normal'),
        'letter-spacing:' + (rb.letterSpacing || 0) + 'px',
        'color:' + (rb.color || '#111827'),
        'text-align:' + (rb.align || 'left'),
        'line-height:' + (rb.lineHeight || 1.4),
        rb.uppercase ? 'text-transform:uppercase' : '',
      ].filter(Boolean).join(';'));
    const wrapPad = '';
    const imgExtra = rb.type === 'image' && global.StudioImages
      ? StudioImages.imageExtraBlockStyle(StudioImages.resolveImage(rb))
      : '';
    const layerExtra = global.StudioLayers
      ? StudioLayers.layerStyleCss(rb)
      : '';
    const blendExtra = rb.blendMode && rb.blendMode !== 'normal' ? 'mix-blend-mode:' + rb.blendMode + ';' : '';
    const scrim = rb.textScrim === 'dark'
      ? 'linear-gradient(to bottom, rgba(0,0,0,0.12), rgba(0,0,0,0.62))'
      : (rb.textScrim === 'light'
        ? 'linear-gradient(to bottom, rgba(255,255,255,0.12), rgba(255,255,255,0.72))'
        : '');
    return [
      'left:' + rb.x + 'px', 'top:' + rb.y + 'px',
      'width:' + rb.width + 'px', 'height:' + rb.height + 'px',
      !['image','shape','divider','table','chart','barcode','group'].includes(rb.type) ? 'white-space:pre-wrap' : '',
      typo,
      'background:' + (rb.type === 'shape' || rb.type === 'image' && rb.src && !rb.smartFill ? 'transparent' : (scrim || rb.fill || 'transparent')),
      scrim ? 'padding:8px 10px;box-sizing:border-box' : '',
      rot, opacity, z, radius, wrapPad, imgExtra, layerExtra, blendExtra, global.StudioComposite ? StudioComposite.effectCss(rb) : '',
    ].join(';');
  }

  /** Block classes. Returns the result of c.trim. */
  function blockClasses(b, doc) {
    const rb = global.StudioTypography && doc
      ? StudioTypography.resolveTypo(b, doc)
      : b;
    let c = b.type;
    if (global.StudioTypography) {
      c += ' ' + StudioTypography.typographyClasses(rb);
    } else {
      if (rb.dropcap) c += ' dropcap';
      if (rb.uppercase) c += ' uppercase';
    }
    if (b.threadId || b.threadNext) c += ' threaded';
    if (b.layerHidden) c += ' layer-is-hidden';
    if (b.type === 'group') c += ' layer-group-block';
    if (b.componentId) c += ' linked-component';
    if (b.hasOverflow) c += ' has-overflow';
    if (b.jumpMarker) c += ' jump-marker';
    if (b.adSlot) c += ' ad-slot';
    if (rb.textShadowBlur || rb.textStrokeWidth || rb.textMaterial) c += ' type-halo';
    return c.trim();
  }

  /** Check whether selected. */
  function isSelected(b, opts) {
    if (!b || !opts) return false;
    if (opts.selectedIds && opts.selectedIds.indexOf(b.id) >= 0) return true;
    return opts.selectedId === b.id;
  }

  function canFitText(block) {
    return global.StudioTypography?.isTextBlock(block) && !block.textOnPath && !block.textVertical &&
      !(block.columnCount > 1) && !block.textWrap && !block.menuTable && !block.articleStats &&
      !block.threadId && !block.threadNext && block.type !== 'sidebar';
  }

  function measureTextFrame(block, doc, page) {
    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-20000px;top:0;visibility:hidden;pointer-events:none;contain:layout';
    host.innerHTML = renderBlockHtml({ ...block }, { doc, page, preview: true });
    const frame = host.firstElementChild;
    if (!frame) return null;
    Object.assign(frame.style, { transform: 'none', left: '0px', top: '0px' });
    document.body.appendChild(host);
    try {
      if (!canFitText(block)) {
        return { height: frame.scrollHeight, horizontal: frame.scrollWidth > frame.clientWidth + 1 };
      }
      frame.style.height = 'auto';
      const height = Math.max(1, Math.ceil(frame.getBoundingClientRect().height), frame.scrollHeight);
      const flow = frame.querySelector('.text-flow');
      return { height, horizontal: (flow || frame).scrollWidth > (flow || frame).clientWidth + 1 };
    } finally {
      host.remove();
    }
  }

  function showTextClipped(node, clipped) {
    if (!node) return;
    let warning = node.querySelector(':scope > .studio-overflow-warning');
    if (!clipped) { warning?.remove(); return; }
    if (warning) return;
    warning = document.createElement('span');
    warning.className = 'studio-overflow-warning';
    warning.textContent = 'Text clipped';
    warning.setAttribute('role', 'status');
    node.appendChild(warning);
  }

  /** Render block html. */
  function renderBlockHtml(b, opts) {
    opts = opts || {};
    const doc = opts.doc;
    const pageBlocks = opts.pageBlocks || (opts.page && opts.page.blocks) || [];
    const sel = isSelected(b, opts) ? ' selected' : '';
    const locked = b.locked || b.fromMaster ? ' locked' : '';
    const proof = opts.proofMode ? ' proof-block' : '';
    let inner = '';
    if (b.type === 'group') {
      inner = '<div class="group-layer-fill" aria-hidden="true"></div>';
    } else if (b.type === 'barcode') {
      inner = global.MoreEan
        ? MoreEan.renderSvg(b.barcodeValue, { format: b.barcodeFormat })
        : 'Barcode';
    } else if (b.type === 'image') {
      inner = global.StudioImages
        ? StudioImages.renderImageHtml(b)
        : (b.src
          ? '<img src="' + esc(b.src) + '" alt="" style="object-fit:' + esc(b.objectFit || 'cover') + '">'
          : esc(b.text || 'Image'));
    } else if (b.type === 'divider') {
      inner = '<div class="shape-fill" style="width:100%;height:100%;background:' + esc(b.fill || '#D1D5DB') + '"></div>';
    } else if (b.type === 'shape') {
      inner = global.StudioShapes ? StudioShapes.renderShapeSvg(b) : '';
      if (b.text && global.StudioShapes && StudioShapes.acceptsText(b)) {
        inner += '<div class="shape-label">' + esc(b.text) + '</div>';
      }
    } else if (b.type === 'table') {
      inner = global.StudioDataviz
        ? StudioDataviz.renderTableHtml(b)
        : (global.StudioPrint
          ? StudioPrint.renderTableHtml(b)
          : '<table class="studio-table"><tr><td>Table</td></tr></table>');
    } else if (b.type === 'chart') {
      inner = global.StudioDataviz
        ? StudioDataviz.renderChartHtml(b)
        : '<div class="studio-chart">Chart</div>';
    } else if (global.StudioTypography) {
      const displayText = (b.articleStats && global.StudioEditorial && opts.page)
        ? StudioEditorial.resolveArticleStatsText(b, opts.page, doc)
        : null;
      inner = displayText != null
        ? esc(displayText)
        : StudioTypography.renderTextContent(b, doc, pageBlocks);
      if (b.threadNext) inner += '<span class="thread-badge" title="Text continues in linked frame">↳</span>';
    } else {
      const displayText = (b.articleStats && global.StudioEditorial && opts.page)
        ? StudioEditorial.resolveArticleStatsText(b, opts.page, doc)
        : null;
      inner = esc(displayText != null ? displayText : (b.text || ''));
      if (b.threadNext) inner += '<span class="thread-badge" title="Text continues in linked frame">↳</span>';
    }
    if (global.StudioLayout && b.type === 'body') {
      b.hasOverflow = StudioLayout.detectOverflow(b, doc);
    }
    if (b.hasOverflow) {
      inner += '<span class="overflow-badge" title="Text overflows frame">Overflow</span>';
    }
    if (b.componentId) {
      inner += '<span class="component-badge" title="Linked component">⛓</span>';
    }
    if (b.jumpMarker) {
      inner += '<span class="jump-badge" title="Continuation jump line">Jump</span>';
    }
    if (b.adSlot) {
      inner += '<span class="ad-slot-badge" title="Advertisement slot">Ad</span>';
    }
    if (b.articleStats) {
      inner += '<span class="stats-badge" title="Auto-updated read time">Stats</span>';
    }
    let handles = '';
    const canEdit = isSelected(b, opts) && !b.locked && !b.fromMaster && !opts.preview && !opts.proofMode && !opts.pageEditLocked;
    if (isSelected(b,opts) && !opts.preview) handles = selectionHandlesHtml(b,null,canEdit);
    return '<div class="block ' + blockClasses(b, doc) + (canFitText(b) ? ' text-fit-frame' : '') + sel + locked + proof + '" data-id="' + b.id + '" style="' + styleAttr(blockStyle(b, { doc: doc, pageBlocks: pageBlocks })) + '">' +
      inner + handles + '</div>';
  }

  /** Render proof notes. Returns the result of notes.filter.map.join. */
  function renderProofNotes(page, notes, opts) {
    if (!opts || !opts.proofMode || !notes || !notes.length) return '';
    return notes.filter(/** Match n.page id to page.id. */ function (n) { return n.pageId === page.id; }).map(/** Complete notes.filter.map; run esc. */ function (n, i) {
      return '<div class="proof-pin" data-proof-id="' + esc(n.id) + '" style="left:' + n.x + 'px;top:' + n.y + 'px" title="' + esc(n.text || '') + '">' +
        (i + 1) + '</div>';
    }).join('');
  }

  /** Render page inner. */
  function renderPageInner(page, opts) {
    opts = opts || {};
    const doc = opts.doc;
    let blocks;
    if (global.StudioData && doc) {
      blocks = StudioData.getEffectiveBlocks(page, doc).map(/** Resolve block props. */ function (b) {
        return StudioData.resolveBlockProps(b, doc);
      }).filter(/** Report success. */ function (b) {
        if (opts.hideSpreadSpans && b.spreadSpan) return false;
        if (opts.preview || opts.proofMode) return !b.layerHidden;
        return true;
      });
      if (!opts.spread && !opts.hideSpreadSpans && doc && page && StudioData.getSpreadPair && StudioData.spreadSpanShift) {
        const pair = StudioData.getSpreadPair(doc, page.id);
        if (pair && pair[0] && pair[1] && pair[1].id === page.id) {
          StudioData.getEffectiveBlocks(pair[0], doc).forEach(/** Apply StudioData.spreadSpanShift and StudioData.resolveBlockProps to this entry. */ function (b) {
            if (!b.spreadSpan || b.layerHidden) return;
            const shift = StudioData.spreadSpanShift(b, pair[0].width);
            blocks.push(Object.assign({}, StudioData.resolveBlockProps(b, doc), shift));
          });
        }
      }
    } else {
      blocks = global.StudioData ? StudioData.sortedBlocks(page) : (page.blocks || []);
    }
    const proofOverlay = opts.proofMode ? '<div class="proof-watermark" aria-hidden="true">PROOF</div>' : '';
    const approvalBadge = global.StudioWorkflow ? StudioWorkflow.approvalBadgeHtml(page) : '';
    const lockOverlay = global.StudioWorkflow ? StudioWorkflow.pageLockOverlay(page) : '';
    const pageLocked = !!(page && page.editLocked);
    return '<div class="page-bg" style="background:' + esc(page.background || '#fff') + '"></div>' +
      renderOverlay(page, opts) +
      proofOverlay +
      approvalBadge +
      lockOverlay +
      blocks.filter(/** Exclude b.layer hidden. */ function (b) { return !b.layerHidden; }).map(/** Render block html. */ function (b) {
        return renderBlockHtml(b, {
          doc: doc,
          page: page,
          pageBlocks: page.blocks || [],
          selectedId: opts.selectedId,
          selectedIds: opts.selectedIds,
          preview: opts.preview,
          proofMode: opts.proofMode,
          pageEditLocked: pageLocked,
        });
      }).join('') +
      renderProofNotes(page, doc && doc.proofNotes, opts) +
      (global.StudioWorkflow ? StudioWorkflow.renderCommentPins(page, doc, opts) : '');
  }

  /** Compute editorial grid html. */
  function editorialGridHtml(page, doc) {
    const spec = StudioData.columnEdges(page, doc);
    if (!spec) return '';
    const cols = spec.edges.map(/** Complete spec.edges.map. */ function (x) {
      return '<div class="col-line" style="left:' + x + 'px"></div>';
    }).join('');
    return '<div class="page-editorial-grid" aria-hidden="true">' + cols +
      '<div class="base-lines" style="top:' + spec.marginTop + 'px;bottom:' + spec.marginBottom + 'px;background-size:100% ' + spec.baseline + 'px"></div></div>';
  }

  /** Render overlay. Returns html. */
  function renderOverlay(page, opts) {
    opts = opts || {};
    let html = '';
    if (opts.showGrid) {
      html += '<div class="page-grid" aria-hidden="true"></div>';
    }
    if (opts.showMargins && page.margin) {
      const m = page.margin;
      html += '<div class="page-margins" aria-hidden="true" style="inset:' + m + 'px"></div>';
    }
    if (opts.showBleed) {
      const bleed = opts.bleedSize != null ? opts.bleedSize : 12;
      html += '<div class="page-bleed" aria-hidden="true" style="inset:' + bleed + 'px"></div>';
    }
    if (opts.showBaseline && global.StudioData && StudioData.columnEdges) {
      html += editorialGridHtml(page, opts.doc);
    } else if (opts.showBaseline) {
      html += '<div class="page-baseline" aria-hidden="true"></div>';
    }
    if (opts.showGutter) {
      html += '<div class="page-gutter" aria-hidden="true"></div>';
    }
    return html;
  }

  /** Render stage html. Returns the result of renderPageInner. */
  function renderStageHtml(pages, opts) {
    opts = opts || {};
    if (!pages || !pages.length) return '';
    if (opts.spread && pages.length >= 2) {
      const parts = [];
      pages.forEach(/** Apply filter and renderPageInner to this entry. */ function (p, i) {
        const ids = opts.selectedIds || (opts.selectedId ? [opts.selectedId] : []);
        const pageSelectedIds = (p.blocks || []).filter(/** Check ids.index of against 0. */ function (b) { return ids.indexOf(b.id) >= 0; }).map(/** Select b.id. */ function (b) { return b.id; });
        const pageSelectedId = pageSelectedIds[0] || null;
        const face = p.spreadRole === 'left' ? 'Left'
          : p.spreadRole === 'right' ? 'Right'
          : (i === 0 ? 'Left' : 'Right');
        const isCurrent = opts.currentPageId && p.id === opts.currentPageId;
        parts.push(
          '<div class="page-stage spread-page' + (isCurrent ? ' is-current' : '') + '" data-page-id="' + p.id + '" style="width:' + p.width + 'px;height:' + p.height + 'px">' +
            '<div class="spread-face-badge" aria-hidden="true">' + face + '</div>' +
            renderPageInner(p, Object.assign({}, opts, { selectedId: pageSelectedId, selectedIds: pageSelectedIds, hideSpreadSpans: true })) +
          '</div>'
        );
        if (i === 0) {
          parts.push('<div class="spread-spine" aria-hidden="true"><span>Gutter</span></div>');
        }
      });
      const left = pages[0];
      const spine = global.StudioData && StudioData.SPREAD_SPINE != null ? StudioData.SPREAD_SPINE : 18;
      const spans = StudioData.getEffectiveBlocks(left, opts.doc || {}).filter(/** Select b.spread span and exclude b.layer hidden. */ function (b) { return b.spreadSpan && !b.layerHidden; });
      const overlay = spans.map(/** Render block html. */ function (b) {
        const box = StudioData.visualSpreadBox(b, left.width, spine);
        const view = Object.assign({}, b, { x: box.x, width: box.width });
        return renderBlockHtml(view, {
          doc: opts.doc,
          page: left,
          pageBlocks: left.blocks || [],
          selectedId: opts.selectedId,
          selectedIds: opts.selectedIds,
        });
      }).join('');
      return '<div class="spread-row">' + parts.join('') +
        (overlay ? '<div class="spread-span-layer">' + overlay + '</div>' : '') +
        '</div>';
    }
    const p = pages[0];
    return renderPageInner(p, opts);
  }

  /** Attach stage. Returns an object containing bindBlocks, syncSelection, updateTextBlock, finishEditing, destroy. */
  function attachStage(config) {
    const stageEl = config.stageEl;
    if (!stageEl) return { destroy: /** Destroy the supplied value. */ function () {} };

    let drag = null;
    let guidesEl = null;
    let guideKey = '';
    let marqueeEl = null;
    let shapePreviewEl = null;
    let pathPoints = null;
    let moveRaf = 0;
    let moveEvent = null;
    const nodeById = new Map();

    /** Read page. */
    function getPage() {
      return config.getPage && config.getPage();
    }

    /** Compute unavailable. */
    function unavailable(block) {
      if (!block) return true;
      if (!global.StudioLayers) return block.locked || block.layerHidden || block.fromMaster;
      const pages = config.getPages ? config.getPages() : [getPage()];
      const page = pages.find(/** Reuse p and select p.blocks and compute some. */ function (p) { return p && p.blocks && p.blocks.some(/** Match b.id to block.id. */ function (b) { return b.id === block.id; }); });
      const state = StudioLayers.layerState(page || { blocks: [] }, block);
      return state.hidden || state.locked;
    }

    /** Read selected ids. Returns the value selected by the condition. */
    function getSelectedIds() {
      if (config.getSelectedIds) return config.getSelectedIds() || [];
      const id = config.getSelectedId && config.getSelectedId();
      return id ? [id] : [];
    }

    /** Read block. */
    function getBlock(id) {
      const pages = config.getPages ? config.getPages() : [getPage()];
      for (let i = 0; i < pages.length; i++) {
        const page = pages[i];
        if (!page || !page.blocks) continue;
        const found = page.blocks.find(/** Match b.id to id. */ function (b) { return b.id === id; });
        if (found) return found;
      }
      return null;
    }

    /** Read shape tool. Returns the value selected by the condition. */
    function getShapeTool() {
      return config.getShapeTool ? config.getShapeTool() : null;
    }

    /** Compute page coords. Returns an object containing x, y. */
    function pageCoords(e) {
      const zoom = getZoom();
      const rect = stageEl.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) / zoom,
        y: (e.clientY - rect.top) / zoom,
      };
    }

    /** Clear shape preview. */
    function clearShapePreview() {
      if (shapePreviewEl) { shapePreviewEl.remove(); shapePreviewEl = null; }
    }

    /** Update shape preview. */
    function updateShapePreview(x1, y1, x2, y2) {
      const tool = getShapeTool();
      if (!tool || !global.StudioShapes || !StudioShapes.isDragTool(tool)) return;
      clearShapePreview();
      shapePreviewEl = document.createElement('div');
      shapePreviewEl.className = 'shape-draw-preview';
      const bounds = StudioShapes.createFromDraw(tool, x1, y1, x2, y2);
      shapePreviewEl.style.cssText = 'position:absolute;left:' + bounds.x + 'px;top:' + bounds.y + 'px;width:' + bounds.width + 'px;height:' + bounds.height + 'px;pointer-events:none;z-index:9996';
      shapePreviewEl.innerHTML = StudioShapes.previewSvg(tool, 0, 0, bounds.width, bounds.height);
      stageEl.appendChild(shapePreviewEl);
    }

    /** Compute finish path draw. */
    function finishPathDraw() {
      const tool = getShapeTool();
      if (!pathPoints || pathPoints.length < 2 || !global.StudioShapes) return;
      const block = StudioShapes.createFromPath(tool, pathPoints, {
        zIndex: config.nextZIndex ? config.nextZIndex() : 1,
      });
      pathPoints = null;
      clearShapePreview();
      if (block && config.onShapeCreated) config.onShapeCreated(block);
    }

    /** Read tool. Returns the value selected by the condition. */
    function getTool() {
      if (getShapeTool()) return 'shape';
      return config.getTool ? config.getTool() : 'select';
    }

    /** Snap on. Returns the value selected by the condition. */
    function snapOn() {
      return config.getSnapEnabled ? config.getSnapEnabled() : true;
    }

    /** Compute grid step. Returns the value selected by the condition. */
    function gridStep() {
      return config.getGridSize ? config.getGridSize() : GRID_SIZE;
    }

    /** Read zoom. Returns the value selected by the condition. */
    function getZoom() {
      return config.getZoom ? config.getZoom() : 1;
    }

    /** Compute blocks for move. Returns the result of concat.apply. */
    function blocksForMove(primaryId) {
      const ids = getSelectedIds();
      const roots = ids.indexOf(primaryId) >= 0 && ids.length > 1 ? ids : [primaryId];
      if (!global.StudioLayers) return roots.slice();
      const pages = config.getPages ? config.getPages() : [getPage()];
      return [].concat.apply([], pages.filter(Boolean).map(/** Transform the collection into result values. */ function (page) {
        return StudioLayers.descendants(page, roots).filter(/** Exclude state.locked and exclude state.hidden. */ function (b) {
          const state = StudioLayers.layerState(page, b);
          return !state.locked && !state.hidden;
        }).map(/** Select b.id. */ function (b) { return b.id; });
      }));
    }

    /** Ensure guides. Returns guides el. */
    function ensureGuides() {
      if (!guidesEl || guidesEl.parentNode !== stageEl) {
        guidesEl = document.createElement('div');
        guidesEl.className = 'snap-guides';
        stageEl.appendChild(guidesEl);
      }
      return guidesEl;
    }

    /** Clear guides. */
    function clearGuides() {
      guideKey = '';
      if (guidesEl) guidesEl.innerHTML = '';
    }

    /** Render the winning alignment guides and optional gap measurements. */
    function showGuides(lines, gaps = []) {
      const html = lines.map(line => {
        const vertical = line.type === 'v';
        return '<div class="guide-' + line.type + '" style="' + (vertical ? 'left:' : 'top:') + line.pos + 'px">' +
          (line.label ? '<span>' + line.label + '</span>' : '') + '</div>';
      }).join('') + gaps.map(gap => {
        const length = gap.stop - gap.start;
        const style = gap.axis === 'x'
          ? 'left:' + gap.start + 'px;top:' + gap.at + 'px;width:' + length + 'px'
          : 'top:' + gap.start + 'px;left:' + gap.at + 'px;height:' + length + 'px';
        return '<div class="studio-gap-guide studio-gap-' + gap.axis + '" style="' + style + '"><span>' +
          Number(length.toFixed(1)) + ' px</span></div>';
      }).join('');
      if (html === guideKey) return;
      guideKey = html;
      const guides = ensureGuides();
      guides.style.setProperty('--guide-label-scale', String(1 / getZoom()));
      guides.innerHTML = html;
    }

    /** Compute index nodes. */
    function indexNodes() {
      nodeById.clear();
      stageEl.querySelectorAll('.block').forEach(/** Collect this entry in nodeById. */ function (node) {
        if (node.dataset.id) nodeById.set(node.dataset.id, node);
      });
    }

    function transformTargets() {
      const page = getPage();
      const ids = getSelectedIds();
      if (!config.multiTransform || !page || ids.length < 2 || config.isPageEditLocked?.()) return [];
      const lockedLinks = new Set(page.blocks.filter(block =>
        block.photoLink?.id && StudioLayers.layerState(page, block).locked).map(block => block.photoLink.id));
      return StudioLayers.descendants(page, ids).filter(block => {
        if (block.type === 'group') return false;
        const state = StudioLayers.layerState(page, block);
        return !state.locked && !state.hidden && !lockedLinks.has(block.photoLink?.id);
      });
    }

    function transformBounds(blocks) {
      const boxes = blocks.map(StudioFeatures.bounds);
      const x = Math.min(...boxes.map(box => box.x));
      const y = Math.min(...boxes.map(box => box.y));
      return {
        x, y,
        width: Math.max(1, Math.max(...boxes.map(box => box.x + box.width)) - x),
        height: Math.max(1, Math.max(...boxes.map(box => box.y + box.height)) - y),
      };
    }

    function positionTransformBox(box, bounds) {
      Object.assign(box.style, {
        left: bounds.x + 'px', top: bounds.y + 'px',
        width: bounds.width + 'px', height: bounds.height + 'px',
      });
    }

    function startTransform(event, handle) {
      if (event.button !== 0 || drag || getTool() !== 'select') return;
      const blocks = transformTargets();
      if (blocks.length < 2) return;
      event.preventDefault();
      event.stopPropagation();
      const bounds = transformBounds(blocks);
      const point = pageCoords(event);
      drag = {
        mode: 'selection-transform', page: getPage(), handle, bounds, point,
        originals: blocks.map(block => ({
          block, x: block.x, y: block.y, width: block.width, height: block.height,
          rotation: block.rotation, fontSize: block.fontSize,
        })),
        moved: false,
      };
      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
      document.addEventListener('keydown', cancelTransform, true);
      global.addEventListener('blur', cancelTransform);
    }

    function applyTransform(event) {
      if (drag.page !== getPage()) return;
      const { bounds, point, handle, originals } = drag;
      const next = pageCoords(event);
      const rotating = handle === 'rotate';
      const x = bounds.x + bounds.width * (rotating ? .5 : Number(handle.includes('w')));
      const y = bounds.y + bounds.height * (rotating ? .5 : Number(handle.includes('n')));
      const dx = point.x - x, dy = point.y - y;
      const projection = ((next.x - point.x) * dx + (next.y - point.y) * dy) / Math.max(1, dx * dx + dy * dy);
      const scale = rotating ? 1 : Math.max(.05, ...originals.map(item => 1 / Math.max(1, Math.min(item.width, item.height))), 1 + projection);
      const delta = (Math.atan2(next.y - y, next.x - x) - Math.atan2(dy, dx)) * 180 / Math.PI;
      const increment = event.shiftKey ? 15 : event.altKey ? .1 : 1;
      const degrees = rotating ? Math.round(delta / increment) * increment : 0;
      const radians = degrees * Math.PI / 180;
      const sin = Math.sin(radians), cos = Math.cos(radians);
      drag.moved = scale !== 1 || degrees % 360 !== 0;
      for (const { block, ...original } of originals) {
        const cx = original.x + original.width / 2 - x;
        const cy = original.y + original.height / 2 - y;
        block.width = original.width * scale;
        block.height = original.height * scale;
        block.x = drag.moved ? x + (cx * cos - cy * sin) * scale - block.width / 2 : original.x;
        block.y = drag.moved ? y + (cx * sin + cy * cos) * scale - block.height / 2 : original.y;
        if (rotating) {
          if (drag.moved) block.rotation = (original.rotation || 0) + degrees;
          else if (original.rotation == null) delete block.rotation;
          else block.rotation = original.rotation;
        }
        if (original.fontSize != null && !rotating && !block.typographyStyleId && !block.textStyleId) block.fontSize = original.fontSize * scale;
        syncBlockNode(block);
        const node = nodeById.get(block.id);
        if (node && original.fontSize != null && !rotating) node.style.fontSize = block.fontSize + 'px';
      }
      const box = stageEl.querySelector('.selection-transform-box');
      if (box) positionTransformBox(box, transformBounds(originals.map(item => item.block)));
    }

    function removeTransformListeners() {
      document.removeEventListener('keydown', cancelTransform, true);
      global.removeEventListener('blur', cancelTransform);
    }

    function cancelTransform(event) {
      if (drag?.mode !== 'selection-transform') return;
      const undo = (event.ctrlKey || event.metaKey) && event.key?.toLowerCase() === 'z';
      if (event.type === 'keydown' && event.key !== 'Escape' && !undo) return;
      if (event.type === 'keydown') { event.preventDefault(); event.stopImmediatePropagation(); }
      for (const { block, ...original } of drag.originals) {
        for (const [key, value] of Object.entries(original)) {
          if (value === undefined) delete block[key];
          else block[key] = value;
        }
        syncBlockNode(block);
        if (original.fontSize != null && nodeById.has(block.id)) nodeById.get(block.id).style.fontSize = original.fontSize + 'px';
      }
      drag = null;
      cancelAnimationFrame(moveRaf);
      moveRaf = 0;
      moveEvent = null;
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      removeTransformListeners();
      syncSelectionChrome();
      config.onGeometryPreview?.();
    }

    let cancelGapDrag;
    function renderStackGap(ids) {
      cancelGapDrag?.();
      stageEl.querySelector('.studio-stack-gap')?.remove();
      if (!config.onStackGap || ids.length !== 1) return;
      const page = getPage(), group = getBlock(ids[0]);
      if (group?.autoLayout !== 'vertical') return;
      const children = page.blocks.filter(layer => layer.parentId === group.id)
        .sort((a, b) => a.y - b.y || a.x - b.x);
      if (!StudioLayers.canSpaceStack(page, group, children)) return;

      const gap = Math.max(0, group.layoutGap ?? 24);
      const first = children[0];
      const handle = document.createElement('button');
      handle.type = 'button';
      handle.className = 'studio-stack-gap';
      handle.style.left = first.x + first.width / 2 + 'px';
      handle.style.setProperty('--gap-handle-scale', 1 / getZoom());
      handle.title = 'Drag to adjust stack spacing. Use Up or Down for 1 px steps.';
      const display = value => {
        handle.style.top = first.y + first.height + value / 2 + 'px';
        handle.textContent = value + ' px';
        handle.setAttribute('aria-label', 'Stack gap: ' + value + ' pixels');
      };
      display(gap);
      let gesture;
      cancelGapDrag = () => finish(false);
      handle.onmousedown = event => event.stopPropagation();
      handle.onpointerdown = event => {
        if (event.button !== 0 || gesture) return;
        event.stopPropagation();
        gesture = { id: event.pointerId, start: event.clientY, zoom: getZoom(), value: gap };
        handle.setPointerCapture(event.pointerId);
      };
      handle.onpointermove = event => {
        if (gesture?.id !== event.pointerId) return;
        gesture.value = Math.max(0, Math.min(10000, Math.round(gap + (event.clientY - gesture.start) / gesture.zoom)));
        children.forEach((layer, index) => {
          const node = nodeById.get(layer.id);
          if (node) node.style.top = layer.y + index * (gesture.value - gap) + 'px';
        });
        display(gesture.value);
      };
      function finish(apply) {
        if (!gesture) return;
        const { value, id } = gesture;
        gesture = null;
        if (handle.hasPointerCapture(id)) handle.releasePointerCapture(id);
        children.forEach(syncBlockNode);
        display(gap);
        if (apply) config.onStackGap(group, value);
      }
      handle.onpointerup = event => { if (gesture?.id === event.pointerId) finish(true); };
      handle.onpointercancel = handle.onlostpointercapture = () => finish(false);
      handle.onkeydown = event => {
        if (event.key === 'Escape' && gesture) {
          event.stopPropagation();
          event.preventDefault();
          finish(false);
        }
        const direction = { ArrowUp: -1, ArrowDown: 1 }[event.key];
        if (!direction || gesture) return;
        event.preventDefault();
        event.stopPropagation();
        config.onStackGap(group, gap + direction * (event.shiftKey ? 10 : 1));
        stageEl.querySelector('.studio-stack-gap')?.focus({ preventScroll: true });
      };
      stageEl.appendChild(handle);
    }

    /** Synchronize selection chrome. */
    function syncSelectionChrome() {
      const ids = getSelectedIds();
      const lockedPage = config.isPageEditLocked && config.isPageEditLocked();
      const targets = transformTargets();
      stageEl.querySelector('.selection-transform-box')?.remove();
      stageEl.querySelectorAll('.block').forEach(/** Apply ids.indexOf and node.classList.contains to this entry. */ function (node) {
        const on = ids.indexOf(node.dataset.id) >= 0;
        const blockLocked = node.classList.contains('locked');
        node.classList.toggle('selected', on);
        node.querySelectorAll('.resize-handle, .rotate-handle, .image-selection-bounds').forEach(/** Apply h.remove to this entry. */ function (h) { h.remove(); });
        if (on && targets.length < 2) {
          node.insertAdjacentHTML('beforeend', selectionHandlesHtml(getBlock(node.dataset.id),node.querySelector('img'),!lockedPage && !blockLocked));
        }
      });
      renderStackGap(ids);
      if (targets.length < 2) return;
      const box = document.createElement('div');
      box.className = 'selection-transform-box';
      positionTransformBox(box, transformBounds(targets));
      const handles = [['nw', 'Scale selection'], ['ne', 'Scale selection'], ['sw', 'Scale selection'], ['se', 'Scale selection'], ['rotate', 'Rotate selection (Shift: 15°)']];
      for (const [handle, title] of handles) {
        const node = document.createElement('span');
        node.className = handle === 'rotate' ? 'rotate-handle' : 'resize-handle rh-' + handle;
        node.dataset.selectionHandle = handle;
        node.title = title;
        node.addEventListener('mousedown', event => startTransform(event, handle));
        box.appendChild(node);
      }
      stageEl.appendChild(box);
    }

    /** Synchronize block node. */
    function syncBlockNode(blk) {
      const node = nodeById.get(blk.id) || stageEl.querySelector('.block[data-id="' + blk.id + '"]');
      if (node) nodeById.set(blk.id, node);
      if (!node) return;
      let x = blk.x;
      let w = blk.width;
      if (blk.spreadSpan && node.closest && node.closest('.spread-span-layer') && global.StudioData) {
        const pages = config.getPages ? config.getPages() : [];
        const pw = pages[0] ? pages[0].width : 0;
        const box = StudioData.visualSpreadBox(blk, pw, StudioData.SPREAD_SPINE);
        x = box.x;
        w = box.width;
      }
      node.style.left = x + 'px';
      node.style.top = blk.y + 'px';
      node.style.width = w + 'px';
      node.style.height = blk.height + 'px';
      const chrome=node.querySelector('.image-selection-bounds'), bounds=imageSelectionBounds(blk,node.querySelector('img'));
      if(chrome && bounds)chrome.style.cssText=selectionBoundsStyle(bounds);

      if (blk.rotation) {
        node.style.transform = global.StudioComposite ? StudioComposite.transform(blk) : 'rotate(' + blk.rotation + 'deg)';
        node.style.transformOrigin = 'center center';
      } else {
        node.style.transform = global.StudioComposite ? StudioComposite.transform(blk) : '';
      }
    }

    /** Compute snap lines. Returns an object containing x, y, lines. */
    function computeSnapLines(block, nx, ny, skipIds, neighbors) {
      const page = getPage();
      if (!page || !snapOn()) return { x: nx, y: ny, lines: [] };
      const threshold = 6;
      const skip = skipIds || [];
      const edges = {
        l: nx, r: nx + block.width, cx: nx + block.width / 2,
        t: ny, b: ny + block.height, cy: ny + block.height / 2,
      };
      const margin = config.spacingGuides ? page.margin ?? 56 : page.margin || 56;
      const targetsX = [margin, page.width / 2, page.width - margin];
      const targetsY = [margin, page.height / 2, page.height - margin];
      const doc = config.getDoc ? config.getDoc() : null;
      if (doc && doc.showBaseline && global.StudioData && StudioData.columnEdges) {
        const spec = StudioData.columnEdges(page, doc);
        if (spec) {
          spec.edges.forEach(/** Collect this entry in targetsX. */ function (x) { targetsX.push(x); });
          spec.baselines.forEach(/** Collect this entry in targetsY. */ function (y) { targetsY.push(y); });
        }
      }
      const labelsX = targetsX.map((_, index) => ['Page margin', 'Page center', 'Page margin'][index] || 'Grid');
      const labelsY = targetsY.map((_, index) => ['Page margin', 'Page center', 'Page margin'][index] || 'Grid');
      for (const b of neighbors || page.blocks || []) {
        if (!neighbors && (b.id === block.id || skip.includes(b.id) ||
            (global.StudioLayers ? StudioLayers.layerState(page, b).hidden : b.layerHidden))) continue;
        targetsX.push(b.x, b.x + b.width / 2, b.x + b.width);
        targetsY.push(b.y, b.y + b.height / 2, b.y + b.height);
        labelsX.push('Layer edge', 'Layer center', 'Layer edge');
        labelsY.push('Layer edge', 'Layer center', 'Layer edge');
      }
      function bestMatch(values, targets, labels, type) {
        let best = null;
        for (const value of values) {
          for (let index = 0; index < targets.length; index++) {
            const delta = targets[index] - value;
            if (Math.abs(delta) <= threshold && (!best || Math.abs(delta) < Math.abs(best.delta))) {
              best = { delta, type, pos: targets[index], label: config.spacingGuides ? labels[index] : '' };
            }
          }
        }
        return best;
      }
      const x = bestMatch([edges.l, edges.cx, edges.r], targetsX, labelsX, 'v');
      const y = bestMatch([edges.t, edges.cy, edges.b], targetsY, labelsY, 'h');
      return { x: nx + (x?.delta || 0), y: ny + (y?.delta || 0), lines: [x, y].filter(Boolean) };
    }

    function prepareSpacing() {
      if (!config.spacingGuides || !drag.moveIds.length) return;
      const page = getPage();
      const ids = new Set(drag.moveIds);
      const bounds = page.blocks.filter(block => ids.has(block.id) && block.type !== 'group');
      if (!bounds.length) return;
      drag.spacingBounds = transformBounds(bounds);
      drag.spacingNeighbors = page.blocks.filter(block => !ids.has(block.id) &&
        block.type !== 'group' && !StudioLayers.layerState(page, block).hidden).map(StudioFeatures.bounds);
    }

    /** Handle mouse move. */
    function onMouseMove(e) {
      moveEvent = e;
      if (moveRaf) return;
      moveRaf = requestAnimationFrame(/** Defer applyMove until this scheduled callback. */ function () {
        moveRaf = 0;
        if (moveEvent) applyMove(moveEvent);
      });
    }

    /** Apply move. */
    function applyMove(e) {
      if (!drag) return;
      const zoom = getZoom();
      const step = gridStep();
      const snapEnabled = snapOn();

      if (drag.mode === 'selection-transform') {
        applyTransform(e);
        config.onGeometryPreview?.(drag.originals.map(item => item.block));
        return;
      }

      if (drag.mode === 'marquee') {
        const x1 = Math.min(drag.startX, e.clientX);
        const y1 = Math.min(drag.startY, e.clientY);
        const x2 = Math.max(drag.startX, e.clientX);
        const y2 = Math.max(drag.startY, e.clientY);
        if (!marqueeEl) {
          marqueeEl = document.createElement('div');
          marqueeEl.className = 'marquee-select';
          stageEl.appendChild(marqueeEl);
        }
        const rect = stageEl.getBoundingClientRect();
        marqueeEl.style.left = ((x1 - rect.left) / zoom) + 'px';
        marqueeEl.style.top = ((y1 - rect.top) / zoom) + 'px';
        marqueeEl.style.width = ((x2 - x1) / zoom) + 'px';
        marqueeEl.style.height = ((y2 - y1) / zoom) + 'px';
        return;
      }

      if (drag.mode === 'shape-drag') {
        updateShapePreview(drag.px1, drag.py1, pageCoords(e).x, pageCoords(e).y);
        return;
      }

      if (drag.mode === 'shape-path') {
        const pt = pageCoords(e);
        const last = pathPoints[pathPoints.length - 1];
        if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) > 3) {
          pathPoints.push(pt);
        }
        return;
      }

      if(drag.mode==='move' && drag.duplicateIntent && !drag.duplicateTransaction) {
        if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<4)return;
        const copy=config.onDuplicateDragStart && config.onDuplicateDragStart(drag.duplicateRoots,drag.id);
        if(!copy)return;
        drag.id=copy.id;drag.moveIds=copy.ids;drag.copyIds=new Set(copy.ids);drag.duplicateTransaction=copy.transaction;drag.starts={};
        copy.ids.forEach(id=>{const block=getBlock(id);if(block)drag.starts[id]={x:block.x,y:block.y};});
        const primary=getBlock(copy.id);drag.ox=primary.x;drag.oy=primary.y;
        prepareSpacing();
      }
      const b = getBlock(drag.id);
      if (unavailable(b)) return;

      if (drag.mode === 'move') {
        const dx = (e.clientX - drag.startX) / zoom;
        const dy = (e.clientY - drag.startY) / zoom;
        const bounds = drag.spacingBounds;
        const baseX = bounds ? bounds.x : drag.ox, baseY = bounds ? bounds.y : drag.oy;
        const nx = baseX + dx, ny = baseY + dy;
        const snapped = computeSnapLines(bounds || b, nx, ny, drag.moveIds, drag.spacingNeighbors);
        let finalX = snapped.lines.length ? Math.round(snapped.x) : snap(nx, snapEnabled, step);
        let finalY = snapped.lines.length ? Math.round(snapped.y) : snap(ny, snapEnabled, step);
        let gaps = [];
        if (bounds) {
          const page = getPage(), margin = page.margin ?? 56;
          const inspect = (x, y, tolerance) => [
            StudioFeatures.spacing({ ...bounds, x, y }, drag.spacingNeighbors, 'x', margin, page.width - margin, tolerance),
            StudioFeatures.spacing({ ...bounds, x, y }, drag.spacingNeighbors, 'y', margin, page.height - margin, tolerance),
          ];
          finalX = snapped.lines.some(line => line.type === 'v') ? snapped.x : baseX + Math.round(dx);
          finalY = snapped.lines.some(line => line.type === 'h') ? snapped.y : baseY + Math.round(dy);
          if (snapEnabled) {
            const [horizontal, vertical] = inspect(nx, ny, 6);
            if (horizontal.delta !== null) {
              finalX = nx + horizontal.delta;
              snapped.lines = snapped.lines.filter(line => line.type !== 'v');
            }
            if (vertical.delta !== null) {
              finalY = ny + vertical.delta;
              snapped.lines = snapped.lines.filter(line => line.type !== 'h');
            }
          }
          gaps = inspect(finalX, finalY, .001).flatMap(result =>
            snapEnabled && result.gaps.length ? result.gaps : e.altKey && !drag.duplicateIntent ? result.measurements : []);
        }
        const offX = finalX - baseX;
        const offY = finalY - baseY;
        drag.moveIds.forEach(/** Update blk.x, blk.y from drag.moveIds. */ function (bid) {
          const blk = getBlock(bid);
          if (!blk || (unavailable(blk) && !drag.copyIds?.has(bid))) return;
          const start = drag.starts[bid];
          if (!start) return;
          blk.x = bounds ? start.x + offX : Math.round(start.x + offX);
          blk.y = bounds ? start.y + offY : Math.round(start.y + offY);
          syncBlockNode(blk);
        });
        const box = stageEl.querySelector('.selection-transform-box');
        if (box) box.style.translate = offX + 'px ' + offY + 'px';
        showGuides(snapped.lines, gaps);
        drag.moved = true;
      } else if (drag.mode === 'resize') {
        const dx = (e.clientX - drag.startX) / zoom;
        const dy = (e.clientY - drag.startY) / zoom;
        let x = drag.ox, y = drag.oy, w = drag.ow, h = drag.oh;
        const hdl = drag.handle;
        if (hdl.indexOf('e') >= 0) w = Math.max(24, drag.ow + dx);
        if (hdl.indexOf('s') >= 0) h = Math.max(16, drag.oh + dy);
        if (hdl.indexOf('w') >= 0) { w = Math.max(24, drag.ow - dx); x = drag.ox + dx; }
        if (hdl.indexOf('n') >= 0) { h = Math.max(16, drag.oh - dy); y = drag.oy + dy; }
        b.x = snap(x, snapEnabled, step);
        b.y = snap(y, snapEnabled, step);
        b.width = snap(w, snapEnabled, step);
        b.height = snap(h, snapEnabled, step);
        // Corner handles scale photos rather than silently changing the frame's aspect ratio.
        // Hold Shift to resize the frame freely; side handles remain available for framing.
        if(b.type==='image' && hdl.length===2 && !e.shiftKey) {
          const sx=w/drag.ow, sy=h/drag.oh;
          let scale=Math.abs(sx-1)>=Math.abs(sy-1)?sx:sy;
          scale=Math.max(24/drag.ow,16/drag.oh,scale);
          if(Math.abs(sx-1)>=Math.abs(sy-1)) { b.width=snap(drag.ow*scale,snapEnabled,step); b.height=b.width*drag.oh/drag.ow; }
          else { b.height=snap(drag.oh*scale,snapEnabled,step); b.width=b.height*drag.ow/drag.oh; }
          if(hdl.includes('w'))b.x=drag.ox+drag.ow-b.width;
          if(hdl.includes('n'))b.y=drag.oy+drag.oh-b.height;
          if(drag.visual) {
            const box=drag.visual, sx=1+(hdl.includes('w')?-dx:dx)/box.width, sy=1+(hdl.includes('n')?-dy:dy)/box.height;
            const scale=Math.max(24/drag.ow,16/drag.oh,Math.abs(sx-1)>=Math.abs(sy-1)?sx:sy);
            b.width=(drag.ow-2)*scale+2; b.height=(drag.oh-2)*scale+2;
            const ax=box.x+(hdl.includes('w')?box.width:0), ay=box.y+(hdl.includes('n')?box.height:0);
            b.x=drag.ox+ax*(1-scale); b.y=drag.oy+ay*(1-scale);
          }

        }
        if (drag.children) {
          const start = drag.groupStart;
          const sx = b.width / start.width, sy = b.height / start.height;
          drag.children.forEach(/** Update child.x, child.y, child.width from drag.children. */ function (original) {
            const child = getBlock(original.id);
            child.x = b.x + (original.x - start.x) * sx;
            child.y = b.y + (original.y - start.y) * sy;
            child.width = original.width * sx;
            child.height = original.height * sy;
            if (original.fontSize != null && !child.typographyStyleId && !child.textStyleId) child.fontSize = original.fontSize * Math.min(sx, sy);
            syncBlockNode(child);
          });
        }
        clearGuides();
        syncBlockNode(b);
        drag.moved = true;
      } else if (drag.mode === 'rotate') {
        const cx = b.x + b.width / 2;
        const cy = b.y + b.height / 2;
        const rect = stageEl.getBoundingClientRect();
        const px = (e.clientX - rect.left) / zoom;
        const py = (e.clientY - rect.top) / zoom;
        const angle = Math.atan2(py - cy, px - cx) * 180 / Math.PI + 90;
        // Constrain or refine the angle without changing normal one-degree rotation.
        const increment = e.shiftKey ? 15 : e.altKey ? .1 : 1;
        b.rotation=Number((Math.round(angle/increment)*increment).toFixed(1));
        if (drag.children) {
          const radians = (b.rotation - drag.groupStart.rotation) * Math.PI / 180;
          drag.children.forEach(/** Update child.x, child.y, child.rotation from drag.children. */ function (original) {
            const child = getBlock(original.id);
            const dx = original.x + original.width / 2 - cx;
            const dy = original.y + original.height / 2 - cy;
            child.x = cx + dx * Math.cos(radians) - dy * Math.sin(radians) - original.width / 2;
            child.y = cy + dx * Math.sin(radians) + dy * Math.cos(radians) - original.height / 2;
            child.rotation = original.rotation + b.rotation - drag.groupStart.rotation;
            syncBlockNode(child);
          });
          b.rotation = drag.groupStart.rotation;
        }
        syncBlockNode(b);
        drag.moved = true;
      }
      if (config.onGeometryPreview && drag.moved) {
        const ids = drag.moveIds || [drag.id, ...(drag.children || []).map(child => child.id)];
        config.onGeometryPreview(ids.map(getBlock).filter(Boolean));
      }
    }

    /** Compute finish marquee. */
    function finishMarquee(e) {
      if (!marqueeEl) return;
      const zoom = getZoom();
      const rect = stageEl.getBoundingClientRect();
      const x1 = Math.min(drag.startX, e.clientX);
      const y1 = Math.min(drag.startY, e.clientY);
      const x2 = Math.max(drag.startX, e.clientX);
      const y2 = Math.max(drag.startY, e.clientY);
      const box = {
        l: (x1 - rect.left) / zoom,
        t: (y1 - rect.top) / zoom,
        r: (x2 - rect.left) / zoom,
        b: (y2 - rect.top) / zoom,
      };
      const page = getPage();
      const hits = [];
      if (page) {
        (page.blocks || []).forEach(/** Apply unavailable to this entry. */ function (blk) {
          if (unavailable(blk)) return;
          const br = blk.x + blk.width;
          const bb = blk.y + blk.height;
          if (blk.x < box.r && br > box.l && blk.y < box.b && bb > box.t) hits.push(blk.id);
        });
      }
      marqueeEl.remove();
      marqueeEl = null;
      if (config.onSelect) config.onSelect(hits.length ? hits : null, { additive: e.shiftKey });
    }

    /** Handle mouse up. */
    function removeCopyCancelHandlers() {
      document.removeEventListener('keydown',cancelCopyGesture,true);
      global.removeEventListener('blur',cancelCopyGesture);
    }
    function cancelCopyGesture(event) {
      if(!drag?.duplicateIntent)return;
      if(event.type==='keydown') {
        const cancel=event.key==='Escape' || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase()==='z');
        if(!cancel) {
          if(!['Alt','Shift','Control','Meta'].includes(event.key)){event.preventDefault();event.stopImmediatePropagation();}
          return;
        }
        event.preventDefault();event.stopImmediatePropagation();
      }
      const transaction=drag.duplicateTransaction;
      drag=null;cancelAnimationFrame(moveRaf);moveRaf=0;moveEvent=null;
      removeCopyCancelHandlers();clearGuides();
      document.removeEventListener('mousemove',onMouseMove);document.removeEventListener('mouseup',onMouseUp);
      if(transaction && config.onDuplicateDragCancel)config.onDuplicateDragCancel(transaction);
    }
    function onMouseUp(e) {
      if (drag?.mode === 'selection-transform' && drag.page !== getPage()) { cancelTransform(e); return; }
      if (moveRaf) {
        cancelAnimationFrame(moveRaf);
        moveRaf = 0;
        if (moveEvent) applyMove(moveEvent);
      }
      moveEvent = null;
      if (drag && drag.mode === 'marquee') finishMarquee(e);
      if (drag && drag.mode === 'shape-drag') {
        const pt = pageCoords(e);
        const tool = getShapeTool();
        const dx = Math.abs(pt.x - drag.px1);
        const dy = Math.abs(pt.y - drag.py1);
        clearShapePreview();
        if (tool && dx < 6 && dy < 6) {
          if (config.onCancelShapeTool) config.onCancelShapeTool();
          if (config.onSelect) config.onSelect(hitBlockAt(pt.x, pt.y));
        } else if (tool && global.StudioShapes) {
          const block = StudioShapes.createFromDraw(tool, drag.px1, drag.py1, pt.x, pt.y, {
            zIndex: config.nextZIndex ? config.nextZIndex() : 1,
          });
          if (config.onShapeCreated) config.onShapeCreated(block);
        }
      }
      if (drag && drag.mode === 'shape-path') {
        if (!pathPoints || pathPoints.length < 2) {
          pathPoints = null;
          clearShapePreview();
          if (config.onCancelShapeTool) config.onCancelShapeTool();
        } else {
          finishPathDraw();
        }
      }
      const finishedDrag = drag;
      removeCopyCancelHandlers();
      removeTransformListeners();
      if(finishedDrag?.duplicateTransaction && config.onDuplicateDragFinish && !config.onDuplicateDragFinish(finishedDrag.duplicateTransaction))finishedDrag.moved=false;
      if (finishedDrag && finishedDrag.moved && finishedDrag.mode !== 'shape-drag' && finishedDrag.mode !== 'shape-path' && finishedDrag.mode !== 'selection-transform' && !config.historyOnDragEnd && config.onHistoryPush) {
        if (global.StudioLayers) {
          const pages = config.getPages ? config.getPages() : [getPage()];
          pages.filter(Boolean).forEach(StudioLayers.syncGroupBounds);
        }
        config.onHistoryPush();
      }
      drag = null;
      clearGuides();
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      if (finishedDrag && finishedDrag.moved && finishedDrag.mode !== 'shape-drag' && finishedDrag.mode !== 'shape-path') {
        config.onDragEnd && config.onDragEnd(finishedDrag);
      }
    }

    /** Handle block mouse down. */
    function onBlockMouseDown(e) {
      if (e.button !== 0) return;
      if (getShapeTool() && config.onCancelShapeTool) config.onCancelShapeTool();
      if (getTool() === 'hand') return;
      if (config.isPageEditLocked && config.isPageEditLocked()) return;
      const handle = e.target.closest && e.target.closest('[data-handle]');
      const node = e.currentTarget;
      const id = node.dataset.id;
      const b = getBlock(id);
      if (!b) return;
      e.preventDefault();
      e.stopPropagation();

      if (unavailable(b)) {
        if (config.onSelect) config.onSelect(id, { additive: e.shiftKey, toggle: e.shiftKey });
        return;
      }

      const selectedIds=getSelectedIds();
      let duplicateWithinSelection=selectedIds.includes(id);
      if(e.altKey && !handle && !duplicateWithinSelection) {
        let parent=b.parentId;const seen=new Set();
        while(parent && !seen.has(parent)){
          if(selectedIds.includes(parent)){duplicateWithinSelection=true;break;}
          seen.add(parent);parent=getBlock(parent)?.parentId;
        }
      }
      if (handle && handle.dataset.handle === 'rotate') {
        drag = { id: id, mode: 'rotate', moved: false };
      } else if (handle) {
        drag = {
          id: id,
          mode: 'resize',
          handle: handle.dataset.handle,
          startX: e.clientX,
          startY: e.clientY,
          ox: b.x,
          oy: b.y,
          ow: b.width,
          oh: b.height,
          visual: imageSelectionBounds(b,node.querySelector('img')),
          moved: false,
        };
      } else {
        const moveIds = blocksForMove(id);
        const starts = {};
        moveIds.forEach(/** Update starts.bid from moveIds. */ function (bid) {
          const blk = getBlock(bid);
          if (blk) starts[bid] = { x: blk.x, y: blk.y };
        });
        drag = {
          id: id,
          mode: 'move',
          duplicateIntent:!!e.altKey && !!config.onDuplicateDragStart,
          duplicateRoots:duplicateWithinSelection?selectedIds.slice():[id],
          duplicateWithinSelection,
          moveIds: moveIds,
          starts: starts,
          startX: e.clientX,
          startY: e.clientY,
          ox: b.x,
          oy: b.y,
          moved: false,
        };
      }
      if (drag.mode === 'move') prepareSpacing();
      if (b.type === 'group' && (drag.mode === 'resize' || drag.mode === 'rotate') && global.StudioLayers) {
        const page = getPage();
        drag.groupStart = { x: b.x, y: b.y, width: b.width, height: b.height, rotation: b.rotation || 0 };
        drag.children = StudioLayers.descendants(page, [b.id]).filter(/** Exclude matching child.id and b.id and exclude unavailable. */ function (child) {
          return child.id !== b.id && !unavailable(child);
        }).map(/** Build a result with id, x, y, width, height, rotation. */ function (child) {
          return { id: child.id, x: child.x, y: child.y, width: child.width, height: child.height, rotation: child.rotation || 0, fontSize: child.fontSize };
        });
      }
      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
      if(drag.duplicateIntent){document.addEventListener('keydown',cancelCopyGesture,true);global.addEventListener('blur',cancelCopyGesture);}
      if (config.onSelect && !(drag.duplicateIntent && drag.duplicateWithinSelection)) {
        const additive = e.shiftKey;
        if (additive) config.onSelect(id, { additive: true, toggle: true });
        else if (getSelectedIds().indexOf(id) < 0) config.onSelect(id);
      }
    }

    /** Check whether stage background. */
    function isStageBackground(target) {
      if (!target) return false;
      return target === stageEl ||
        target.classList.contains('page-bg') ||
        target.classList.contains('page-grid') ||
        target.classList.contains('page-margins') ||
        target.classList.contains('page-bleed') ||
        target.classList.contains('page-baseline') ||
        target.classList.contains('page-gutter');
    }

    /** Handle stage mouse down. */
    function onStageMouseDown(e) {
      if (e.button !== 0) return;
      if (getTool() === 'hand') return;
      if (!isStageBackground(e.target)) return;

      const shapeTool = getShapeTool();
      if (shapeTool && global.StudioShapes) {
        e.preventDefault();
        const pt = pageCoords(e);
        if (StudioShapes.isPathTool(shapeTool)) {
          pathPoints = [pt];
          drag = { mode: 'shape-path', moved: true };
        } else if (StudioShapes.isDragTool(shapeTool)) {
          drag = { mode: 'shape-drag', px1: pt.x, py1: pt.y, moved: true };
          updateShapePreview(pt.x, pt.y, pt.x, pt.y);
        }
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
        return;
      }

      if (e.shiftKey) {
        drag = { mode: 'marquee', startX: e.clientX, startY: e.clientY, moved: false };
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
        return;
      }

      const placeType = config.getPlaceBlock ? config.getPlaceBlock() : null;
      if (placeType) {
        e.preventDefault();
        const pt = pageCoords(e);
        if (config.onPlaceBlock) config.onPlaceBlock(placeType, pt.x, pt.y);
        return;
      }

      config.onSelect && config.onSelect(null);
    }

    /** Compute hit block at. */
    function hitBlockAt(x, y) {
      const page = getPage();
      if (!page) return null;
      const blocks = (page.blocks || []).slice().sort(/** Complete slice.sort. */ function (a, b) { return (a.zIndex || 0) - (b.zIndex || 0); });
      for (let i = blocks.length - 1; i >= 0; i--) {
        const blk = blocks[i];
        if (unavailable(blk)) continue;
        if (x >= blk.x && x <= blk.x + blk.width && y >= blk.y && y <= blk.y + blk.height) return blk.id;
      }
      return null;
    }

    /** Handle block dbl click. */
    function onBlockDblClick(e) {
      if (getTool() === 'hand') return;
      const node = e.currentTarget;
      const b = getBlock(node.dataset.id);
      if (unavailable(b) || b.type === 'divider') return;
      if (b.type === 'image') {
        if (config.onPhotoCrop && b.src) {
          e.stopPropagation();
          config.onPhotoCrop(b, node);
        }
        return;
      }
      if (b.type === 'shape' && !(global.StudioShapes && StudioShapes.acceptsText(b))) return;
      e.stopPropagation();
      startInlineEdit(node, b);
    }

    let finishInline=null;
    /** Update text block. */
    function updateTextBlock(blk) {
      const old = nodeById.get(blk.id) || [...stageEl.querySelectorAll('.block')].find(/** Match n.dataset.id to blk.id. */ n => n.dataset.id === blk.id);
      if (!old) return;
      const template = document.createElement('template');
      template.innerHTML = renderBlockHtml(blk, {
        doc: config.getDoc ? config.getDoc() : null, page: getPage(),
        selectedIds: getSelectedIds(), selectedId: getSelectedIds()[0],
      });
      const next = template.content.firstElementChild;
      if (!next) return;
      old.replaceWith(next); nodeById.set(blk.id, next);
      next.addEventListener('mousedown', onBlockMouseDown);
      next.addEventListener('dblclick', onBlockDblClick);
      return next;
    }
    function readInlineText(editor) {
      const plain = value => value.replace(/\u00a0/g, ' ');
      const text = plain(editor.innerText);
      const runs = [];
      const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
      let cursor = 0;
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const value = plain(node.data);
        const start = text.indexOf(value, cursor);
        if (start < 0 || !value.length) continue;
        cursor = start + value.length;
        let weight = null, color = null, style = null;
        for (let element = node.parentElement; element && element !== editor; element = element.parentElement) {
          const explicitWeight = element.style.fontWeight;
          if (!weight && explicitWeight) weight = ['normal', '400'].includes(explicitWeight) ? 400 : Number(explicitWeight) >= 600 || explicitWeight === 'bold' ? 700 : null;
          if (!weight && element.matches('b,strong')) weight = 700;
          if (!style) style = element.style.fontStyle || (element.matches('i,em') ? 'italic' : null);
          const explicitColor = element.style.color || element.getAttribute('color');
          if (!color && explicitColor) {
            const rgb = explicitColor.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
            if (rgb) color = '#' + rgb.slice(1).map(channel => Number(channel).toString(16).padStart(2, '0')).join('');
            else if (/^#[0-9a-f]{6}$/i.test(explicitColor)) color = explicitColor.toLowerCase();
          }
        }
        if (weight || color || style) runs.push({ start, end: cursor, weight, color, style });
      }
      return { text, runs: StudioTypography.inlineRuns({ text, inlineText: { source: text, runs } }) };
    }

    /** Start inline edit. */
    function startInlineEdit(node, b) {
      if(finishInline)finishInline(true);
      let finished=false;
      const overlay = document.createElement('div');
      overlay.className = 'inline-editor';
      overlay.contentEditable = 'true';
      overlay.setAttribute('role', 'textbox');
      overlay.setAttribute('aria-label', 'Edit text on canvas');
      overlay.setAttribute('aria-multiline', 'true');
      overlay.spellcheck = b.spellCheck !== false;
      const rich = config.inlineFormatting && StudioTypography.isTextBlock(b) && !b.textOnPath && !b.articleStats && !b.menuTable &&
        !global.StudioTextMaterials?.settings(b);
      if (rich) overlay.innerHTML = StudioTypography.inlineHtml(b.text || '', StudioTypography.inlineRuns(b));
      else overlay.textContent = b.text || '';
      overlay.style.cssText = node.style.cssText;
      if(global.StudioTextMaterials&&StudioTextMaterials.settings(b)){overlay.style.cssText+=';'+StudioTextMaterials.css(b);overlay.style.caretColor=b.color&&b.color!=='transparent'?b.color:'#27262b';}
      overlay.style.border = '2px solid var(--accent,#000000)';
      overlay.style.outline = 'none';
      overlay.style.cursor = 'text';
      if (rich) overlay.style.textTransform = 'none';
      const fitting = config.inlineFormatting && canFitText(b);
      if (fitting) overlay.classList.add('text-fit-editor');
      overlay.style.zIndex = '9999';
      if (b.type === 'shape') {
        overlay.style.display = 'flex';
        overlay.style.alignItems = 'center';
        overlay.style.justifyContent = 'center';
        overlay.style.textAlign = 'center';
        overlay.style.whiteSpace = 'pre-wrap';
      }
      node.style.visibility = 'hidden';
      stageEl.appendChild(overlay);
      overlay.focus();
      const range = document.createRange();
      range.selectNodeContents(overlay);
      range.collapse(false);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);

      let toolbar, savedRange, fitFrame = 0;
      function queueFit() {
        if (!fitting || fitFrame) return;
        fitFrame = requestAnimationFrame(() => {
          fitFrame = 0;
          if (finished) return;
          const { text, runs } = readInlineText(overlay);
          const draft = { ...b, text, inlineText: { source: text, runs } };
          const metrics = measureTextFrame(draft, config.getDoc(), getPage());
          if (!metrics) return;
          const height = b.textHeightMode === 'auto' ? metrics.height : b.height;
          overlay.style.height = height + 'px';
          let warning = stageEl.querySelector('.studio-inline-fit-warning');
          if (!metrics.horizontal && metrics.height <= height) { warning?.remove(); return; }
          if (!warning) {
            warning = document.createElement('span');
            warning.className = 'studio-inline-fit-warning';
            warning.setAttribute('role', 'status');
            stageEl.appendChild(warning);
          }
          warning.textContent = 'Text clipped';
          warning.style.left = b.x + 'px';
          warning.style.top = b.y + height + 'px';
        });
      }
      if (fitting) {
        overlay.addEventListener('input', event => { if (!event.isComposing) queueFit(); });
        overlay.addEventListener('compositionend', queueFit);
        queueFit();
      }
      const viewport = stageEl.closest('.canvas-scroll');
      function positionToolbar() {
        if (!toolbar) return;
        const rect = savedRange?.getBoundingClientRect();
        const bounds = viewport?.getBoundingClientRect();
        toolbar.hidden = !rect || !rect.width || !!(bounds &&
          (rect.bottom <= bounds.top || rect.top >= bounds.bottom ||
           rect.right <= bounds.left || rect.left >= bounds.right));
        if (toolbar.hidden) return;
        const left = rect.left + (rect.width - toolbar.offsetWidth) / 2;
        const above = rect.top - toolbar.offsetHeight - 8;
        const top = above >= (bounds?.top ?? 0) + 8 ? above : rect.bottom + 8;
        toolbar.style.left = Math.max(8, Math.min(left, window.innerWidth - toolbar.offsetWidth - 8)) + 'px';
        toolbar.style.top = Math.max(8, Math.min(top, window.innerHeight - toolbar.offsetHeight - 8)) + 'px';
      }

      function rememberSelection() {
        if (!toolbar || toolbar.contains(document.activeElement)) return;
        const range = sel.rangeCount ? sel.getRangeAt(0) : null;
        savedRange = range && !range.collapsed && overlay.contains(range.commonAncestorContainer)
          ? range.cloneRange() : null;
        positionToolbar();
      }

      function format(command, value) {
        if (!savedRange || !overlay.contains(savedRange.commonAncestorContainer)) return;
        overlay.focus();
        sel.removeAllRanges();
        sel.addRange(savedRange);
        document.execCommand('styleWithCSS', false, true);
        document.execCommand(command, false, value);
        rememberSelection();
        queueFit();
      }

      if (rich) {
        toolbar = document.createElement('div');
        toolbar.className = 'studio-inline-format';
        toolbar.setAttribute('role', 'group');
        toolbar.setAttribute('aria-label', 'Format selected text');
        toolbar.hidden = true;
        toolbar.innerHTML = '<button type="button" title="Bold selected text" aria-label="Bold selected text"><strong>B</strong></button>' +
          '<button type="button" title="Italicize selected text" aria-label="Italicize selected text"><em>I</em></button>' +
          '<label>Color <input type="color" aria-label="Selected text color" value="#222222"></label>';
        document.body.appendChild(toolbar);
        const [bold, italic] = toolbar.querySelectorAll('button');
        const color = toolbar.querySelector('input');
        for (const button of [bold, italic]) button.addEventListener('mousedown', event => event.preventDefault());
        bold.addEventListener('click', () => format('bold'));
        italic.addEventListener('click', () => format('italic'));
        viewport?.addEventListener('scroll', positionToolbar);
        window.addEventListener('resize', positionToolbar);
        color.addEventListener('change', () => format('foreColor', color.value));
        document.addEventListener('selectionchange', rememberSelection);
        overlay.addEventListener('drop', event => event.preventDefault());
        overlay.addEventListener('paste', event => {
          event.preventDefault();
          document.execCommand('insertText', false, event.clipboardData.getData('text/plain'));
        });
      }

      function finish(save) {
        if (finished) return;
        finished = true; finishInline = null;
        cancelAnimationFrame(fitFrame);
        stageEl.querySelector('.studio-inline-fit-warning')?.remove();
        const result = rich ? readInlineText(overlay) : { text: overlay.innerText };
        document.removeEventListener('selectionchange', rememberSelection);
        viewport?.removeEventListener('scroll', positionToolbar);
        window.removeEventListener('resize', positionToolbar);
        toolbar?.remove();
        overlay.remove(); node.style.visibility = '';
        if (!save) return;
        if (config.onTextCommit) config.onTextCommit(b, result.text, result.runs);
        else if (result.text !== String(b.text || '')) {
          b.text = result.text;
          config.onHistoryPush?.();
          config.onBlockChange?.(b, true);
        }
      }
      finishInline=finish;
      overlay.addEventListener('keydown', /** Handle keydown for overlay; run ev.key.toLowerCase and ev.preventDefault. */ function (ev) {
        if (rich && (ev.ctrlKey || ev.metaKey) && ['b', 'i'].includes(ev.key.toLowerCase())) {
          ev.preventDefault();
          rememberSelection();
          format(ev.key.toLowerCase() === 'b' ? 'bold' : 'italic');
        }
        if (ev.key === 'Tab' && !ev.shiftKey && toolbar && !toolbar.hidden) {
          ev.preventDefault();
          toolbar.querySelector('button').focus();
        }
        if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='s'){ev.preventDefault();finish(true);if(config.onSave)config.onSave();}
        if (ev.key === 'Escape') { ev.preventDefault(); finish(false); }
        if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); finish(true); }
        ev.stopPropagation();
      });
      function handleBlur(event) {
        if (overlay.contains(event.relatedTarget) || toolbar?.contains(event.relatedTarget)) return;
        finish(true);
      }
      overlay.addEventListener('focusout', handleBlur);
      toolbar?.addEventListener('focusout', handleBlur);
      toolbar?.addEventListener('keydown', event => {
        event.stopPropagation();
        if (event.key === 'Escape') { event.preventDefault(); finish(false); }
        if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); finish(true); }
      });
    }

    /** Bind blocks. */
    function bindBlocks() {
      indexNodes();
      stageEl.querySelectorAll('.block').forEach(/** Apply node.removeEventListener and node.addEventListener to this entry. */ function (node) {
        node.removeEventListener('mousedown', onBlockMouseDown);
        node.removeEventListener('dblclick', onBlockDblClick);
        node.addEventListener('mousedown', onBlockMouseDown);
        node.addEventListener('dblclick', onBlockDblClick);
        const image=node.querySelector('img'), block=getBlock(node.dataset.id);
        if(image && block && block.type==='image' && block.objectFit==='contain') {
          const refresh=()=>{if(!drag && node.isConnected && node.classList.contains('selected'))syncSelectionChrome();};
          if(image.complete && image.naturalWidth)refresh();
          else image.addEventListener('load',refresh,{once:true});
        }

      });
      if (config.multiTransform && getSelectedIds().length > 1) syncSelectionChrome();
      else if (config.onStackGap) renderStackGap(getSelectedIds());
    }

    stageEl.addEventListener('mousedown', onStageMouseDown);

    return {
      bindBlocks: bindBlocks,
      syncSelection: syncSelectionChrome,
      updateLayerPositions(blocks) {
        blocks.forEach(syncBlockNode);
        syncSelectionChrome();
      },
      updateTextBlock,finishEditing:/** Compute finish editing. */ save=>{if(finishInline)finishInline(save);},
      destroy: /** Destroy the supplied value. */ function () {
        cancelGapDrag?.();
        if(drag?.duplicateIntent)cancelCopyGesture({type:'blur'});
        cancelTransform({type:'blur'});
        removeCopyCancelHandlers();
        stageEl.removeEventListener('mousedown', onStageMouseDown);
        if (guidesEl) guidesEl.remove();
        if (marqueeEl) marqueeEl.remove();
        clearShapePreview();
      },
    };
  }

  global.StudioEditor = {
    SNAP: SNAP,
    GRID_SIZE: GRID_SIZE,
    esc: esc,
    snap: snap,
    blockStyle: blockStyle,
    renderBlockHtml: renderBlockHtml,
    canFitText,
    measureTextFrame,
    showTextClipped,
    renderPageInner: renderPageInner,
    renderStageHtml: renderStageHtml,
    attachStage: attachStage,
  };
})(typeof window !== 'undefined' ? window : globalThis);
