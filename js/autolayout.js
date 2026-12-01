/**
 * autolayout.js — more Design Tool
 *
 * ─────────────────────────────────────────────────────────────────
 * CONCEPTS
 * ─────────────────────────────────────────────────────────────────
 *
 * CONTAINER SIZING MODES (stored on the parent element)
 *   el.alSizing = 'fixed'  — width/height are explicit px values (default)
 *   el.alSizing = 'hug'    — container shrinks to tightly wrap its children
 *
 * CHILD SIZING MODES (stored per-child as child.alSizing)
 *   child.alSizing = 'fixed'  — child keeps its own width/height (default)
 *   child.alSizing = 'fill'   — child grows to fill remaining space (flex: 1)
 *   child.alSizing = 'hug'    — child shrinks to fit its own content
 *
 * SPACING MODE (stored on parent as al.spacingMode)
 *   'packed'        — children packed together, gap controls spacing
 *   'space-between' — children spread to fill available space
 *
 * COUNTER-AXIS CHILD SIZING
 *   child.alCounterSizing = 'fixed'   — keeps own size on cross-axis
 *   child.alCounterSizing = 'stretch' — stretches to fill cross-axis
 *
 * ─────────────────────────────────────────────────────────────────
 * HUG CONTENTS ALGORITHM
 * ─────────────────────────────────────────────────────────────────
 *  1. For each child: use child.width / child.height as its contribution
 *  2. Sum along main axis + gaps + padding
 *  3. Max along cross axis + padding
 *  4. Write result back to el.width / el.height and update DOM
 *
 * ─────────────────────────────────────────────────────────────────
 */

const AutoLayout = (/** Initialize the autolayout module in its private scope. */ function () {

  // Numeric flex geometry keeps the 2D canvas, hit targets and export in agreement.
  /** Compute layout children. Returns children. */
  function layoutChildren(parent) {
    return LayerLayout.layoutChildren(parent);
  }
  /** Synchronize layout. */
  function syncLayout(id) {
    const parent=State.getElement(id);if(!parent?.autoLayout?.enabled)return;
    State.updateElementSilent(id,{children:layoutChildren(parent)});
  }
  /** Wrap selection. Returns group. Records undo history and marks the document as changed. */
  function wrapSelection() {
    const ids=State.getSelectedIds(),items=ids.map(/** Read element. */ id=>State.getElement(id));
    if(ids.length<2||items.some(/** Exclude el or select el.locked or select el. group child. */ el=>!el||el.locked||el._groupChild)){UI.showToast('Select two or more unlocked elements to create a stack');return null;}
    let group;State.pushHistory();
    State.runWithoutHistory(/** Complete State.runWithoutHistory; run State.groupElements and State.updateElementSilent. */ ()=>{group=State.groupElements(ids);if(group){State.updateElementSilent(group.id,{type:'frame',label:'Stack',clipContent:false});enable(group.id);syncLayout(group.id);}});
    if(group){State.notifyElements();State.markDirty();Canvas.renderAll();Canvas.selectElement(group.id);UI.showToast('Stack created — adjust direction, gap and padding in Auto layout');}
    return group;
  }

  /** Reparent ids and parent id. Returns an object containing ok, ids. Records undo history. */
  function reparent(ids, parentId) {
    if(State.getActiveGroupId?.())return {ok:false,error:'Exit group editing before moving layers'};
    if(State.get('rawPageHtml'))return {ok:false,error:'Use the HTML editor to change this page structure'};
    const elements=State.getAllElements(),order=State.getLayerOrder(),rows=[];
    const walk=/** Walk nodes and input. Returns the result of nodes.forEach. */ (nodes,ancestors=[])=>nodes.forEach(/** Apply walk to this entry. */ node=>{rows.push({node,ancestors});walk(node.children||[],[...ancestors,node]);});walk(Object.values(elements));
    if(!Array.isArray(ids)||!ids.length||ids.some(/** Exclude rows.filter.length against 1. */ id=>rows.filter(/** Match row.node.id to id. */ row=>row.node.id===id).length!==1))return {ok:false,error:'The selected layers could not be identified uniquely'};
    const wanted=new Set(ids),sources=rows.filter(/** Check membership in wanted and exclude row.ancestors.some. */ row=>wanted.has(row.node.id)&&!row.ancestors.some(/** Check membership in wanted. */ parent=>wanted.has(parent.id)));
    const destination=parentId?rows.find(/** Match row.node.id to parent id. */ row=>row.node.id===parentId):null;
    if(!sources.length||sources.some(/** Select row.node. group child or select row.node.locked or compute some. */ row=>row.node._groupChild||row.node.locked||row.ancestors.some(/** Select parent.locked. */ parent=>parent.locked)))return {ok:false,error:'Select unlocked layers to move'};
    if(parentId&&(!destination||!['frame','group','component'].includes(destination.node.type)||destination.node.buttonType||destination.node.locked||destination.ancestors.some(/** Select parent.locked. */ parent=>parent.locked)))return {ok:false,error:'Choose an unlocked container'};
    if(destination&&sources.some(/** Match row.node.id to parent id or compute some. */ row=>row.node.id===parentId||destination.ancestors.some(/** Match parent.id to row.node.id. */ parent=>parent.id===row.node.id)))return {ok:false,error:'A container cannot be moved into itself or its descendants'};
    if(sources.every(/** Complete sources.every; run row.ancestors.at. */ row=>row.ancestors.at(-1)?.id===(parentId||undefined)))return {ok:false,error:'Those layers are already in this container'};
    const rotate=/** Rotate x and y and degrees. Returns an object containing x, y. */ (x,y,degrees)=>{const rad=degrees*Math.PI/180;return {x:x*Math.cos(rad)-y*Math.sin(rad),y:x*Math.sin(rad)+y*Math.cos(rad)};};
    const pose=/** Compute pose. Returns an object containing x, y, angle. */ row=>{let x=row.node.x+row.node.width/2,y=row.node.y+row.node.height/2,angle=+row.node.rotation||0;for(const parent of [...row.ancestors].reverse()){const p=rotate(x-parent.width/2,y-parent.height/2,+parent.rotation||0);x=parent.x+parent.width/2+p.x;y=parent.y+parent.height/2+p.y;angle+=+parent.rotation||0;}return {x,y,angle};};
    const targetPose=destination?pose(destination):null;
    for(const source of sources){
      const world=pose(source),node=source.node,parent=source.ancestors.at(-1);
      if(parent)parent.children=parent.children.filter(/** Exclude matching child.id and node.id. */ child=>child.id!==node.id);else delete elements[node.id];
      const index=order.indexOf(node.id);if(index>=0)order.splice(index,1);
      if(destination){const local=rotate(world.x-targetPose.x,world.y-targetPose.y,-targetPose.angle);node.x=local.x+destination.node.width/2-node.width/2;node.y=local.y+destination.node.height/2-node.height/2;node.rotation=world.angle-targetPose.angle;destination.node.children=destination.node.children||[];destination.node.children.push(node);}
      else{node.x=world.x-node.width/2;node.y=world.y-node.height/2;node.rotation=world.angle;node.alSizing='fixed';node.alCounterSizing='fixed';elements[node.id]=node;order.push(node.id);}
    }
    State.pushHistory();State.runWithoutHistory(/** Complete State.runWithoutHistory; run State.markDirty and State.setSelectedIds. Marks the document as changed. */ ()=>{State.set('elements',elements);State.set('layerOrder',order);State.markDirty();State.setSelectedIds(destination?[destination.node.id]:sources.map(/** Select row.node.id. */ row=>row.node.id));});
    Canvas.renderAll();Panel.rebuildLayers?.();
    return {ok:true,ids:sources.map(/** Select row.node.id. */ row=>row.node.id)};
  }

  // ─── Apply flex styles to a container's inner element ───────────
  /**
   * Core CSS application. Called from canvas.js _applyAutoLayout.
   * Returns true if auto layout is active.
   */
  function applyToContainer(innerEl, el) {
    const al = el.autoLayout;
    if (!al || !al.enabled) {
      _clearContainerStyles(innerEl);
      return false;
    }

    const dir          = al.direction    || 'row';
    const gap          = al.gap          ?? 8;
    const align        = al.align        || 'flex-start';
    const spacingMode  = al.spacingMode  || 'packed';
    const pad          = al.padding      || { top:0, right:0, bottom:0, left:0 };

    // Justify: spacingMode overrides the justify select
    const justify = spacingMode === 'space-between'
      ? 'space-between'
      : (al.justify || 'flex-start');

    innerEl.style.display        = dir==='grid'?'grid':'flex';
    innerEl.style.gridTemplateColumns = dir==='grid'?'repeat('+LayerLayout.gridColumns(el)+',minmax(0,1fr))':'';
    innerEl.style.gridAutoRows = dir==='grid'?'max-content':'';
    innerEl.style.flexDirection  = dir === 'column' ? 'column' : 'row';
    innerEl.style.flexWrap       = dir === 'row-wrap' ? 'wrap' : 'nowrap';
    innerEl.style.alignContent   = 'flex-start';
    innerEl.style.gap            = gap + 'px';
    const spacing=LayerLayout.gaps(al);innerEl.style.rowGap=spacing.row+'px';innerEl.style.columnGap=spacing.column+'px';
    innerEl.style.alignItems     = align;
    innerEl.style.justifyContent = justify;
    innerEl.style.padding        = `${pad.top||0}px ${pad.right||0}px ${pad.bottom||0}px ${pad.left||0}px`;
    innerEl.style.boxSizing      = 'border-box';
    innerEl.style.overflow       = el.clipContent === false ? 'visible' : 'hidden';
    innerEl.style.position       = 'relative';

    return true;
  }

  /** Clear container styles. */
  function _clearContainerStyles(innerEl) {
    innerEl.style.display        = '';
    innerEl.style.gridTemplateColumns='';innerEl.style.gridAutoRows='';
    innerEl.style.flexDirection  = '';
    innerEl.style.flexWrap       = '';
    innerEl.style.alignContent   = '';
    innerEl.style.gap            = '';innerEl.style.rowGap='';innerEl.style.columnGap='';
    innerEl.style.alignItems     = '';
    innerEl.style.justifyContent = '';
    innerEl.style.padding        = '';
    innerEl.style.boxSizing      = '';
  }

  // ─── Apply flex-item styles to a child element ──────────────────
  /**
   * Called when rendering each child inside an auto layout container.
   * Applies flexGrow/flexShrink/flexBasis and cross-axis stretch.
   */
  function applyToChild(childDom, child, parentEl) {
    const al = parentEl.autoLayout;
    if (!al || !al.enabled) {
      // Not in auto layout — keep absolute positioning
      childDom.style.flexGrow    = '';
      childDom.style.flexShrink  = '';
      childDom.style.flexBasis   = '';
      childDom.style.alignSelf   = '';
      childDom.style.width       = child.width  + 'px';
      childDom.style.height      = child.height + 'px';
      childDom.style.position    = 'absolute';
      childDom.style.left        = child.x + 'px';
      childDom.style.top         = child.y + 'px';
      return;
    }

    const dir        = al.direction || 'row';
    const isRow      = dir !== 'column';
    const sizing     = child.alSizing        || 'fixed';
    const counterSz  = child.alCounterSizing || 'fixed';

    // In auto layout, children are flex items — no absolute positioning
    childDom.style.position = 'relative';
    childDom.style.left     = '';
    childDom.style.top      = '';
    childDom.style.flexShrink = '0';

    if(dir==='grid'){
      childDom.style.flexGrow='0';childDom.style.flexBasis='auto';childDom.style.minWidth='0';
      childDom.style.gridColumn='span '+(al.columnMode==='auto'?1:Math.max(1,Math.min(Math.round(+al.columns||3),Math.round(+child.gridColumnSpan||1))));
      childDom.style.width=sizing==='fill'?'100%':sizing==='hug'?'fit-content':child.width+'px';
      childDom.style.height=child.type==='image'&&+child.layoutAspectRatio>0?child.height+'px':counterSz==='stretch'?'100%':child.height+'px';
      childDom.style.justifySelf=al.justify==='center'?'center':al.justify==='flex-end'?'end':'start';
      childDom.style.alignSelf=al.align==='center'?'center':al.align==='flex-end'?'end':'start';return;
    }
    childDom.style.justifySelf='';childDom.style.gridColumn='';
    // Main-axis sizing
    if (sizing === 'fill') {
      childDom.style.flexGrow  = '1';
      childDom.style.flexBasis = '0';
      if (isRow) {
        childDom.style.width  = '0'; // flexBasis overrides
        childDom.style.height = child.height + 'px';
      } else {
        childDom.style.height = '0';
        childDom.style.width  = child.width + 'px';
      }
    } else if (sizing === 'hug') {
      childDom.style.flexGrow  = '0';
      childDom.style.flexBasis = 'auto';
      if (isRow) {
        childDom.style.width  = 'fit-content';
        childDom.style.height = child.height + 'px';
      } else {
        childDom.style.height = 'fit-content';
        childDom.style.width  = child.width + 'px';
      }
    } else {
      // fixed
      childDom.style.flexGrow  = '0';
      childDom.style.flexBasis = 'auto';
      childDom.style.width     = child.width  + 'px';
      childDom.style.height    = child.height + 'px';
    }

    // Cross-axis sizing
    if (counterSz === 'stretch') {
      childDom.style.alignSelf = 'stretch';
      if (isRow) childDom.style.height = '';
      else        childDom.style.width  = '';
    } else {
      childDom.style.alignSelf = '';
    }
  }

  // ─── Hug contents: compute and write back el.width/height ───────
  /**
   * For a container with alSizing='hug', measure its children and
   * update the element's width/height in State. Called after any
   * child change or on toggle.
   */
  function hugContainer(elId) {
    const el = State.getElement(elId);
    if (!el || !el.autoLayout || !el.autoLayout.enabled) return;
    if (el.alSizing !== 'hug') return;

    const al       = el.autoLayout;
    const dir      = al.direction || 'row';
    const isRow    = dir !== 'column';
    const spacing=LayerLayout.gaps(al);
    const gap      = dir==='column'?spacing.row:spacing.column;
    const pad      = al.padding || { top:0, right:0, bottom:0, left:0 };
    const padH     = (pad.left||0) + (pad.right||0);
    const padV     = (pad.top||0)  + (pad.bottom||0);
    const children = (el.children || []).filter(/** Exclude child.visible against false. */ child=>child.visible!==false);

    if (children.length === 0) {
      State.updateElementSilent(elId, { width: padH || 40, height: padV || 40 });
      State.notifyElements(); State.markDirty(); return;
    }

    if(dir==='row-wrap'||dir==='grid'){
      const laid=layoutChildren(el).filter(/** Exclude child.visible against false. */ child=>child.visible!==false);
      const height=Math.max(1,...laid.map(/** Combine child.y and child.height. */ child=>child.y+child.height))+ (pad.bottom||0);
      State.updateElementSilent(elId,{height}); State.notifyElements();State.markDirty();return;
    }
    let mainSize = 0, crossSize = 0;
    const gapTotal = Math.max(0, children.length - 1) * gap;

    children.forEach(/** Update mainSize, crossSize from children. */ child => {
      const cw = child.width  || 0;
      const ch = child.height || 0;
      if (isRow) {
        mainSize  += cw;
        crossSize  = Math.max(crossSize, ch);
      } else {
        mainSize  += ch;
        crossSize  = Math.max(crossSize, cw);
      }
    });

    mainSize += gapTotal;

    const newWidth  = isRow  ? mainSize + padH : crossSize + padH;
    const newHeight = isRow  ? crossSize + padV : mainSize + padV;

    State.updateElementSilent(elId, { width: newWidth, height: newHeight });
    State.notifyElements(); State.markDirty();
  }

  // ─── Enable auto layout on an element ───────────────────────────
  /**
   * Called when user toggles auto layout ON.
   * Intelligently sets defaults based on existing children layout.
   */
  function enable(elId) {
    const el = State.getElement(elId);
    if (!el || el.locked) return;

    // Detect direction from children position distribution
    const children = el.children || [];
    let direction = 'row';
    if (children.length >= 2) {
      const c0 = children[0], c1 = children[1];
      const dx = Math.abs((c1.x + c1.width/2) - (c0.x + c0.width/2));
      const dy = Math.abs((c1.y + c1.height/2) - (c0.y + c0.height/2));
      direction = dy > dx ? 'column' : 'row';
    }

    // Detect gap from children
    let gap = 8;
    if (children.length >= 2) {
      const sorted = [...children].sort(/** Compare a.y with b.y or compare a.x with b.x. */ (a, b) =>
        direction === 'column' ? a.y - b.y : a.x - b.x);
      if (direction === 'row') {
        gap = Math.round(Math.max(0, sorted[1].x - (sorted[0].x + sorted[0].width)));
      } else {
        gap = Math.round(Math.max(0, sorted[1].y - (sorted[0].y + sorted[0].height)));
      }
    }

    // Detect padding from first child position
    let padding = { top:0, right:0, bottom:0, left:0 };
    if (children.length > 0) {
      const xs = children.map(/** Select c.x. */ c => c.x);
      const ys = children.map(/** Select c.y. */ c => c.y);
      const minX = Math.min(...xs);
      const minY = Math.min(...ys);
      const maxXR = Math.max(...children.map(/** Combine c.x and c.width. */ c => c.x + c.width));
      const maxYB = Math.max(...children.map(/** Combine c.y and c.height. */ c => c.y + c.height));
      padding = {
        top:    Math.max(0, Math.round(minY)),
        left:   Math.max(0, Math.round(minX)),
        bottom: Math.max(0, Math.round(el.height - maxYB)),
        right:  Math.max(0, Math.round(el.width  - maxXR)),
      };
    }

    State.updateElement(elId, {
      autoLayout: {
        enabled:     true,
        direction,
        gap,
        align:       'flex-start',
        justify:     'flex-start',
        spacingMode: 'packed',
        padding,
      },
      children: [...children].sort(/** Compare a.y with b.y or compare a.x with b.x. */ (a,b)=>direction==='column'?a.y-b.y:a.x-b.x),
      alSizing: el.alSizing || 'fixed',
    });

    if (typeof Canvas !== 'undefined') Canvas.renderAll();
    if (typeof Panel  !== 'undefined') Panel.refresh(elId);
  }

  // ─── Disable auto layout ────────────────────────────────────────
  /** Compute disable. */
  function disable(elId) {
    const el = State.getElement(elId);
    if (!el || el.locked) return;
    State.updateElement(elId, { autoLayout: null, alSizing: 'fixed' });
    if (typeof Canvas !== 'undefined') Canvas.renderAll();
    if (typeof Panel  !== 'undefined') Panel.refresh(elId);
  }

  // ─── Update a single AL property ────────────────────────────────
  /** Compute patch. */
  function patch(elId, props) {
    const el = State.getElement(elId);
    if (!el || el.locked) return;
    const bp=typeof CanvasFeatures!=='undefined'?CanvasFeatures.getActiveBreakpointId():'desktop';
    if(bp!=='desktop'&&el.autoLayout?.enabled){
      const responsive=JSON.parse(JSON.stringify(el.responsive||{})),current=responsive[bp]?.autoLayout||{};
      if(Object.entries(props).every(/** Skip device edits that already have identical explicit overrides. */ ([key,value])=>JSON.stringify(current[key])===JSON.stringify(value)))return;
      responsive[bp]={...responsive[bp],autoLayout:{...current,...props}};
      State.updateElement(elId,{responsive});CanvasFeatures.invalidateAutoLayout();
      if(typeof Canvas!=='undefined')Canvas.renderAll();
      if(typeof Panel!=='undefined')Panel.refreshCode?.();return;
    }
    const base = el.autoLayout || {
      enabled: true, direction: 'row', gap: 8,
      align: 'flex-start', justify: 'flex-start',
      spacingMode: 'packed',
      padding: { top:0, right:0, bottom:0, left:0 },
    };
    if(Object.entries(props).every(([key,value])=>JSON.stringify(base[key])===JSON.stringify(value)))return;
    State.updateElement(elId, { autoLayout: { ...base, ...props } });
    if (el.alSizing === 'hug') hugContainer(elId);
    if (typeof Canvas !== 'undefined') Canvas.renderAll();
    if (typeof Panel  !== 'undefined' && Panel.refreshCode) Panel.refreshCode();
  }

  // ─── Set container sizing mode ───────────────────────────────────
  /** Set container sizing. */
  function setContainerSizing(elId, mode) {
    // mode: 'fixed' | 'hug'
    const el=State.getElement(elId);if(!el||el.locked||!['fixed','hug'].includes(mode))return;
    State.updateElement(elId, { alSizing: mode });
    if (mode === 'hug') hugContainer(elId);
    if (typeof Canvas !== 'undefined') Canvas.renderAll();
    if (typeof Panel  !== 'undefined') Panel.refresh(elId);
  }

  // ─── Set child sizing mode ───────────────────────────────────────
  /**
   * childId is the id within parent.children[].
   * mode: 'fixed' | 'fill' | 'hug'
   * axis: 'main' | 'counter'
   */
  function setChildSizing(parentId, childId, mode, axis) {
    const parent = State.getElement(parentId);
    if (!parent || parent.locked || !parent.children || !(axis==='counter'?['fixed','stretch']:['fixed','fill','hug']).includes(mode)) return;

    const child = parent.children.find(/** Match c.id to child id. */ c => c.id === childId);
    if (!child || child.locked) return;
    State.pushHistory();

    if (axis === 'counter') {
      child.alCounterSizing = mode;
    } else {
      child.alSizing = mode;
    }

    syncLayout(parentId);
    State.notifyElements();
    State.markDirty();

    if (parent.alSizing === 'hug') hugContainer(parentId);
    if (typeof Canvas !== 'undefined') Canvas.renderAll();
    if (typeof Panel  !== 'undefined') Panel.refresh(parentId);
  }

  /** Set child span. */
  function setChildSpan(parentId,childId,value) {
    const parent=State.getElement(parentId),child=parent?.children?.find(/** Match node.id to child id. */ node=>node.id===childId);
    if(!parent?.autoLayout?.enabled||parent.autoLayout.direction!=='grid'||parent.locked||!child||child.locked)return;
    const span=Math.max(1,Math.min(12,Math.round(+parent.autoLayout.columns||3),Math.round(+value||1)));
    if(child.gridColumnSpan===span)return;
    State.updateElement(parentId,{children:parent.children.map(/** Build a result with gridColumnSpan or reuse node. */ node=>node.id===childId?{...node,gridColumnSpan:span}:node)});
    if(parent.alSizing==='hug')hugContainer(parentId);
    Canvas.renderAll();
  }

  function setImageProportions(parentId,childId,preserve) {
    const parent=State.getElement(parentId),child=parent?.children?.find(n=>n.id===childId);
    if(!parent||parent.locked||!child||child.locked||child.type!=='image')return;
    const ratio=preserve?child.width/Math.max(1,child.height):null;
    State.updateElement(parentId,{children:parent.children.map(n=>n.id===childId?{...n,layoutAspectRatio:ratio}:n)});
    if(parent.alSizing==='hug')hugContainer(parentId);
    Canvas.renderAll();renderPanel(State.getElement(parentId));
  }

  // ─── Reorder children ───────────────────────────────────────────
  /** Reorder child. Records undo history and marks the document as changed. */
  function reorderChild(parentId, childId, direction) {
    // direction: 'up' | 'down' (up = earlier in array = visually left/top)
    const parent = State.getElement(parentId);
    if (!parent || !parent.children) return;

    const idx = parent.children.findIndex(/** Match c.id to child id. */ c => c.id === childId);
    if (idx < 0) return;

    const newIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (newIdx < 0 || newIdx >= parent.children.length || parent.locked || parent.children[idx].locked) return;
    State.pushHistory();

    const arr = [...parent.children];
    [arr[idx], arr[newIdx]] = [arr[newIdx], arr[idx]];
    parent.children = arr;

    syncLayout(parentId);
    State.notifyElements();
    State.markDirty();
    if (typeof Canvas !== 'undefined') Canvas.renderAll();
    if (typeof Panel  !== 'undefined') Panel.refresh(parentId);
  }

  // ─── Panel UI renderer ───────────────────────────────────────────
  /**
   * Renders the full auto layout section in the right panel.
   * Replaces the static HTML-bound approach with a fully dynamic one
   * so sizing modes and child controls are always in sync.
   */
  function renderPanel(el) {
    if (!el) return;
    if(typeof CanvasFeatures!=='undefined')el=CanvasFeatures.resolveElement(State.getElement(el.id)||el);
    const section = document.getElementById('prop-section-autolayout');
    if (!section) return;
    if(['al-grid-columns','al-min-column-width','al-row-gap','al-column-gap'].includes(document.activeElement?.id) && section.contains(document.activeElement) && section.dataset.layoutElement===el.id)return;
    section.dataset.layoutElement=el.id;

    const al    = el.autoLayout || null;
    const isOn  = !!(al && al.enabled);
    const elId  = el.id;

    // Build the label row with toggle
    let html = `
      <div class="prop-section-label-row">
        <span class="prop-section-label">Auto layout</span>
        <div style="display:flex;align-items:center;gap:6px;margin-left:auto;">
          <span style="font-size:11px;color:var(--color-text-secondary);"
            id="al-toggle-label">${isOn ? 'On' : 'Off'}</span>
          <div id="al-toggle-track" role="switch" tabindex="0" aria-label="Auto layout" aria-checked="${isOn}"
            style="width:28px;height:16px;border-radius:9px;
                   background:${isOn ? '#1A56DB' : '#D1D5DB'};
                   position:relative;cursor:pointer;transition:background .15s;flex-shrink:0;">
            <div id="al-toggle-thumb"
              style="width:12px;height:12px;border-radius:50%;background:#fff;
                     position:absolute;top:2px;
                     left:${isOn ? '14px' : '2px'};
                     transition:left .15s;box-shadow:0 1px 3px rgba(0,0,0,.2);"></div>
          </div>
        </div>
      </div>`;

    if (isOn) {
      const dir         = al.direction    || 'row';
      const gap         = al.gap          ?? 8;
      const align       = al.align        || 'flex-start';
      const justify     = al.justify      || 'flex-start';
      const spacingMode = al.spacingMode  || 'packed';
      const pad         = al.padding      || { top:0, right:0, bottom:0, left:0 };
      const containerSz = el.alSizing     || 'fixed';

      const dirBtn = /** Compute dir btn. */ (d, icon, title) => {
        const active = dir === d;
        return `<button class="al-dir-btn" data-al-dir="${d}" title="${title}"
          style="width:26px;height:26px;border:1px solid ${active ? '#6366F1' : 'var(--color-border)'};
                 border-radius:5px;background:${active ? '#EEF2FF' : 'var(--color-surface)'};
                 color:${active ? '#4F46E5' : 'inherit'};
                 cursor:pointer;display:flex;align-items:center;justify-content:center;">
          ${icon}
        </button>`;
      };

      html += `<p class="al-device-scope">${typeof CanvasFeatures!=='undefined'&&CanvasFeatures.getActiveBreakpointId()!=='desktop'?'Direction, spacing, padding and columns apply to this device. Enable, sizing and child order stay shared.':'Desktop base layout. Device overrides stay independent.'}</p><div id="al-controls" style="padding-top:6px;">

        <!-- Direction row -->
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
          <span class="prop-label" style="font-size:11px;">Direction</span>
          <div style="display:flex;gap:3px;" id="al-direction-group">
            ${dirBtn('row',     '<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M5 12h14M15 7l5 5-5 5"/></svg>', 'Horizontal')}
            ${dirBtn('column',  '<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 5v14M7 15l5 5 5-5"/></svg>', 'Vertical')}
            ${dirBtn('row-wrap','<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 014-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 01-4 4H3"/></svg>', 'Wrap')}
            ${dirBtn('grid','<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor"><rect x="1" y="1" width="5" height="5"/><rect x="8" y="1" width="5" height="5"/><rect x="1" y="8" width="5" height="5"/><rect x="8" y="8" width="5" height="5"/></svg>','Grid')}
          </div>
        </div>

        ${dir==='grid'?`<label style="display:flex;justify-content:space-between;align-items:center;font-size:11px;margin-bottom:8px;">Columns<select id="al-column-mode" aria-label="Grid column mode"><option value="fixed" ${al.columnMode!=='auto'?'selected':''}>Fixed count</option><option value="auto" ${al.columnMode==='auto'?'selected':''}>Auto columns</option></select></label>
        ${al.columnMode==='auto'?`<label style="font-size:11px;display:flex;justify-content:space-between;">Minimum card width<input id="al-min-column-width" aria-label="Minimum card width" type="number" min="40" max="2000" value="${Math.max(40,+al.minColumnWidth||240)}" style="width:64px;"></label><p style="font-size:11px;line-height:1.5;color:var(--text-secondary);"><span id="al-column-summary">${LayerLayout.gridColumns(el)} columns at this width.</span> Cards reflow automatically; each card uses one column. <button type="button" id="al-fill-cards" style="margin-top:6px;font-size:11px;">Fill all cards</button></p>`:`<label style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:8px;">Count<input id="al-grid-columns" aria-label="Grid column count" type="number" min="1" max="12" value="${Math.max(1,Math.min(12,Math.round(+al.columns||3)))}" style="width:56px;"></label>`}`:''}
        ${dir==='grid'||dir==='row-wrap'?`<div class="prop-grid-2" style="margin-bottom:8px;"><label class="prop-field"><span class="prop-label">Row gap</span><input class="prop-input" id="al-row-gap" type="number" aria-label="Row gap" min="0" max="1000" value="${LayerLayout.gaps(al).row}"></label><label class="prop-field"><span class="prop-label">Column gap</span><input class="prop-input" id="al-column-gap" type="number" aria-label="Column gap" min="0" max="1000" value="${LayerLayout.gaps(al).column}"></label></div>`:''}

        <!-- Spacing mode -->
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
          <span class="prop-label" style="font-size:11px;">Spacing</span>
          <div style="display:flex;gap:3px;" id="al-spacing-group">
            ${_spacingBtn('packed',        spacingMode, '<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="8" width="4" height="8" rx="1"/><rect x="10" y="8" width="4" height="8" rx="1"/><rect x="17" y="8" width="4" height="8" rx="1"/></svg>', 'Packed')}
            ${_spacingBtn('space-between', spacingMode, '<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="2" y="8" width="4" height="8" rx="1"/><rect x="10" y="8" width="4" height="8" rx="1"/><rect x="18" y="8" width="4" height="8" rx="1"/></svg>', 'Space between')}
          </div>
        </div>

        <!-- Gap + Align -->
        <div class="prop-grid-2" style="margin-bottom:6px;">
          <div class="prop-field">
            <label class="prop-label">Gap</label>
            <input class="prop-input" type="number" id="al-gap" min="0" value="${gap}" />
          </div>
          <div class="prop-field">
            <label class="prop-label">Align</label>
            <select class="prop-select" id="al-align">
              <option value="flex-start" ${align==='flex-start'?'selected':''}>Start</option>
              <option value="center"     ${align==='center'?'selected':''}>Center</option>
              <option value="flex-end"   ${align==='flex-end'?'selected':''}>End</option>
              <option value="stretch"    ${align==='stretch'?'selected':''}>Stretch</option>
            </select>
          </div>
        </div>

        <!-- Justify (only shown in packed mode) -->
        <div class="prop-field prop-field-full" id="al-justify-row"
          style="margin-bottom:6px;${spacingMode === 'space-between' ? 'display:none;' : ''}">
          <label class="prop-label">Justify</label>
          <select class="prop-select" id="al-justify">
            <option value="flex-start"   ${justify==='flex-start'?'selected':''}>Start</option>
            <option value="center"       ${justify==='center'?'selected':''}>Center</option>
            <option value="flex-end"     ${justify==='flex-end'?'selected':''}>End</option>
            <option value="space-between"${justify==='space-between'?'selected':''}>Space between</option>
            <option value="space-around" ${justify==='space-around'?'selected':''}>Space around</option>
            <option value="space-evenly" ${justify==='space-evenly'?'selected':''}>Space evenly</option>
          </select>
        </div>

        <!-- Container sizing -->
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
          <span class="prop-label" style="font-size:11px;">Container</span>
          <div style="display:flex;gap:3px;" id="al-container-sizing">
            ${_sizingBtn('fixed', containerSz, 'Fixed')}
            ${_sizingBtn('hug',   containerSz, 'Hug')}
          </div>
        </div>

        <!-- Inner padding -->
        <div style="margin-bottom:4px;">
          <span class="prop-label" style="font-size:11px;">Inner padding</span>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:4px;margin-bottom:8px;">
          <div class="prop-field"><label class="prop-label">T</label><input class="prop-input" type="number" id="al-pad-top"    min="0" value="${pad.top||0}" /></div>
          <div class="prop-field"><label class="prop-label">R</label><input class="prop-input" type="number" id="al-pad-right"  min="0" value="${pad.right||0}" /></div>
          <div class="prop-field"><label class="prop-label">B</label><input class="prop-input" type="number" id="al-pad-bottom" min="0" value="${pad.bottom||0}" /></div>
          <div class="prop-field"><label class="prop-label">L</label><input class="prop-input" type="number" id="al-pad-left"   min="0" value="${pad.left||0}" /></div>
        </div>

        <!-- Children sizing list -->
        ${_buildChildrenSizingHTML(el)}
      </div>`;
    }

    if(!isOn && el.children?.length)html+='<div style="margin-top:8px;font-size:11px;">Contents'+el.children.map(/** Complete el.children.map; run _esc. */ child=>'<div style="display:flex;gap:8px;align-items:center;margin-top:6px;"><span style="flex:1;">'+_esc(child.label||child.type)+'</span><button type="button" class="al-child-extract-btn" data-child-id="'+_esc(child.id)+'" title="Move to page">Move out</button></div>').join('')+'</div>';

    // Replace section contents
    section.innerHTML = html;
    _bindPanelEvents(el);
  }

  /** Compute spacing btn. */
  function _spacingBtn(mode, current, icon, title) {
    const active = mode === current;
    return `<button class="al-spacing-btn" data-spacing="${mode}" title="${title}"
      style="width:26px;height:26px;border:1px solid ${active ? '#6366F1' : 'var(--color-border)'};
             border-radius:5px;background:${active ? '#EEF2FF' : 'var(--color-surface)'};
             color:${active ? '#4F46E5' : 'inherit'};
             cursor:pointer;display:flex;align-items:center;justify-content:center;">
      ${icon}
    </button>`;
  }

  /** Compute sizing btn. */
  function _sizingBtn(mode, current, label) {
    const active = mode === current;
    return `<button class="al-container-sz-btn" data-sz="${mode}"
      style="padding:2px 8px;font-size:11px;
             border:1px solid ${active ? '#6366F1' : 'var(--color-border)'};
             border-radius:4px;
             background:${active ? '#EEF2FF' : 'var(--color-surface)'};
             color:${active ? '#4F46E5' : 'var(--color-text-secondary)'};
             cursor:pointer;font-weight:${active ? '500' : '400'};">
      ${label}
    </button>`;
  }

  /** Build children sizing html. */
  function _buildChildrenSizingHTML(el) {
    const children = el.children || [];
    if (!children.length) return '';
    const al     = el.autoLayout;
    const dir    = al ? (al.direction || 'row') : 'row';
    const isRow  = dir !== 'column';
    const mainAxisLabel  = isRow ? 'W' : 'H';
    const crossAxisLabel = isRow ? 'H' : 'W';

    const rows = children.map(/** Build the formatted text. */ child => {
      const sizing    = child.alSizing        || 'fixed';
      const counterSz = child.alCounterSizing || 'fixed';

      const mainOptions = ['fixed','fill','hug'].map(/** Build the formatted text. */ m =>
        `<option value="${m}" ${sizing===m?'selected':''}>${_cap(m)}</option>`
      ).join('');
      const crossOptions = ['fixed','stretch'].map(/** Build the formatted text. */ m =>
        `<option value="${m}" ${counterSz===m?'selected':''}>${_cap(m)}</option>`
      ).join('');

      return `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:4px;padding:3px 0;
                           border-bottom:1px solid var(--color-border-subtle,#f3f4f6);">
        <span style="flex:1;font-size:11px;color:var(--color-text-secondary);
                     white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;">
          ${_esc(child.label || child.type || 'Child')}
        </span>
        <label style="font-size:9px;color:var(--color-text-tertiary);margin-right:1px;">${mainAxisLabel}</label>
        <select class="al-child-main-sz" data-child-id="${child.id}"
          style="font-size:10px;padding:1px 3px;border:1px solid var(--color-border);
                 border-radius:3px;background:var(--color-surface);
                 color:var(--color-text-primary);cursor:pointer;width:52px;">
          ${mainOptions}
        </select>
        <label style="font-size:9px;color:var(--color-text-tertiary);margin-right:1px;">${crossAxisLabel}</label>
        <select class="al-child-cross-sz" data-child-id="${child.id}"
          style="font-size:10px;padding:1px 3px;border:1px solid var(--color-border);
                 border-radius:3px;background:var(--color-surface);
                 color:var(--color-text-primary);cursor:pointer;width:56px;">
          ${crossOptions}
        </select>
        <button class="al-child-up-btn" data-child-id="${child.id}" title="Move up"
          style="width:18px;height:18px;border:none;background:none;cursor:pointer;
                 color:var(--color-text-tertiary);border-radius:3px;padding:0;
                 display:flex;align-items:center;justify-content:center;">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <polyline points="18 15 12 9 6 15"/>
          </svg>
        </button>
        <button class="al-child-down-btn" data-child-id="${child.id}" title="Move down"
          style="width:18px;height:18px;border:none;background:none;cursor:pointer;
                 color:var(--color-text-tertiary);border-radius:3px;padding:0;
                 display:flex;align-items:center;justify-content:center;">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </button>
        <button type="button" class="al-child-extract-btn" data-child-id="${child.id}" title="Move to page" aria-label="Move ${_esc(child.label||child.type)} to page" style="font-size:10px;border:1px solid var(--color-border);border-radius:3px;background:var(--color-surface);cursor:pointer;">Move out</button>
        ${dir==='grid'&&child.type==='image'?`<label style="flex-basis:100%;font-size:11px;display:flex;align-items:center;gap:6px;"><input class="al-image-proportions" data-child-id="${_esc(child.id)}" type="checkbox" ${child.layoutAspectRatio>0?'checked':''}>Lock image ratio</label>`:''}
        ${dir==='grid'&&al.columnMode!=='auto'?'<label style="flex-basis:100%;display:flex;align-items:center;justify-content:space-between;font-size:10px;">Column span<select class="al-child-span" data-child-id="'+_esc(child.id)+'" aria-label="Column span for '+_esc(child.label||child.type)+'" style="width:52px;font-size:10px;">'+Array.from({length:Math.max(1,Math.min(12,Math.round(+al.columns||3)))},/** Complete Array.from. */ (_,index)=>'<option value="'+(index+1)+'" '+(index+1===(al.columnMode==='auto'?1:Math.max(1,Math.min(Math.round(+al.columns||3),Math.round(+child.gridColumnSpan||1))))?'selected':'')+'>'+(index+1)+'</option>').join('')+'</select></label>':''}
      </div>`;
    }).join('');

    return `
      <div style="margin-top:4px;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
          <span class="prop-label" style="font-size:11px;">Children</span>
        </div>
        <div id="al-children-list">${rows}</div>
      </div>`;
  }

  // ─── Bind panel events ───────────────────────────────────────────
  /** Bind panel events. */
  function _bindPanelEvents(el) {
    const section = document.getElementById('prop-section-autolayout');
    if (!section) return;
    const elId = el.id;

    section.querySelectorAll('.al-child-extract-btn').forEach(/** Apply button.addEventListener to this entry. */ button=>button.addEventListener('click',/** Handle click for button; run reparent and UI.showToast. */ ()=>{const result=reparent([button.dataset.childId],null);UI.showToast(result.ok?'Moved to page':result.error);}));

    // Toggle
    const track = section.querySelector('#al-toggle-track');
    if (track) {
      track.addEventListener('keydown',event=>{if(event.key===' '||event.key==='Enter'){event.preventDefault();track.click();}});
      track.addEventListener('click', /** Handle click for track; run State.getElement and disable. */ () => {
        const fresh = State.getElement(elId);
        if (!fresh) return;
        const isOn = !!(fresh.autoLayout && fresh.autoLayout.enabled);
        if (isOn) disable(elId);
        else      enable(elId);
      });
    }

    const fillCards=section.querySelector('#al-fill-cards');
    if(fillCards)fillCards.onclick=()=>{
      const parent=State.getElement(elId);if(!parent||parent.locked||parent.children.every(child=>child.locked||child.alSizing==='fill'))return;
      State.updateElement(elId,{children:parent.children.map(child=>child.locked?child:{...child,alSizing:'fill'})});
      Canvas.renderAll();renderPanel(State.getElement(elId));
    };
    const modeSelect=section.querySelector('#al-column-mode');
    if(modeSelect)modeSelect.onchange=()=>{patch(elId,{columnMode:modeSelect.value});renderPanel(State.getElement(elId));};
    for(const [inputId,key,min,max] of [['al-min-column-width','minColumnWidth',40,2000],['al-row-gap','rowGap',0,1000],['al-column-gap','columnGap',0,1000]]) {
      const input=section.querySelector('#'+inputId);
      if(!input)continue;
      const apply=()=>{
        if(input.value==='')return;
        const value=Number(input.value);
        if(!Number.isFinite(value))return;
        patch(elId,{[key]:Math.max(min,Math.min(max,value))});
        const summary=section.querySelector('#al-column-summary');
        if(summary){
          const raw=State.getElement(elId);
          const view=typeof CanvasFeatures!=='undefined'?CanvasFeatures.resolveElement(raw):raw;
          summary.textContent=LayerLayout.gridColumns(view)+' columns at this width.';
        }
      };
      input.oninput=apply;
      input.onchange=()=>{apply();input.value=String(Math.max(min,Math.min(max,Number(input.value)||min)));};
    }

    // Direction
    const dirGroup = section.querySelector('#al-direction-group');
    if (dirGroup) {
      dirGroup.addEventListener('click', /** Handle click for dirGroup; run e.target.closest and patch. */ e => {
        const btn = e.target.closest('.al-dir-btn');
        if (!btn) return;
        patch(elId, { direction: btn.dataset.alDir });
        renderPanel(State.getElement(elId));
      });
    }

    // Spacing mode
    const spacingGroup = section.querySelector('#al-spacing-group');
    if (spacingGroup) {
      spacingGroup.addEventListener('click', /** Handle click for spacingGroup; run e.target.closest and patch. */ e => {
        const btn = e.target.closest('.al-spacing-btn');
        if (!btn) return;
        patch(elId, { spacingMode: btn.dataset.spacing });
        renderPanel(State.getElement(elId));
      });
    }

    // Container sizing
    const containerSzGroup = section.querySelector('#al-container-sizing');
    if (containerSzGroup) {
      containerSzGroup.addEventListener('click', /** Handle click for containerSzGroup; run e.target.closest and setContainerSizing. */ e => {
        const btn = e.target.closest('.al-container-sz-btn');
        if (!btn) return;
        setContainerSizing(elId, btn.dataset.sz);
        renderPanel(State.getElement(elId));
      });
    }

    const gridColumns=section.querySelector('#al-grid-columns');
    gridColumns?.addEventListener('input',/** Handle input for gridColumns; run State.getElement and patch. */ event=>{const columns=Math.max(1,Math.min(12,Math.round(+event.target.value||1)));patch(elId,{columns});});
    gridColumns?.addEventListener('change',/** Handle change for gridColumns; run State.getElement. */ event=>{const raw=State.getElement(elId);event.target.value=(typeof CanvasFeatures!=='undefined'?CanvasFeatures.resolveElement(raw):raw)?.autoLayout?.columns||3;});

    // Gap
    const gapInput = section.querySelector('#al-gap');
    if (gapInput) {
      gapInput.addEventListener('input', /** Handle input for gapInput; run patch and parseFloat. */ () => {
        patch(elId, { gap: parseFloat(gapInput.value) || 0, rowGap:null, columnGap:null });
      });
    }

    // Align
    const alnSelect = section.querySelector('#al-align');
    if (alnSelect) {
      alnSelect.addEventListener('change', /** Handle change for alnSelect; run patch. */ () => {
        patch(elId, { align: alnSelect.value });
      });
    }

    // Justify
    const jusSelect = section.querySelector('#al-justify');
    if (jusSelect) {
      jusSelect.addEventListener('change', /** Handle change for jusSelect; run patch. */ () => {
        patch(elId, { justify: jusSelect.value });
      });
    }

    // Padding
    const padIds = ['al-pad-top','al-pad-right','al-pad-bottom','al-pad-left'];
    padIds.forEach(/** Apply section.querySelector and inp.addEventListener to this entry. */ pid => {
      const inp = section.querySelector('#' + pid);
      if (inp) {
        inp.addEventListener('input', /** Handle input for inp; run parseFloat and section.querySelector. */ () => {
          const t = parseFloat(section.querySelector('#al-pad-top')?.value)    || 0;
          const r = parseFloat(section.querySelector('#al-pad-right')?.value)  || 0;
          const b = parseFloat(section.querySelector('#al-pad-bottom')?.value) || 0;
          const l = parseFloat(section.querySelector('#al-pad-left')?.value)   || 0;
          patch(elId, { padding: { top:t, right:r, bottom:b, left:l } });
        });
      }
    });

    // Child main-axis sizing
    section.querySelectorAll('.al-child-main-sz').forEach(/** Apply sel.addEventListener to this entry. */ sel => {
      sel.addEventListener('change', /** Handle change for sel; run setChildSizing and renderPanel. */ () => {
        setChildSizing(elId, sel.dataset.childId, sel.value, 'main');
        renderPanel(State.getElement(elId));
      });
    });

    // Child cross-axis sizing
    section.querySelectorAll('.al-child-cross-sz').forEach(/** Apply sel.addEventListener to this entry. */ sel => {
      sel.addEventListener('change', /** Handle change for sel; run setChildSizing and renderPanel. */ () => {
        setChildSizing(elId, sel.dataset.childId, sel.value, 'counter');
        renderPanel(State.getElement(elId));
      });
    });

    section.querySelectorAll('.al-image-proportions').forEach(input=>input.onchange=()=>setImageProportions(elId,input.dataset.childId,input.checked));

    section.querySelectorAll('.al-child-span').forEach(/** Apply select.addEventListener to this entry. */ select=>select.addEventListener('change',/** Handle change for select; run setChildSpan and renderPanel. */ ()=>{setChildSpan(elId,select.dataset.childId,select.value);renderPanel(State.getElement(elId));}));

    // Child reorder up
    section.querySelectorAll('.al-child-up-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run reorderChild and renderPanel. */ () => {
        reorderChild(elId, btn.dataset.childId, 'up');
        renderPanel(State.getElement(elId));
      });
    });

    // Child reorder down
    section.querySelectorAll('.al-child-down-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run reorderChild and renderPanel. */ () => {
        reorderChild(elId, btn.dataset.childId, 'down');
        renderPanel(State.getElement(elId));
      });
    });
  }

  // ─── Hook into canvas _applyAutoLayout ──────────────────────────
  /**
   * Monkey-patches the canvas _applyAutoLayout function to use our
   * full implementation instead of the stub.
   * Called from init() after canvas.js has loaded.
   */
  function _patchCanvas() {
    if (typeof Canvas === 'undefined') return;
    // Expose applyToContainer and applyToChild on the AutoLayout object
    // so canvas.js can call them from _applyAutoLayout and child loops.
    // Canvas.js is patched separately (see patch in canvas.js integration notes).
  }

  // ─── Hook into panel ─────────────────────────────────────────────
  /** Compute patch panel. */
  function _patchPanel() {
    if (typeof Panel === 'undefined') return;
    // Override _populateAutoLayout and _bindAutoLayout in panel.js
    // by registering an observer on selectedElementId changes.
    State.on('selectedElementId', /** Handle selectedElementId for State; run State.getElement and setTimeout. */ () => {
      const id = State.get('selectedElementId');
      if (!id) return;
      const el = State.getElement(id);
      if (!el) return;
      const type = el.type;
      const showAL = (type === 'frame' || type === 'rect' || type === 'group' || type === 'component');
      if (showAL) {
        // Small delay to let panel.js show the section first
        setTimeout(/** Defer renderPanel and State.getElement until this scheduled callback. */ () => {if(State.get('selectedElementId')===id && document.activeElement?.id!=='al-grid-columns')renderPanel(State.getElement(id));}, 0);
      }
    });

    // Also re-render when elements change (e.g. hug recalculates)
    State.on('elements', /** Handle elements for State; run State.getElement and clearTimeout. */ () => {
      if(['al-grid-columns','al-min-column-width','al-row-gap','al-column-gap'].includes(document.activeElement?.id))return;
      const id = State.get('selectedElementId');
      if (!id) return;
      const el = State.getElement(id);
      if (!el || !el.autoLayout) return;
      clearTimeout(_panelTimer);
      _panelTimer = setTimeout(/** Defer renderPanel and State.getElement until this scheduled callback. */ () => renderPanel(State.getElement(id)), 80);
    });
  }
  let _panelTimer = null;

  // ─── Helpers ────────────────────────────────────────────────────
  /** Compute cap. */
  function _cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function _esc(s) { return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

  // ─── init ────────────────────────────────────────────────────────
  /** Initialize the supplied value. */
  function init() {
    State.on('elementChanged',syncLayout);
    State.on('elements',/** Handle elements for State; run State.peekElements and syncLayout. */ ()=>{for(const el of Object.values(State.peekElements()))if(el.autoLayout?.enabled)syncLayout(el.id);});
    _patchCanvas();
    _patchPanel();
  }

  // ─── Public API ─────────────────────────────────────────────────
  return {
    init,
    layoutChildren, syncLayout, wrapSelection, reparent,
    applyToContainer,
    applyToChild,
    hugContainer,
    enable,
    disable,
    patch,
    setContainerSizing,
    setChildSizing,
    setChildSpan,
    reorderChild,
    renderPanel,
  };

})();

globalThis.AutoLayout = AutoLayout;