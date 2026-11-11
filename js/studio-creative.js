/* Advanced tools stay collapsed until a designer needs them. */
(/** Initialize the studio creative module in its private scope. */ function (g) {
  'use strict';
  /** Mount app and helpers. Returns an object containing render, selectSubject, maskEditor. */
  function mount(app, helpers) {
    const C = StudioComposite, esc = C.esc, $ = /** Find the DOM element matching the supplied selector. Returns the result of document.getElementById. */ id => document.getElementById(id);
    const first = /** Compute first. Returns from app.selection. */ () => app.selection()[0];
    const available = /** Compute available. */ b => b && app.page().blocks.includes(b) && !StudioLayers.layerState(app.page(), b).locked;
    /** Compute section. Returns el. */
    function section(title, html) {
      const el = document.createElement('details'); el.className = 'property-section'; el.dataset.studioExtension = 'creative';
      el.innerHTML = '<summary>' + title + '</summary>' + html; $('props').appendChild(el); return el;
    }
    const field = /** Compute field. */ (label,key,value,min,max) => '<label class="field">' + label + '<input data-creative="' + key + '" type="number" min="' + min + '" max="' + max + '" value="' + value + '"></label>';
    /** Keep mask controls beside the artwork; only the preview is temporary until Apply. */
    function inlineMaskControls(title, content) {
      document.querySelector('.creative-mask-dialog')?.close();
      const el = document.createElement('section');
      el.className = 'creative-mask-dialog creative-mask-controls';
      el.setAttribute('role', 'region'); el.setAttribute('aria-label', title);
      el.innerHTML = '<header><strong>Edit image on canvas</strong><button data-close>Cancel</button></header>' + content;
      document.querySelector('.studio-workspace').appendChild(el);
      el.close = () => { el.dispatchEvent(new Event('close')); el.remove(); };
      el.querySelector('[data-close]').onclick = el.close;
      return el;
    }
    /** Preview non-destructive mask strokes on the selected canvas layer, then commit once. */
    function maskEditor(b) {
      if(!available(b))return;
      const targetDoc = app.document(), targetPage = app.page();
      const original = JSON.stringify(b.layerMask || null), signature=JSON.stringify(b);
      let mask = b.layerMask ? JSON.parse(original) : { width:b.width, height:b.height, strokes:[], feather:0, baseHidden:false };
      let pending = [], pendingRedo = [], active = null, paintFrame = 0, gestureBefore = null, pendingSoftness = 0;
      const undoStates = [], redoStates = [];
      let historyGroup = null, refining = false, brushPosition = null, alternateBrush = false;
      // Completed strokes and subject alpha maps are immutable; share them between bounded snapshots.
      const snapshot = () => Object.assign({}, mask, {strokes:mask.strokes.slice()});
      function remember(before = snapshot(), group = null) {
        if (!group || group !== historyGroup) { undoStates.push(before); if (undoStates.length > 60) undoStates.shift(); }
        redoStates.length = 0; historyGroup = group;
      }
      function syncMaskControls() {
        el.querySelector('[data-mask-feather]').value = mask.feather || 0;
        el.querySelector('[data-mask-density]').value = Math.round((mask.density == null ? 1 : mask.density)*100);
        el.querySelector('[data-mask-fade]').value = mask.fade || '';
        if (mask.subject) {
          el.querySelector('[data-edge-radius]').value = mask.subject.radius || 4;
          el.querySelector('[data-edge-shift]').value = mask.subject.shift || 0;
          el.querySelector('[data-edge-contrast]').value = mask.subject.contrast || 0;
        }
      }
      function changeMask(update, group = null) {
        if (active || refining) return;
        const before=snapshot(); update();
        const changed=Object.keys(Object.assign({},before,mask)).some(key => {
          if(key==='revision')return false;
          if(key==='strokes')return before.strokes.length!==mask.strokes.length || before.strokes.some((stroke,i)=>stroke!==mask.strokes[i]);
          return before[key]!==mask[key];
        });
        if(changed)remember(before,group);
        syncMaskControls(); paint();
      }
      if(mask.subject) mask.revision=(mask.revision||0)+1;
      const valid = /** Compute valid. */ () => app.document() === targetDoc && app.page() === targetPage && available(b) && JSON.stringify(b) === signature;
      const el = inlineMaskControls('Edit layer mask', '<p class="panel-note">Hide parts of this layer to reveal artwork underneath. Reveal restores them. Your original photo is preserved. Trace an area with the lasso, or place polygon points and press Enter. Use Keep selected area for a cutout, then Hide or Reveal to refine it. Brush shortcuts: [ and ] resize, X swaps Hide / Reveal, Alt temporarily reverses the brush. For rectangles and ellipses, hold Shift for equal sides or Alt to draw from the center.</p><div class="creative-mask-toolbar"><label class="field">Tool<select data-mask-tool><option value="brush">Brush</option><option value="polygon">Polygon</option><option value="lasso">Freehand lasso</option><option value="rectangle">Rectangle</option><option value="ellipse">Ellipse</option></select></label><label class="field">Action<select data-mask-action><option value="hide">Hide</option><option value="reveal">Reveal</option><option value="keep">Keep selected area</option></select></label><label class="field">Brush size<input data-mask-size type="range" min="2" max="300" value="50"></label><label class="field">Brush hardness<input data-mask-hardness type="range" min="0" max="100" value="100"></label><label class="field">Brush opacity<input data-mask-opacity type="range" min="1" max="100" value="100"></label><label class="field">Zoom<input data-mask-zoom type="range" min="1" max="4" step=".25" value="1"></label><label class="field">Overall feather<input data-mask-feather type="number" min="0" max="100" value="' + mask.feather + '"></label></div><div class="creative-mask-stage" tabindex="0" aria-label="Mask canvas"><div class="creative-mask-art"></div><svg class="creative-mask-overlay" aria-label="Draw a mask" viewBox="0 0 1000 1000" preserveAspectRatio="none"></svg></div><div class="creative-mask-toolbar"><button data-mask-finish>Finish polygon</button><button data-mask-undo>Undo edit</button><button data-mask-redo>Redo edit</button><button data-mask-invert>Invert mask</button><button data-mask-visible>Reveal all</button><button data-mask-hidden>Hide all</button><label><input type="checkbox" data-mask-original> Show original</label></div><div class="creative-mask-toolbar"><label class="field">Mask density<input data-mask-density type="range" min="0" max="100" value="' + Math.round((mask.density==null?1:mask.density)*100) + '"></label><label class="field">Gradient fade<select data-mask-fade><option value="">None</option><option value="right">Fade to right</option><option value="left">Fade to left</option><option value="down">Fade to bottom</option><option value="up">Fade to top</option></select></label><label class="field">Preview<select data-mask-view><option value="photo">Photo on transparency</option><option value="mask">Black and white mask</option></select></label></div><p data-mask-status role="status"></p><div class="feature-dialog-actions"><button data-mask-apply class="primary">Apply mask</button></div>');
      el.classList.add('creative-mask-dialog');
      el.querySelector('.creative-mask-stage').insertAdjacentHTML('beforebegin','<details class="creative-selection-edges"><summary>Selection edges</summary><label class="field">Next selection feather<input data-mask-next-feather type="number" min="0" max="100" value="0"></label><label class="field">Last selection feather<input data-mask-last-feather type="number" min="0" max="100" value="0" disabled></label><p class="panel-note">Set softness before drawing, or refine the latest closed selection. Other selections and brushes stay unchanged. Overall feather affects the entire mask.</p></details>');
      const nextFeather=()=>C.num(el.querySelector('[data-mask-next-feather]').value,0,100);
      function lastSelectionIndex() {
        for(let i=mask.strokes.length-1;i>=0;i--)if(mask.strokes[i].polygon)return i;
        return -1;
      }

      if(mask.subject){
        el.querySelector('.creative-mask-stage').insertAdjacentHTML('beforebegin','<details class="creative-edge-controls"><summary>Refine subject edges</summary><div class="creative-mask-toolbar"><label class="field">Edge radius<input data-edge-radius type="number" min="1" max="16" value="'+(mask.subject.radius||4)+'"></label><label class="field">Shrink / expand<input data-edge-shift type="range" min="-30" max="30" value="'+(mask.subject.shift||0)+'"></label><label class="field">Edge contrast<input data-edge-contrast type="number" min="0" max="100" value="'+(mask.subject.contrast||0)+'"></label><button data-edge-refine>Refine edges</button></div><p class="panel-note">Aligns soft alpha edges to photo detail. Use Hide / Reveal brushes to correct hair and fabric against the checkerboard.</p></details>');
        el.querySelector('[data-edge-refine]').onclick = async () => {
          if (refining || active || !mask.subject) return;
          refining=true; paint(); let failure='';
          try {
            const refined=await StudioSubject.refine(b.src,mask.subject,
              C.num(el.querySelector('[data-edge-radius]').value,1,16,4),
              C.num(el.querySelector('[data-edge-shift]').value,-30,30),
              C.num(el.querySelector('[data-edge-contrast]').value,0,100));
            if(!el.isConnected || !valid())return;
            remember(); mask.subject=refined; syncMaskControls();
          } catch(error) { failure=error.message; }
          finally {
            refining=false;
            if(el.isConnected) { paint(); if(failure)el.querySelector('[data-mask-status]').textContent=failure; }
          }
        };
      }
      el.querySelector('[data-mask-fade]').value=mask.fade||'';
      el.querySelector('.creative-mask-stage').insertAdjacentHTML('beforebegin','<label class="field">Edge review background<select data-mask-backdrop><option value="">Transparency checkerboard</option><option value="#ffffff">White</option><option value="#111111">Black</option><option value="#d2b8a1">Warm neutral</option></select></label>');el.querySelector('[data-mask-backdrop]').onchange=/** Compute el.query selector.onchange. Returns the result of paint. */ ()=>paint();
      const stage = el.querySelector('.creative-mask-stage'), art = el.querySelector('.creative-mask-art'), overlay = el.querySelector('svg');
      stage.style.aspectRatio = b.width + '/' + b.height;
      let layer = [...document.querySelectorAll('#page-stage .block')].find(node => node.dataset.id === b.id);
      if (!layer) { el.close(); return; }
      // The overlay inherits the actual layer transform, so zoom, rotation and crop stay aligned.
      layer.classList.add('creative-mask-editing'); layer.appendChild(stage);
      stage.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;background:none;aspect-ratio:auto';
      el.querySelector('[data-mask-zoom]').closest('label').remove();
      el.querySelector('[data-mask-backdrop]').closest('label').hidden = true;
      const stopCanvasGesture = event => event.stopPropagation();
      ['pointerdown','mousedown','click','dblclick'].forEach(type => stage.addEventListener(type, stopCanvasGesture));
      const escape = event => { if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); el.close(); } };
      document.addEventListener('keydown', escape, true);
      const observer = new MutationObserver(() => {
        if (!valid()) { el.close(); return; }
        if (!layer.isConnected) {
          const replacement = [...document.querySelectorAll('#page-stage .block')].find(node => node.dataset.id === b.id);
          if (!replacement) { el.close(); return; }
          layer.classList.remove('creative-mask-editing'); layer = replacement;
          layer.classList.add('creative-mask-editing'); layer.appendChild(stage);
        }
      });
      observer.observe(document.getElementById('page-stage'), { childList:true, subtree:true });
      el.addEventListener('close', () => {
        observer.disconnect(); document.removeEventListener('keydown', escape, true);
        stage.remove(); layer.classList.remove('creative-mask-editing');
      }, {once:true});
      const imageFields = Object.assign({}, b, { layerMask:null, textMask:null, maskDisabled:true });
      art.innerHTML = StudioImages.renderImageHtml(imageFields);
      /** Paint the supplied value. */
      function paint() {
        const tool = el.querySelector('[data-mask-tool]').value;
        el.querySelector('[data-mask-tool] option[value=brush]').disabled=el.querySelector('[data-mask-action]').value==='keep';
        ['size','hardness','opacity'].forEach(key => { el.querySelector('[data-mask-'+key+']').closest('label').hidden = tool !== 'brush'; });
        el.querySelector('[data-mask-finish]').hidden = tool !== 'polygon';
        const lastSelection=lastSelectionIndex(), edgeInput=el.querySelector('[data-mask-last-feather]');
        edgeInput.disabled=!!active || refining || lastSelection<0;
        edgeInput.value=lastSelection<0?0:(mask.strokes[lastSelection].softness||0);
        el.querySelector('[data-mask-next-feather]').disabled=!!active || refining;

        mask.revision=(mask.revision||0)+1;
        const url = C.maskUrl(Object.assign({},b,{ layerMask:mask, maskDisabled:false, textMask:null }));
        const maskView=el.querySelector('[data-mask-view]').value==='mask',originalView=el.querySelector('[data-mask-original]').checked;
        art.classList.toggle('creative-mask-matte',maskView&&!originalView);
        const reviewColor=el.querySelector('[data-mask-backdrop]').value;stage.style.backgroundColor=maskView&&!originalView?'#000000':reviewColor;stage.style.backgroundImage=(maskView&&!originalView)||reviewColor?'none':'';
        art.style.maskImage = originalView ? 'none' : 'url("' + url + '")';
        art.style.webkitMaskImage = art.style.maskImage;
        overlay.innerHTML = pending.length ? '<polyline points="' + pending.map(/** Complete pending.map. */ p => p[0] * 1000 + ',' + p[1] * 1000).join(' ') + '" fill="none" stroke="#7253c9" stroke-width="3" vector-effect="non-scaling-stroke"/>' : '';
        if(active?.lasso)overlay.innerHTML='<polygon points="'+active.points.map(p=>p[0]*1000+','+p[1]*1000).join(' ')+'" fill="#7253c922" stroke="#7253c9" stroke-width="2" vector-effect="non-scaling-stroke"/>';
        if(active?.selection)overlay.innerHTML='<polygon points="'+selectionPoints(active).map(/** Complete selectionPoints.map. */ p=>p[0]*1000+','+p[1]*1000).join(' ')+'" fill="#7253c922" stroke="#7253c9" stroke-width="2" vector-effect="non-scaling-stroke"/>';
        updateBrushCursor();
        el.querySelector('[data-mask-invert]').setAttribute('aria-pressed',String(!!mask.inverted));
        const edgeButton=el.querySelector('[data-edge-refine]');if(edgeButton)edgeButton.disabled=refining || !mask.subject;
        el.querySelector('[data-mask-apply]').disabled=refining;
        el.querySelector('[data-mask-undo]').disabled = refining || !!active || (!pending.length && !undoStates.length);
        el.querySelector('[data-mask-redo]').disabled = refining || !!active || (!pendingRedo.length && !redoStates.length);
        const measure=active?.selection?selectionBounds(active):null;
        const dimensions=measure?Math.round(Math.abs(measure.right-measure.x)*b.width)+' × '+Math.round(Math.abs(measure.bottom-measure.y)*b.height)+' px · ':'';
        el.querySelector('[data-mask-status]').textContent = mask.strokes.length + ' mask edits · '+dimensions+(mask.inverted?'inverted · ':'')+(pending.length ? pending.length+' polygon points · Enter to finish · Backspace to remove a point · ' : '')+'original photo preserved';
      }
      /** Preview the nominal brush footprint in mask coordinates, including zoom and rotation. */
      function updateBrushCursor() {
        let cursor=overlay.querySelector('[data-mask-brush-cursor]');
        const visible=brushPosition && !refining && el.querySelector('[data-mask-tool]').value==='brush';
        overlay.style.cursor=visible?'none':'crosshair';
        if(!visible){if(cursor)cursor.remove();return;}
        if(!cursor) {
          cursor=document.createElementNS('http://www.w3.org/2000/svg','g');
          cursor.setAttribute('data-mask-brush-cursor','');cursor.setAttribute('pointer-events','none');cursor.setAttribute('aria-hidden','true');
          cursor.innerHTML='<ellipse fill="none" stroke="white" stroke-width="3" vector-effect="non-scaling-stroke"/><ellipse fill="none" stroke="#171717" stroke-width="1" vector-effect="non-scaling-stroke"/>';
          overlay.appendChild(cursor);
        }
        const size=active && !active.lasso && !active.selection?active.size:Number(el.querySelector('[data-mask-size]').value);
        const ink=active && !active.lasso && !active.selection?active.reveal:reveal()!==alternateBrush;
        cursor.dataset.action=ink!==!!mask.inverted?'reveal':'hide';
        cursor.querySelectorAll('ellipse').forEach(ring=>{
          ring.setAttribute('cx',brushPosition[0]*1000);ring.setAttribute('cy',brushPosition[1]*1000);
          ring.setAttribute('rx',size/C.num(mask.width,1,8192,1000)*500);ring.setAttribute('ry',size/C.num(mask.height,1,8192,1000)*500);
        });
      }
      overlay.onpointerenter = event => {brushPosition=point(event);alternateBrush=event.altKey;updateBrushCursor();};
      overlay.onpointerleave = () => {if(!active){brushPosition=null;updateBrushCursor();}};
      /** Compute point. Returns an array. */
      function point(e) { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(overlay.getScreenCTM().inverse()); return [C.num(p.x/1000,0,1), C.num(p.y/1000,0,1)]; }
      /** Constrain in document pixels, not normalized coordinates, so circles also stay round in exports. */
      function selectionBounds(s) {
        const [x,y]=s.start, width=Math.max(1,b.width), height=Math.max(1,b.height);
        let dx=s.end[0]-x, dy=s.end[1]-y;
        if(s.constrain) {
          const side=Math.max(Math.abs(dx)*width,Math.abs(dy)*height);
          dx=(dx<0?-1:1)*side/width; dy=(dy<0?-1:1)*side/height;
        }
        const roomX=s.fromCenter?Math.min(x,1-x):(dx<0?x:1-x);
        const roomY=s.fromCenter?Math.min(y,1-y):(dy<0?y:1-y);
        const scale=Math.max(0,Math.min(1,dx?roomX/Math.abs(dx):1,dy?roomY/Math.abs(dy):1));
        dx*=scale;dy*=scale;
        return s.fromCenter?{x:x-Math.abs(dx),y:y-Math.abs(dy),right:x+Math.abs(dx),bottom:y+Math.abs(dy)}:{x,y,right:x+dx,bottom:y+dy};
      }
      function selectionPoints(s) {
        const {x,y,right:xx,bottom:yy}=selectionBounds(s);
        if(s.selection==='ellipse')return Array.from({length:64},(_,i)=>{
          const angle=i/64*Math.PI*2;
          return [(x+xx)/2+Math.cos(angle)*Math.abs(xx-x)/2,(y+yy)/2+Math.sin(angle)*Math.abs(yy-y)/2];
        });
        return [[x,y],[xx,y],[xx,yy],[x,yy]];
      }
      overlay.setAttribute('tabindex', '0');
      overlay.setAttribute('aria-label', 'Draw on the image. Enter finishes a polygon; Backspace removes its last point.');
      const reveal = /** Find the DOM element matching the supplied selector. */ () => (el.querySelector('[data-mask-action]').value === 'reveal') !== !!mask.inverted;
      overlay.onpointerdown = /** Compute overlay.onpointerdown. */ e => {
        e.preventDefault();
        if(e.button!==0||active||refining)return;
        overlay.focus({preventScroll:true});
        brushPosition=point(e); alternateBrush=e.altKey;
        if (el.querySelector('[data-mask-tool]').value === 'polygon') { if(!pending.length)pendingSoftness=nextFeather(); if (pending.length < 4000) pending.push(point(e)); pendingRedo=[]; paint(); return; }
        if (mask.strokes.length >= 1000 && el.querySelector('[data-mask-action]').value!=='keep') return;
        const tool=el.querySelector('[data-mask-tool]').value;
        if(tool==='brush' && el.querySelector('[data-mask-action]').value==='keep')return;
        if(tool==='lasso'){active={lasso:true,points:[point(e)],softness:nextFeather(),reveal:reveal(),action:el.querySelector('[data-mask-action]').value};overlay.setPointerCapture(e.pointerId);paint();return;}
        if(tool==='rectangle'||tool==='ellipse'){active={selection:tool,start:point(e),end:point(e),constrain:e.shiftKey,fromCenter:e.altKey,softness:nextFeather(),reveal:reveal(),action:el.querySelector('[data-mask-action]').value};overlay.setPointerCapture(e.pointerId);paint();return;}
        gestureBefore = snapshot();
        active = { points:[point(e)], size:Number(el.querySelector('[data-mask-size]').value), opacity:Number(el.querySelector('[data-mask-opacity]').value)/100, softness:(1-Number(el.querySelector('[data-mask-hardness]').value)/100)*Number(el.querySelector('[data-mask-size]').value)*.25, reveal:reveal()!==!!e.altKey };
        mask.strokes.push(active); overlay.setPointerCapture(e.pointerId); paint();
      };
      overlay.onpointermove = e => {
        brushPosition=point(e);alternateBrush=e.altKey;updateBrushCursor();
        if(!active)return;
        if(active.selection) {active.end=point(e);active.constrain=e.shiftKey;active.fromCenter=e.altKey;}
        else {if(active.points.length>=4000)return;active.points.push(point(e));}
        if(!paintFrame)paintFrame=requestAnimationFrame(()=>{paintFrame=0;paint();});
      };
      /** Close a freehand outline only when it encloses an area; clicks never erase pixels. */
      function finishLasso(points, revealArea, action=el.querySelector('[data-mask-action]').value, softness=nextFeather()) {
        if (points.length < 3) return;
        const origin = points[0];
        const area = points.reduce((largest, p, i) => {
          const next = points[(i + 1) % points.length];
          return Math.max(largest, Math.abs((p[0]-origin[0])*(next[1]-origin[1])-(next[0]-origin[0])*(p[1]-origin[1])));
        }, 0);
        if (area < .000008) return;
        remember();
        if(action==='keep') {
          // Replace visibility, not image pixels. One history step restores every previous mask setting.
          mask=Object.assign({},mask,{baseHidden:true,inverted:false,subject:null,density:1,fade:'',strokes:[{polygon:true,points,reveal:true,softness}]});
          syncMaskControls();
        } else mask.strokes.push({polygon:true, points, reveal:revealArea,softness});
      }
      overlay.onpointerup = e => {
        if(active?.selection){active.end=point(e);active.constrain=e.shiftKey;active.fromCenter=e.altKey;}
        if (active?.lasso) {
          if (active.points.length < 4000) active.points.push(point(e));
          finishLasso(active.points, active.reveal, active.action, active.softness);
        } else if(active?.selection) {
          const bounds=selectionBounds(active);
          if(Math.abs(bounds.right-bounds.x)>.002 && Math.abs(bounds.bottom-bounds.y)>.002)finishLasso(selectionPoints(active), active.reveal, active.action, active.softness);
        }
        if(active && !active.selection && !active.lasso) remember(gestureBefore);
        gestureBefore=null;
        active=null; cancelAnimationFrame(paintFrame); paintFrame=0; paint();
      };
      function cancelGesture() {
        if(active && !active.selection && !active.lasso) mask.strokes.pop();
        active=null; gestureBefore=null; cancelAnimationFrame(paintFrame); paintFrame=0;
      }
      overlay.onpointercancel = () => { cancelGesture(); paint(); };
      overlay.onlostpointercapture = () => { if (active) { cancelGesture(); paint(); } };
      el.addEventListener('close', () => cancelAnimationFrame(paintFrame), {once:true});
      el.querySelector('[data-mask-action]').onchange = () => {
        cancelGesture(); pending=[]; pendingRedo=[];
        if(el.querySelector('[data-mask-action]').value==='keep' && el.querySelector('[data-mask-tool]').value==='brush') el.querySelector('[data-mask-tool]').value='lasso';
        paint();
      };
      el.querySelector('[data-mask-tool]').onchange = () => { cancelGesture(); pending=[]; pendingRedo=[]; paint(); };
      el.querySelector('[data-mask-finish]').onclick = () => {
        if (pending.length < 3) { el.querySelector('[data-mask-status]').textContent='Place at least three polygon points.'; return; }
        if(mask.strokes.length>=1000 && el.querySelector('[data-mask-action]').value!=='keep')return;
        finishLasso(pending, reveal(), el.querySelector('[data-mask-action]').value, pendingSoftness); pending=[]; pendingRedo=[]; paint();
      };
      // Keep edit shortcuts local. Native text/number editing retains its own undo behavior.
      const editKeys = event => {
        if (event.target.closest('input,select,textarea') || !(el.contains(event.target) || stage.contains(event.target))) return;
        if(active?.selection && (event.key==='Shift' || event.key==='Alt')) {
          active.constrain=event.shiftKey;active.fromCenter=event.altKey;paint();
          event.preventDefault();event.stopImmediatePropagation();return;
        }
        if(event.key==='Alt' && ['rectangle','ellipse'].includes(el.querySelector('[data-mask-tool]').value)) {
          event.preventDefault();event.stopImmediatePropagation();return;
        }
        if(el.querySelector('[data-mask-tool]').value==='brush' && !event.ctrlKey && !event.metaKey) {
          if(event.key==='Alt'){alternateBrush=true;updateBrushCursor();event.preventDefault();return;}
          if(!active && (event.key==='[' || event.key===']')) {
            const size=el.querySelector('[data-mask-size]');size.value=C.num(Number(size.value)+(event.key===']'?5:-5),2,300);
            updateBrushCursor();event.preventDefault();event.stopImmediatePropagation();return;
          }
          if(!active && event.key.toLowerCase()==='x') {
            const action=el.querySelector('[data-mask-action]');action.value=action.value==='hide'?'reveal':'hide';
            action.onchange();event.preventDefault();event.stopImmediatePropagation();return;
          }
        }
        const command = event.ctrlKey || event.metaKey;
        let action;
        if (command && event.key.toLowerCase()==='z') action=event.shiftKey?'redo':'undo';
        else if (command && event.key.toLowerCase()==='y') action='redo';
        else if (event.key==='Enter' && pending.length) action='finish';
        else if (event.key==='Backspace') action='undo';
        else if (['Delete','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) {
          event.preventDefault(); event.stopImmediatePropagation(); return;
        }
        if (!action) return;
        event.preventDefault(); event.stopImmediatePropagation();
        if (!active) el.querySelector('[data-mask-'+action+']').click();
      };
      const releaseAlternate = event => {
        if(event.key==='Alt'){alternateBrush=false;updateBrushCursor();}
        if(active?.selection && (event.key==='Shift' || event.key==='Alt')){active.constrain=event.shiftKey;active.fromCenter=event.altKey;paint();}
      };
      const loseBrushFocus = () => {alternateBrush=false;brushPosition=null;updateBrushCursor();};
      document.addEventListener('keyup',releaseAlternate,true);g.addEventListener('blur',loseBrushFocus);
      el.addEventListener('close',()=>{document.removeEventListener('keyup',releaseAlternate,true);g.removeEventListener('blur',loseBrushFocus);},{once:true});
      document.addEventListener('keydown', editKeys, true);
      el.addEventListener('close', () => document.removeEventListener('keydown', editKeys, true), {once:true});
      el.querySelector('[data-mask-undo]').onclick = () => {
        if (active || refining) return;
        if (pending.length) pendingRedo.push(pending.pop());
        else if (undoStates.length) { redoStates.push(snapshot()); mask=undoStates.pop(); historyGroup=null; syncMaskControls(); }
        paint();
      };
      el.querySelector('[data-mask-redo]').onclick = () => {
        if (active || refining) return;
        if (pendingRedo.length) pending.push(pendingRedo.pop());
        else if (redoStates.length) { undoStates.push(snapshot()); mask=redoStates.pop(); historyGroup=null; syncMaskControls(); }
        paint();
      };
      el.querySelector('[data-mask-last-feather]').oninput = event => {
        const index=lastSelectionIndex(), value=C.num(event.target.value,0,100);
        if(index<0 || (mask.strokes[index].softness||0)===value)return;
        changeMask(()=>{
          // History shares completed strokes: replace this stroke so older snapshots stay intact.
          mask.strokes[index]=Object.assign({},mask.strokes[index],{softness:value});
        },'selection-feather');
      };
      el.querySelector('[data-mask-size]').oninput=updateBrushCursor;
      el.querySelector('[data-mask-feather]').oninput = e => changeMask(() => {mask.feather=C.num(e.target.value,0,100);}, 'feather');
      ['visible','hidden'].forEach(key => el.querySelector('[data-mask-'+key+']').onclick = () => changeMask(() => {
        mask.baseHidden=key==='hidden'; mask.inverted=false; mask.fade=''; mask.subject=null; mask.strokes=[]; pending=[]; pendingRedo=[];
      }));
      el.querySelector('[data-mask-original]').onchange=paint;
      el.querySelector('[data-mask-view]').onchange=paint;
      el.querySelector('[data-mask-invert]').onclick = () => changeMask(() => {mask.inverted=!mask.inverted;});
      el.querySelector('[data-mask-density]').oninput = e => changeMask(() => {mask.density=C.num(e.target.value,0,100,100)/100;}, 'density');
      el.querySelector('[data-mask-fade]').onchange = e => changeMask(() => {mask.fade=e.target.value;});
      ['feather','density','last-feather'].forEach(key => {
        const input=el.querySelector('[data-mask-'+key+']');
        input.addEventListener('change', () => {historyGroup=null;});
        input.addEventListener('blur', () => {historyGroup=null;});
      });
      el.querySelector('[data-mask-apply]').onclick = /** Compute el.query selector.onclick. */ () => {
        if (active) { el.querySelector('[data-mask-status]').textContent = 'Finish drawing before applying.'; return; }
        if (pending.length) { el.querySelector('[data-mask-status]').textContent = 'Finish the polygon before applying.'; return; }
        if (!valid()) { el.querySelector('[data-mask-status]').textContent = 'The layer changed. Reopen the mask editor.'; return; }
        Object.assign(b,{ layerMask:mask, textMask:null, maskDisabled:false }); el.close(); app.commit();
      };
      paint();
    }
    /** Select subject. */
    async function selectSubject(b) {
      if(!available(b))return;
      const targetDoc=app.document(),targetPage=app.page(),source=b.src,controller=new AbortController();
      const el=helpers.dialog('Select subject','<p class="panel-note">Selecting the main person or product on this device. The first use loads the selection model. Your photo stays private.</p><p data-subject-progress role="status">Loading subject selection…</p><button data-subject-cancel>Cancel</button>');
      el.addEventListener('close',/** Handle close for el; run controller.abort. */ ()=>controller.abort(),{once:true});el.querySelector('[data-subject-cancel]').onclick=/** Compute el.query selector.onclick. Returns the result of el.close. */ ()=>el.close();
      try{
        const subject=await StudioSubject.select(source,/** Complete StudioSubject.select; run el.querySelector. */ msg=>{if(el.isConnected)el.querySelector('[data-subject-progress]').textContent=msg;},controller.signal);
        if(controller.signal.aborted)return;
        if(app.document()!==targetDoc||app.page()!==targetPage||!available(b)||b.src!==source)throw new Error('The photo changed. Select the subject again.');
        Object.assign(b,{layerMask:{width:b.width,height:b.height,subject,strokes:[],feather:0,revision:1},textMask:null,maskDisabled:false});app.commit();el.close();app.status('Subject selected. Open Layer mask to refine edges or brush details.');
      }catch(error){if(!controller.signal.aborted&&el.isConnected){el.querySelector('[data-subject-progress]').textContent=error.message;el.querySelector('[data-subject-cancel]').textContent='Close';}}
    }
    /** Compute text mask. */
    async function textMask(b) {
      const doc = app.document(), page = app.page(), fontList = ['Arial, sans-serif','Georgia, serif','Impact, sans-serif'].concat((doc.customFonts || []).map(/** Select f.stack. */ f=>f.stack));
      const existing = b.textMask || {};
      const el = helpers.dialog('Image inside text', '<p class="panel-note">Your photo stays editable. Change its crop to reposition it inside the letters. This replaces a brush mask on the layer.</p><label class="field">Text<textarea data-text-mask rows="3" maxlength="300">' + esc(existing.text || 'CREATE') + '</textarea></label><label class="field">Font<select data-mask-font>' + fontList.map(/** Complete fontList.map; run esc. */ (f,i)=>'<option value="' + i + '">' + esc(i < 3 ? f.split(',')[0] : doc.customFonts[i-3].label) + '</option>').join('') + '</select></label><label class="field">Weight<select data-mask-weight><option value="900">Heavy</option><option value="700">Bold</option><option value="400">Regular</option></select></label><div class="feature-dialog-actions"><button data-text-mask-apply class="primary">Apply text mask</button></div><p role="status"></p>');
      el.querySelector('[data-mask-font]').value = Math.max(0,fontList.indexOf(existing.font || fontList[0]));
      el.querySelector('[data-mask-weight]').value = existing.weight || '900';
      el.querySelector('[data-text-mask-apply]').onclick = /** Compute el.query selector.onclick. */ async e => {
        e.target.disabled = true;
        try {
          const text = el.querySelector('[data-text-mask]').value.trim(), font = fontList[Number(el.querySelector('[data-mask-font]').value)], weight = el.querySelector('[data-mask-weight]').value;
          if (!text) throw new Error('Enter text for the mask.');
          await document.fonts.load(weight + ' 100px ' + font);
          const scale = Math.min(2,2048/Math.max(b.width,b.height)), canvas = document.createElement('canvas'); canvas.width = Math.max(1,Math.round(b.width*scale)); canvas.height = Math.max(1,Math.round(b.height*scale));
          const ctx = canvas.getContext('2d'), lines = text.split('\n'); ctx.font = weight + ' 100px ' + font;
          const max = Math.max(...lines.map(/** Select ctx.measure text.width. */ line=>ctx.measureText(line).width),1), size = Math.min(canvas.width*.94/max*100,canvas.height*.88/(lines.length*1.05));
          ctx.font = weight + ' ' + size + 'px ' + font; ctx.fillStyle='white'; ctx.textAlign='center'; ctx.textBaseline='middle';
          lines.forEach(/** Apply ctx.fillText to this entry. */ (line,i)=>ctx.fillText(line,canvas.width/2,canvas.height/2+(i-(lines.length-1)/2)*size*1.05));
          if (!el.isConnected) return;
          if (app.document() !== doc || app.page() !== page || !available(b)) throw new Error('The design changed. Reopen this tool.');
          Object.assign(b,{ textMask:{ text,font,weight,width:canvas.width,height:canvas.height,dataUrl:canvas.toDataURL('image/png') }, layerMask:null, maskDisabled:false }); app.commit(); el.close();
        } catch(error) { el.querySelector('[role=status]').textContent=error.message; e.target.disabled=false; }
      };
    }
    /** Compute quick actions. */
    function quickActions(b) {
      const same=app.page().blocks.filter(/** Complete app.page.blocks.filter; run StudioLayers.layerState and app.page. */ item=>(item.parentId||null)===(b.parentId||null)&&!StudioLayers.layerState(app.page(),item).locked);
      const texts=same.filter(/** Check membership in studio features.text types. */ item=>StudioFeatures.textTypes.has(item.type)),frames=same.filter(/** Check item.type against shape and check membership in. */ item=>item.type==='shape'&&['rect','ellipse'].includes(item.shapeKind));
      const el=section('Quick design actions','<label class="field">Text layer<select data-quick-text>'+texts.map(/** Complete texts.map; run esc and String. */ item=>'<option value="'+esc(item.id)+'">'+esc(item.layerName||String(item.text).slice(0,35))+'</option>').join('')+'</select></label><button data-quick-behind>Place behind text</button><button data-quick-weave>Weave through text</button><label class="field">Frame layer<select data-quick-frame>'+frames.map(/** Complete frames.map; run esc. */ item=>'<option value="'+esc(item.id)+'">'+esc(item.layerName||item.shapeKind)+'</option>').join('')+'</select></label><button data-quick-breakout>Break out of frame</button><button data-quick-shadow>Add product shadow</button><p class="panel-note">Weave creates aligned copies below and above the text. Reveal only the foreground parts you want to cross the letters. Breakout keeps the framed photo and subject editable.</p>');
      /** Compute run. */
      function run(fn){try{if(!available(b))return;fn();app.commit();}catch(error){app.status(error.message);}}
      el.querySelector('[data-quick-behind]').disabled=el.querySelector('[data-quick-weave]').disabled=!texts.length;
      el.querySelector('[data-quick-breakout]').disabled=!frames.length;
      el.querySelector('[data-quick-behind]').onclick=/** Compute el.query selector.onclick. Returns the result of run. */ ()=>run(/** Complete run; compute behind text. */ ()=>StudioCampaign.behindText(app.page(),b,el.querySelector('[data-quick-text]').value));
      el.querySelector('[data-quick-breakout]').onclick=/** Compute el.query selector.onclick. Returns the result of run. */ ()=>run(/** Complete run; compute breakout. */ ()=>StudioCampaign.breakout(app.page(),b,el.querySelector('[data-quick-frame]').value,StudioData.cloneBlock));
      el.querySelector('[data-quick-weave]').onclick=/** Compute el.query selector.onclick. */ ()=>{try{if(!available(b))return;const front=StudioCampaign.weave(app.page(),b,el.querySelector('[data-quick-text]').value,StudioData.cloneBlock);app.select([front.id]);app.commit();maskEditor(front);const dialog=document.querySelector('.creative-mask-dialog');if(dialog)dialog.querySelector('[data-mask-action]').value='reveal';app.status('Reveal foreground parts that cross the letters. Both photo copies remain editable.');}catch(error){app.status(error.message);}};
      el.querySelector('[data-quick-shadow]').onclick=/** Compute el.query selector.onclick. Returns the result of run. */ ()=>run(/** Complete run; compute product shadow. */ ()=>StudioCampaign.productShadow(b));
      if(!available(b))el.querySelectorAll('button,select').forEach(/** Update node.disabled from el.querySelectorAll. */ node=>node.disabled=true);
    }
    /** Compute photo matching. */
    function photoMatching(b) {
      const a=b.photoAdjustments||{},others=app.page().blocks.filter(/** Check item.type against image and select item.src and exclude matching item.id and b.id and exclude studio layers.layer state.hidden. */ item=>item.type==='image'&&item.src&&item.id!==b.id&&!StudioLayers.layerState(app.page(),item).hidden);
      const el=section('Color & lighting','<label class="field">Starting look<select data-photo-preset><option value="">Choose a look</option>'+Object.keys(StudioPhotoMatch.presets).map(/** Complete Object.keys.map. */ key=>'<option value="'+key+'">'+key+'</option>').join('')+'</select></label><div class="field-row">'+field('Exposure (EV)','exposure',a.exposure||0,-2,2)+field('Temperature','temperature',a.temperature||0,-100,100)+'</div><div class="field-row">'+field('Tint','tint',a.tint||0,-60,60)+field('Contrast','contrast',a.contrast||0,-80,100)+'</div>'+field('Saturation','saturation',a.saturation||0,-100,100)+'<label class="field">Reference photo<select data-photo-reference>'+others.map(/** Complete others.map; run esc. */ item=>'<option value="'+esc(item.id)+'">'+esc(item.layerName||'Photo')+'</option>').join('')+'</select></label><button data-photo-match>Match reference</button><button data-photo-reset>Reset color & lighting</button><p class="panel-note">Match proposes color and tonal settings from visible pixels. Adjust the result to suit your composition. Source pixels stay unchanged.</p>');
      el.querySelector('[data-creative="exposure"]').step='.05';
      el.querySelectorAll('[data-creative]').forEach(/** Update input.onchange from el.querySelectorAll. */ input=>input.onchange=/** Compute input.onchange. Returns the result of app.patch. */ ()=>app.patch({photoAdjustments:Object.assign({},b.photoAdjustments,{[input.dataset.creative]:C.num(input.value,Number(input.min),Number(input.max))})}));
      el.querySelector('[data-photo-preset]').onchange=/** Compute el.query selector.onchange. */ event=>{if(event.target.value)app.patch({photoAdjustments:Object.assign({},StudioPhotoMatch.presets[event.target.value])});};
      el.querySelector('[data-photo-reset]').onclick=/** Compute el.query selector.onclick. Returns the result of app.patch. */ ()=>app.patch({photoAdjustments:{}});
      el.querySelector('[data-photo-match]').disabled=!others.length;
      el.querySelector('[data-photo-match]').onclick=/** Compute el.query selector.onclick. */ async event=>{const doc=app.document(),page=app.page(),ref=others.find(/** Match item.id to el.query selector.value. */ item=>item.id===el.querySelector('[data-photo-reference]').value),source=b.src,refSource=ref.src,signature=JSON.stringify([b.crop,b.layerMask,b.photoAdjustments,ref.crop,ref.layerMask,ref.photoAdjustments]);event.target.disabled=true;try{const [from,to]=await Promise.all([StudioPhotoMatch.stats(b,true),StudioPhotoMatch.stats(ref)]);if(app.document()!==doc||app.page()!==page||!available(b)||b.src!==source||ref.src!==refSource||signature!==JSON.stringify([b.crop,b.layerMask,b.photoAdjustments,ref.crop,ref.layerMask,ref.photoAdjustments]))throw new Error('The photos changed. Match again.');b.photoAdjustments=StudioPhotoMatch.suggestion(from,to);app.commit();app.status('Reference matched. Fine-tune the color and lighting if needed.');}catch(error){app.status(error.message);if(event.target.isConnected)event.target.disabled=false;}};
      if(!available(b))el.querySelectorAll('input,select,button').forEach(/** Update node.disabled from el.querySelectorAll. */ node=>node.disabled=true);
    }
    /** Compute solid backdrop mask. */
    function solidBackdropMask(b){
      const doc=app.document(),page=app.page(),signature=JSON.stringify(b);let prepared=null,serial=0;
      const modal=helpers.dialog('Mask solid backdrop','<p class="panel-note">Hide a uniform background with a reversible color mask. Similar colors inside the subject may also be hidden; refine those areas with the Reveal brush.</p><label class="field">Backdrop color<input data-solid-color type="color" value="#ffffff"></label><div class="field-row"><label class="field">Tolerance<input data-solid-tolerance type="number" min="0" max="255" value="35"></label><label class="field">Edge softness<input data-solid-softness type="number" min="1" max="200" value="35"></label></div><button data-solid-preview>Preview mask</button><div data-solid-art style="width:300px;max-width:100%;height:300px;background:repeating-conic-gradient(#eee 0% 25%,#ccc 0% 50%) 0/20px 20px"></div><p data-solid-status role="status"></p><button data-solid-apply disabled>Apply reversible mask</button>');
      const valid=/** Compute valid. */ ()=>modal.isConnected&&app.document()===doc&&app.page()===page&&available(b)&&JSON.stringify(b)===signature,status=modal.querySelector('[data-solid-status]'),apply=modal.querySelector('[data-solid-apply]');modal.querySelectorAll('input').forEach(/** Update n.oninput from modal.querySelectorAll. */ n=>n.oninput=/** Compute n.oninput. */ ()=>{serial++;prepared=null;apply.disabled=true;});
      modal.querySelector('[data-solid-preview]').onclick=/** Compute modal.query selector.onclick. */ async()=>{const ticket=++serial;apply.disabled=true;try{status.textContent='Preparing mask…';const subject=await StudioSubject.colorMask(b.src,modal.querySelector('[data-solid-color]').value,modal.querySelector('[data-solid-tolerance]').value,modal.querySelector('[data-solid-softness]').value);if(!valid()||ticket!==serial)return;prepared={width:b.width,height:b.height,subject,strokes:[],feather:0,revision:1};modal.querySelector('[data-solid-art]').style.aspectRatio=b.width+'/'+b.height;modal.querySelector('[data-solid-art]').style.height='auto';modal.querySelector('[data-solid-art]').innerHTML=StudioImages.renderImageHtml(Object.assign({},b,{layerMask:prepared,textMask:null,maskDisabled:false}));status.textContent='Original photo preserved. Review edges before applying.';apply.disabled=false;}catch(error){if(modal.isConnected)status.textContent=error.message;}};
      apply.onclick=/** Compute apply.onclick. */ ()=>{if(!prepared||!valid()){status.textContent='The photo changed. Preview again.';return;}Object.assign(b,{layerMask:prepared,textMask:null,maskDisabled:false});app.commit();modal.close();};
    }
    /** Compute generated text. Performs a network request. */
    async function generatedText(b){
      const targetDoc=app.document(),targetPage=app.page(),signature=JSON.stringify(b),controller=new AbortController();let prepared=null,serial=0;
      const modal=helpers.dialog('Generate material lettering','<p class="panel-note">Generate photographic material lettering as an image. Your original text is retained as a separate editable layer. Review spelling and background before placing; generation can change letterforms.</p><label class="field">Words<textarea data-generated-words maxlength="60" rows="2">'+esc(String(b.text||'').slice(0,60))+'</textarea></label><label class="field">Material<select data-generated-material>'+StudioTextMaterials.presets.map(/** Complete StudioTextMaterials.presets.map; run esc. */ p=>'<option value="'+p.id+'">'+esc(p.label)+'</option>').join('')+'</select></label><p data-generated-status role="status">Checking image generation availability…</p><button data-generated-start disabled>Generate preview</button><img data-generated-preview hidden alt="Generated lettering preview" style="max-width:100%;max-height:45vh;object-fit:contain"><label><input type="checkbox" data-generated-hide checked> Hide the original text after placement</label><div class="feature-dialog-actions"><button data-generated-place class="primary" disabled>Place image and keep source text</button></div>');
      modal.addEventListener('close',/** Handle close for modal; run controller.abort. */ ()=>controller.abort(),{once:true});const status=modal.querySelector('[data-generated-status]'),start=modal.querySelector('[data-generated-start]'),place=modal.querySelector('[data-generated-place]');modal.querySelector('[data-generated-material]').value=b.textMaterial?.id||'fur';
      const valid=/** Compute valid. */ ()=>modal.isConnected&&app.document()===targetDoc&&app.page()===targetPage&&available(b)&&JSON.stringify(b)===signature;
      try{const state=await(await app.request('/ai/status',{signal:controller.signal})).json();if(!modal.isConnected)return;if(!state.image){status.textContent='Image generation is not configured on this server. Editable material presets remain available.';return;}status.textContent='Ready. Generation uses your account’s AI allowance.';start.disabled=false;}catch(error){if(modal.isConnected)status.textContent=error.message;return;}
      modal.querySelectorAll('textarea,select').forEach(/** Update input.oninput, input.onchange from modal.querySelectorAll. */ input=>input.oninput=input.onchange=/** Compute input.onchange. */ ()=>{serial++;prepared=null;place.disabled=true;modal.querySelector('[data-generated-preview]').hidden=true;status.textContent='Words or material changed. Generate a new preview.';});
      start.onclick=/** Compute start.onclick. Performs a network request. */ async()=>{const ticket=++serial;start.disabled=true;place.disabled=true;prepared=null;try{if(!valid())throw Error('The source text changed. Reopen generation.');const recipe=StudioGeneratedText.prompt(modal.querySelector('[data-generated-words]').value,modal.querySelector('[data-generated-material]').value);status.textContent='Generating material lettering…';const result=await(await app.request('/ai/image',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:recipe.prompt,steps:4}),signal:controller.signal})).json();if(!valid())throw Error('The design changed. Reopen generation.');const asset=await helpers.uploadAsset(StudioGeneratedText.file(result)),image=await moreImageOps.loadImage(asset.url);if(!valid()||ticket!==serial)throw Error('The design or requested lettering changed. The generated image remains in your uploads.');prepared={asset,image,recipe,provider:result.provider,model:result.model};modal.querySelector('[data-generated-preview]').src=asset.url;modal.querySelector('[data-generated-preview]').hidden=false;place.disabled=false;status.textContent='Review spelling and image quality. Place only when the result is right.';}catch(error){if(modal.isConnected)status.textContent=error.message;}finally{if(modal.isConnected)start.disabled=false;}};
      place.onclick=/** Compute place.onclick. */ ()=>{if(!prepared||!valid()){status.textContent='The text changed. Generate a new preview.';return;}const {asset,image,recipe,provider,model}=prepared,ratio=image.naturalWidth/image.naturalHeight,width=Math.min(targetPage.width*.8,Math.max(b.width,350),targetPage.height*.7*ratio),layer=StudioData.createBlock('image',{x:b.x,y:b.y,width,height:width/ratio,src:asset.url,sourceWidth:image.naturalWidth,sourceHeight:image.naturalHeight,objectFit:'contain',layerName:'Generated '+recipe.material+' / '+recipe.text,zIndex:StudioData.nextZIndex(targetPage),generatedText:{sourceLayerId:b.id,text:recipe.text,material:recipe.material,provider,model},assetCredit:{provider:'AI-generated lettering',meta:{generation:'AI-generated source imagery',model,material:recipe.material}}});if(modal.querySelector('[data-generated-hide]').checked)b.layerHidden=true;targetPage.blocks.push(layer);app.select([layer.id]);app.commit();modal.close();};
    }
    /** Compute text materials. */
    function textMaterials(b){
      const M=g.StudioTextMaterials;if(!M||app.selection().length!==1)return;
      const current=M.settings(b),effect=b.textMaterial||{},el=section('Text effects','<p class="panel-note">50 editable, stylized materials. Text stays live. Fur, flame and fabric are illustrative texture treatments.</p><button data-material-browse>Browse 50 effects</button><p data-material-name>'+esc(current?current.p.label:'No material applied')+'</p><label class="field">Material color<input data-material-color type="color" value="'+(current?current.color:'#aebdca')+'"></label><div class="field-row"><label class="field">Texture size<input data-material-scale type="number" min="24" max="500" value="'+(current?current.scale:140)+'"></label><label class="field">Depth<input data-material-depth type="number" min="0" max="12" step=".5" value="'+(current?current.depth:3)+'"></label></div><label class="field">Contrast<input data-material-intensity type="range" min="0" max="100" value="'+(current?current.intensity:65)+'"></label><button data-material-reset>Remove material</button>'+(b.textOnPath?'<p class="panel-note">Material fills require straight text. Remove the text path to use these effects.</p>':''));
      if(g.StudioGeneratedText){el.insertAdjacentHTML('beforeend','<button data-material-generate>Generate photographic lettering</button>');el.querySelector('[data-material-generate]').onclick=/** Compute el.query selector.onclick. Returns the result of generatedText. */ ()=>generatedText(b);}
      el.querySelector('[data-material-browse]').onclick=/** Compute el.query selector.onclick. */ ()=>{
        const targetDoc=app.document(),targetPage=app.page();
        const dialog=helpers.dialog('Text effects','<p class="panel-note">Choose a material. Words, font and size stay editable; use host Undo to restore the previous treatment.</p><div class="field-row"><label class="field">Search<input data-material-search type="search" placeholder="Glass, fur, chrome…"></label><label class="field">Category<select data-material-category><option value="">All materials</option>'+M.groups.map(/** Complete M.groups.map; run esc. */ name=>'<option>'+esc(name)+'</option>').join('')+'</select></label></div><div class="studio-material-grid" data-material-grid></div><p data-material-status role="status"></p>');
        dialog.classList.add('studio-material-dialog');
        /** Paint the supplied value. */
        function paint(){const q=dialog.querySelector('[data-material-search]').value.trim().toLowerCase(),category=dialog.querySelector('[data-material-category]').value,choices=M.presets.filter(/** Exclude category or match p.category to category and exclude q or check membership in to lower case. */ p=>(!category||p.category===category)&&(!q||(p.label+' '+p.category).toLowerCase().includes(q)));
          dialog.querySelector('[data-material-grid]').innerHTML=choices.map(/** Complete choices.map; run esc and M.wrap. */ p=>'<button class="studio-material-card" data-material-id="'+p.id+'" aria-label="'+esc(p.label)+'" aria-pressed="'+(effect.id===p.id)+'"><span class="studio-material-sample" aria-hidden="true">'+M.wrap({fontSize:34,textMaterial:{id:p.id,depth:1}},'Aa')+'</span><span>'+esc(p.label)+'</span></button>').join('');dialog.querySelector('[data-material-status]').textContent=choices.length+' materials';
          dialog.querySelectorAll('[data-material-id]').forEach(/** Update button.onclick from dialog.querySelectorAll. */ button=>button.onclick=/** Compute button.onclick. */ ()=>{if(app.document()!==targetDoc||app.page()!==targetPage||!available(b)||first()!==b||b.textOnPath){dialog.querySelector('[data-material-status]').textContent='The text layer changed. Reopen Text effects.';return;}app.patch({textMaterial:{id:button.dataset.materialId,scale:140,depth:3,intensity:65}});dialog.close();});
        }
        dialog.querySelector('[data-material-search]').oninput=paint;dialog.querySelector('[data-material-category]').onchange=paint;paint();
      };
      ['color','scale','depth','intensity'].forEach(/** Update input.disabled, input.onchange from the current entry. */ key=>{const input=el.querySelector('[data-material-'+key+']');input.disabled=!current;input.onchange=/** Compute input.onchange. */ ()=>{if(!available(b)||!current)return;const value=key==='color'?input.value:C.num(input.value,Number(input.min),Number(input.max));app.patch({textMaterial:Object.assign({},effect,{[key]:value})});};});
      el.querySelector('[data-material-reset]').disabled=!current;el.querySelector('[data-material-reset]').onclick=/** Compute el.query selector.onclick. Returns the result of app.patch. */ ()=>app.patch({textMaterial:null});
      if(!available(b)||b.textOnPath)el.querySelectorAll('input,button').forEach(/** Update node.disabled from el.querySelectorAll. */ node=>node.disabled=true);
    }
    /** Render the supplied value. */
    function render() {
      const b = first(); if (!b || b.type === 'group') return;
      if(b.type==='adjustment'){
        const panel=section('Photo adjustment layer','<p class="panel-note">Adjust photos below this layer in the same group. Source photos and their own settings stay unchanged.</p>'+[['exposure',-2,2],['temperature',-100,100],['tint',-60,60],['contrast',-80,100],['saturation',-100,100]].map(/** Compute field. */ ([key,min,max])=>field(key[0].toUpperCase()+key.slice(1),key,b.adjustment?.[key]||0,min,max)).join('')+'<button data-adjustment-reset>Reset adjustment</button>');panel.open=true;
        panel.querySelectorAll('[data-creative]').forEach(/** Update input.step, input.onchange from panel.querySelectorAll. */ input=>{if(input.dataset.creative==='exposure')input.step='.1';input.onchange=/** Compute input.onchange. */ ()=>{if(available(b))app.patch({adjustment:Object.assign({},b.adjustment,{[input.dataset.creative]:C.num(input.value,Number(input.min),Number(input.max))})});};});panel.querySelector('[data-adjustment-reset]').onclick=/** Compute panel.query selector.onclick. Returns the result of app.patch. */ ()=>app.patch({adjustment:{}});if(!available(b))panel.querySelectorAll('input,button').forEach(/** Update n.disabled from panel.querySelectorAll. */ n=>n.disabled=true);return;
      }
      const e = b.creativeEffects || {}, el = section('Creative effects', '<label class="field">Blend mode<select data-creative-blend>' + C.modes.map(/** Complete C.modes.map. */ mode=>'<option value="'+mode+'">'+mode+'</option>').join('') + '</select></label><div class="field-row">' + field('Skew X','skewX',b.skewX||0,-60,60) + field('Skew Y','skewY',b.skewY||0,-60,60) + '</div><div class="creative-mask-toolbar"><button data-flip="flipX">Flip horizontal</button><button data-flip="flipY">Flip vertical</button></div><label><input data-effect="shadow" type="checkbox"' + (e.shadow?' checked':'') + '> Soft shadow</label><div class="field-row">' + field('Offset X','x',e.x||0,-300,300) + field('Offset Y','y',e.y==null?12:e.y,-300,300) + '</div><div class="field-row">' + field('Softness','softness',e.softness==null?16:e.softness,0,150) + '<label class="field">Shadow color<input data-effect="color" type="color" value="'+C.color(e.color,'#000000').slice(0,7)+'"></label></div><label><input data-effect="glow" type="checkbox"'+(e.glow?' checked':'')+'> Glow</label><div class="field-row">'+field('Glow size','glowSize',e.glowSize||12,0,100)+'<label class="field">Glow color<input data-effect="glowColor" type="color" value="'+C.color(e.glowColor,'#ffffff').slice(0,7)+'"></label></div>'+field('Layer blur','blur',e.blur||0,0,100)+'<button data-clear-effects>Reset creative effects</button>');
      el.querySelector('[data-creative-blend]').value = b.blendMode || 'normal';
      el.querySelector('[data-creative-blend]').onchange = /** Compute el.query selector.onchange. Returns the result of app.patch. */ event => app.patch({blendMode:event.target.value});
      el.querySelectorAll('[data-creative]').forEach(/** Update input.onchange from el.querySelectorAll. */ input=>input.onchange=/** Compute input.onchange. */ ()=>{
        const key=input.dataset.creative, value=C.num(input.value,Number(input.min),Number(input.max));
        if (key==='skewX'||key==='skewY') app.patch({[key]:value}); else app.patch({creativeEffects:Object.assign({},b.creativeEffects,{[key]:value})});
      });
      el.querySelectorAll('[data-effect]').forEach(/** Update input.onchange from el.querySelectorAll. */ input=>input.onchange=/** Compute input.onchange. Returns the result of app.patch. */ ()=>app.patch({creativeEffects:Object.assign({},b.creativeEffects,{[input.dataset.effect]:input.type==='checkbox'?input.checked:input.value})}));
      el.querySelectorAll('[data-flip]').forEach(/** Update button.onclick from el.querySelectorAll. */ button=>button.onclick=/** Compute button.onclick. Returns the result of app.patch. */ ()=>app.patch({[button.dataset.flip]:!b[button.dataset.flip]}));
      el.querySelector('[data-clear-effects]').onclick=/** Compute el.query selector.onclick. Returns the result of app.patch. */ ()=>app.patch({creativeEffects:{},skewX:0,skewY:0,flipX:false,flipY:false,blendMode:'normal'});
      if (!available(b)) el.querySelectorAll('input,select,button').forEach(/** Update node.disabled from el.querySelectorAll. */ node=>node.disabled=true);
      if (b.type==='image' && b.src) {
        const comp=g.StudioCompositing;if(comp){const frames=app.page().blocks.filter(/** Complete app.page.blocks.filter; run includes. */ n=>n.type==='shape'&&['rect','ellipse'].includes(n.shapeKind)&&(n.parentId||null)===(b.parentId||null));const controls=section('Compositing','<p class="panel-note">Linked copies share source, position, transforms and crop. Their masks and effects remain independent.</p><button data-photo-link>Create linked copy</button><button data-photo-unlink>Unlink this copy</button><label class="field">Clip to frame<select data-clip-target><option value="">No clipping frame</option>'+frames.map(/** Complete frames.map; run esc. */ n=>'<option value="'+esc(n.id)+'">'+esc(n.layerName||n.shapeKind)+'</option>').join('')+'</select></label><p class="panel-note">Clipping follows the frame as it moves, rotates or resizes. Hide the frame to hide the clipped photo.</p><button data-create-adjustment>Add photo adjustment layer</button>');controls.querySelector('[data-clip-target]').value=b.clipTo||'';controls.querySelector('[data-photo-unlink]').disabled=!b.photoLink;
          controls.insertAdjacentHTML('beforeend','<button data-release-clip>Release clipping frame</button><button data-mask-solid>Mask solid backdrop</button>');controls.querySelector('[data-mask-solid]').onclick=/** Compute controls.query selector.onclick. Returns the result of solidBackdropMask. */ ()=>solidBackdropMask(b);controls.querySelector('[data-release-clip]').disabled=!b.clipTo;controls.querySelector('[data-release-clip]').onclick=/** Compute controls.query selector.onclick. */ ()=>{if(available(b)){delete b.clipTo;app.commit();}};
          controls.querySelector('[data-photo-link]').onclick=/** Compute controls.query selector.onclick. */ ()=>{try{const linked=comp.link(app.page(),b,StudioData.cloneBlock);app.select([linked.id]);app.commit();}catch(error){app.status(error.message);}};
          controls.querySelector('[data-photo-unlink]').onclick=/** Compute controls.query selector.onclick. */ ()=>{if(available(b)){comp.unlink(app.page(),b);app.commit();}};
          controls.querySelector('[data-clip-target]').onchange=/** Compute controls.query selector.onchange. */ event=>{try{if(!available(b))return;if(event.target.value)comp.clip(app.page(),b,event.target.value);else delete b.clipTo;app.commit();}catch(error){app.status(error.message);}};
          controls.querySelector('[data-create-adjustment]').onclick=/** Compute controls.query selector.onclick. */ ()=>{if(!available(b))return;const layer=comp.adjustment(app.page(),StudioData.createBlock);Object.assign(layer,{parentId:b.parentId||null,x:b.x,y:b.y,width:b.width,height:b.height});app.select([layer.id]);app.commit();};if(!available(b))controls.querySelectorAll('input,button,select').forEach(/** Update n.disabled from controls.querySelectorAll. */ n=>n.disabled=true);
        }
        quickActions(b);photoMatching(b);
        const mask = section('Layer mask', '<p class="panel-note">Control which parts of the photo are visible. Place copies above and below text for interwoven compositions.</p><button data-edit-mask>Edit brush / polygon mask</button><button data-text-mask-open>Image inside text</button><div class="creative-mask-toolbar"><button data-toggle-mask>'+(b.maskDisabled?'Enable mask':'Disable mask')+'</button><button data-clear-mask>Remove mask</button></div><button data-inplace-copy>Duplicate in place</button>');
        mask.querySelector('[data-edit-mask]').onclick=/** Compute mask.query selector.onclick. Returns the result of maskEditor. */ ()=>maskEditor(b);
        mask.querySelector('[data-text-mask-open]').onclick=/** Compute mask.query selector.onclick. Returns the result of textMask. */ ()=>textMask(b);
        mask.querySelector('[data-toggle-mask]').disabled=mask.querySelector('[data-clear-mask]').disabled=!b.layerMask&&!b.textMask;
        mask.querySelector('[data-toggle-mask]').onclick=/** Compute mask.query selector.onclick. Returns the result of app.patch. */ ()=>app.patch({maskDisabled:!b.maskDisabled});
        mask.querySelector('[data-clear-mask]').onclick=/** Compute mask.query selector.onclick. Returns the result of app.patch. */ ()=>app.patch({layerMask:null,textMask:null,maskDisabled:false});
        mask.querySelector('[data-inplace-copy]').onclick=/** Compute mask.query selector.onclick. */ ()=>{ if(!available(b))return; const clone=StudioData.cloneBlock(b); clone.x=b.x;clone.y=b.y;clone.zIndex=StudioData.nextZIndex(app.page());clone.layerName=(b.layerName||'Photo')+' · copy';app.page().blocks.push(clone);app.select([clone.id]);app.commit(); };
        if(!available(b))mask.querySelectorAll('button').forEach(/** Update node.disabled from mask.querySelectorAll. */ node=>node.disabled=true);
      }
      if(b.type === 'shape' && b.shapeKind !== 'line') {
        const gradient=b.gradientFill||{from:'#7253c9',to:'#f4a261',angle:135};
        const controls=section('Gradient fill','<label><input data-gradient-enable type="checkbox"'+(b.gradientFill?' checked':'')+'> Use gradient</label><div class="field-row"><label class="field">Start<input data-gradient-from type="color" value="'+C.color(gradient.from,'#7253c9')+'"></label><label class="field">End<input data-gradient-to type="color" value="'+C.color(gradient.to,'#f4a261')+'"></label></div><label class="field">Angle<input data-gradient-angle type="number" min="0" max="360" value="'+C.num(gradient.angle,0,360,135)+'"></label>');
        controls.querySelectorAll('input').forEach(/** Update input.onchange from controls.querySelectorAll. */ input=>input.onchange=/** Find the DOM element matching the supplied selector. Returns the result of app.patch. */ ()=>app.patch({gradientFill:controls.querySelector('[data-gradient-enable]').checked?{from:controls.querySelector('[data-gradient-from]').value,to:controls.querySelector('[data-gradient-to]').value,angle:C.num(controls.querySelector('[data-gradient-angle]').value,0,360)}:null}));
        if(!available(b))controls.querySelectorAll('input').forEach(/** Update node.disabled from controls.querySelectorAll. */ node=>node.disabled=true);
      }
      if(StudioFeatures.textTypes.has(b.type)) {
        textMaterials(b);
        const text=section('Text outline','<div class="field-row">'+field('Outline width','textStrokeWidth',b.textStrokeWidth||0,0,20)+'<label class="field">Outline color<input data-outline-color type="color" value="'+C.color(b.textStrokeColor,'#ffffff')+'"></label></div><button data-hollow-text>Outline only</button>');
        text.querySelector('input[data-creative]').onchange=/** Compute text.query selector.onchange. Returns the result of app.patch. */ event=>app.patch({textStrokeWidth:C.num(event.target.value,0,20)});
        text.querySelector('[data-outline-color]').onchange=/** Compute text.query selector.onchange. Returns the result of app.patch. */ event=>app.patch({textStrokeColor:event.target.value});
        text.querySelector('[data-hollow-text]').onclick=/** Compute text.query selector.onclick. Returns the result of app.patch. */ ()=>app.patch({color:'transparent',textStrokeWidth:b.textStrokeWidth||2});
        if(!available(b))text.querySelectorAll('input,button').forEach(/** Update node.disabled from text.querySelectorAll. */ node=>node.disabled=true);
      }
    }
    return { render, selectSubject, maskEditor };
  }
  g.StudioCreative={mount};
})(window);
