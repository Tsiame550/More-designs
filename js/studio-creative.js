/* Advanced tools stay collapsed until a designer needs them. */
(function (g) {
  'use strict';
  function mount(app, helpers) {
    const C = StudioComposite, esc = C.esc, $ = id => document.getElementById(id);
    const first = () => app.selection()[0];
    const available = b => b && app.page().blocks.includes(b) && !StudioLayers.layerState(app.page(), b).locked;
    function section(title, html) {
      const el = document.createElement('details'); el.className = 'property-section'; el.dataset.studioExtension = 'creative';
      el.innerHTML = '<summary>' + title + '</summary>' + html; $('props').appendChild(el); return el;
    }
    const field = (label,key,value,min,max) => '<label class="field">' + label + '<input data-creative="' + key + '" type="number" min="' + min + '" max="' + max + '" value="' + value + '"></label>';
    function maskEditor(b) {
      if(!available(b))return;
      const targetDoc = app.document(), targetPage = app.page();
      const original = JSON.stringify(b.layerMask || null), signature=JSON.stringify(b);
      let mask = b.layerMask ? JSON.parse(original) : { width:b.width, height:b.height, strokes:[], feather:0, baseHidden:false };
      let pending = [], active = null, redo = [], paintFrame = 0;
      if(mask.subject) mask.revision=(mask.revision||0)+1;
      const valid = () => app.document() === targetDoc && app.page() === targetPage && available(b) && JSON.stringify(b) === signature;
      const el = helpers.dialog('Edit layer mask', '<p class="panel-note">Hide parts of this layer to reveal artwork underneath. Reveal restores them. Your original photo is preserved. Use Polygon to trace a subject; close it with Finish polygon.</p><div class="creative-mask-toolbar"><label class="field">Tool<select data-mask-tool><option value="brush">Brush</option><option value="polygon">Polygon</option><option value="rectangle">Rectangle</option><option value="ellipse">Ellipse</option></select></label><label class="field">Action<select data-mask-action><option value="hide">Hide</option><option value="reveal">Reveal</option></select></label><label class="field">Brush size<input data-mask-size type="range" min="2" max="300" value="50"></label><label class="field">Brush hardness<input data-mask-hardness type="range" min="0" max="100" value="100"></label><label class="field">Brush opacity<input data-mask-opacity type="range" min="1" max="100" value="100"></label><label class="field">Zoom<input data-mask-zoom type="range" min="1" max="4" step=".25" value="1"></label><label class="field">Feather<input data-mask-feather type="number" min="0" max="100" value="' + mask.feather + '"></label></div><div class="creative-mask-stage" tabindex="0" aria-label="Mask canvas"><div class="creative-mask-art"></div><svg class="creative-mask-overlay" aria-label="Draw a mask" viewBox="0 0 1000 1000" preserveAspectRatio="none"></svg></div><div class="creative-mask-toolbar"><button data-mask-finish>Finish polygon</button><button data-mask-undo>Undo stroke</button><button data-mask-redo>Redo stroke</button><button data-mask-invert>Invert mask</button><button data-mask-visible>Reveal all</button><button data-mask-hidden>Hide all</button><label><input type="checkbox" data-mask-original> Show original</label></div><div class="creative-mask-toolbar"><label class="field">Mask density<input data-mask-density type="range" min="0" max="100" value="' + Math.round((mask.density==null?1:mask.density)*100) + '"></label><label class="field">Gradient fade<select data-mask-fade><option value="">None</option><option value="right">Fade to right</option><option value="left">Fade to left</option><option value="down">Fade to bottom</option><option value="up">Fade to top</option></select></label><label class="field">Preview<select data-mask-view><option value="photo">Photo on transparency</option><option value="mask">Black and white mask</option></select></label></div><p data-mask-status role="status"></p><div class="feature-dialog-actions"><button data-mask-apply class="primary">Apply mask</button></div>');
      el.classList.add('creative-mask-dialog');
      if(mask.subject){
        el.querySelector('.creative-mask-stage').insertAdjacentHTML('beforebegin','<details class="creative-edge-controls"><summary>Refine subject edges</summary><div class="creative-mask-toolbar"><label class="field">Edge radius<input data-edge-radius type="number" min="1" max="16" value="'+(mask.subject.radius||4)+'"></label><label class="field">Shrink / expand<input data-edge-shift type="range" min="-30" max="30" value="'+(mask.subject.shift||0)+'"></label><button data-edge-refine>Refine edges</button></div><p class="panel-note">Aligns soft alpha edges to photo detail. Use Hide / Reveal brushes to correct hair and fabric against the checkerboard.</p></details>');
        el.querySelector('[data-edge-refine]').onclick=async event=>{event.target.disabled=true;el.querySelector('[data-mask-apply]').disabled=true;try{const refined=await StudioSubject.refine(b.src,mask.subject,C.num(el.querySelector('[data-edge-radius]').value,1,16,4),C.num(el.querySelector('[data-edge-shift]').value,-30,30));if(!el.isConnected)return;mask.subject=refined;paint();}catch(error){el.querySelector('[data-mask-status]').textContent=error.message;}finally{if(el.isConnected){event.target.disabled=!mask.subject;el.querySelector('[data-mask-apply]').disabled=false;}}};
      }
      el.querySelector('[data-mask-fade]').value=mask.fade||'';
      const stage = el.querySelector('.creative-mask-stage'), art = el.querySelector('.creative-mask-art'), overlay = el.querySelector('svg');
      stage.style.aspectRatio = b.width + '/' + b.height;
      const baseWidth=Math.min(650,480*b.width/b.height),viewport=document.createElement('div');viewport.className='creative-mask-viewport';stage.before(viewport);viewport.appendChild(stage);stage.style.maxWidth='none';stage.style.maxHeight='none';stage.style.width=baseWidth+'px';
      el.querySelector('[data-mask-zoom]').oninput=event=>{const oldWidth=stage.getBoundingClientRect().width,oldHeight=stage.getBoundingClientRect().height,cx=(viewport.scrollLeft+viewport.clientWidth/2)/oldWidth,cy=(viewport.scrollTop+viewport.clientHeight/2)/oldHeight;stage.style.width=baseWidth*Number(event.target.value)+'px';viewport.scrollLeft=cx*stage.getBoundingClientRect().width-viewport.clientWidth/2;viewport.scrollTop=cy*stage.getBoundingClientRect().height-viewport.clientHeight/2;};
      const imageFields = Object.assign({}, b, { layerMask:null, textMask:null, maskDisabled:true });
      art.innerHTML = StudioImages.renderImageHtml(imageFields);
      function paint() {
        mask.revision=(mask.revision||0)+1;
        const url = C.maskUrl(Object.assign({},b,{ layerMask:mask, maskDisabled:false, textMask:null }));
        const maskView=el.querySelector('[data-mask-view]').value==='mask',originalView=el.querySelector('[data-mask-original]').checked;
        art.classList.toggle('creative-mask-matte',maskView&&!originalView);
        art.style.maskImage = originalView ? 'none' : 'url("' + url + '")';
        art.style.webkitMaskImage = art.style.maskImage;
        overlay.innerHTML = pending.length ? '<polyline points="' + pending.map(p => p[0] * 1000 + ',' + p[1] * 1000).join(' ') + '" fill="none" stroke="#7253c9" stroke-width="3" vector-effect="non-scaling-stroke"/>' : '';
        if(active?.selection)overlay.innerHTML='<polygon points="'+selectionPoints(active).map(p=>p[0]*1000+','+p[1]*1000).join(' ')+'" fill="#7253c922" stroke="#7253c9" stroke-width="2" vector-effect="non-scaling-stroke"/>';
        el.querySelector('[data-mask-invert]').setAttribute('aria-pressed',String(!!mask.inverted));
        const edgeButton=el.querySelector('[data-edge-refine]');if(edgeButton&&!mask.subject)edgeButton.disabled=true;
        el.querySelector('[data-mask-status]').textContent = mask.strokes.length + ' mask edits · '+(mask.inverted?'inverted · ':'')+'original photo preserved';
      }
      function point(e) { const r = overlay.getBoundingClientRect(); return [C.num((e.clientX-r.left)/r.width,0,1), C.num((e.clientY-r.top)/r.height,0,1)]; }
      function selectionPoints(s){const [x,y]=s.start,[xx,yy]=s.end;if(s.selection==='ellipse')return Array.from({length:64},(_,i)=>{const a=i/64*Math.PI*2;return [(x+xx)/2+Math.cos(a)*Math.abs(xx-x)/2,(y+yy)/2+Math.sin(a)*Math.abs(yy-y)/2];});return [[x,y],[xx,y],[xx,yy],[x,yy]];}
      const reveal = () => (el.querySelector('[data-mask-action]').value === 'reveal') !== !!mask.inverted;
      overlay.onpointerdown = e => {
        e.preventDefault();
        if(e.button!==0||active)return;
        if (el.querySelector('[data-mask-tool]').value === 'polygon') { pending.push(point(e)); paint(); return; }
        if (mask.strokes.length >= 1000) return;
        const tool=el.querySelector('[data-mask-tool]').value;
        if(tool==='rectangle'||tool==='ellipse'){active={selection:tool,start:point(e),end:point(e),reveal:reveal()};overlay.setPointerCapture(e.pointerId);paint();return;}
        redo = []; active = { points:[point(e)], size:Number(el.querySelector('[data-mask-size]').value), opacity:Number(el.querySelector('[data-mask-opacity]').value)/100, softness:(1-Number(el.querySelector('[data-mask-hardness]').value)/100)*Number(el.querySelector('[data-mask-size]').value)*.25, reveal:reveal() };
        mask.strokes.push(active); overlay.setPointerCapture(e.pointerId); paint();
      };
      overlay.onpointermove = e => { if (!active) return; if(active.selection)active.end=point(e);else {if(active.points.length>=4000)return;active.points.push(point(e));} if(!paintFrame)paintFrame=requestAnimationFrame(()=>{paintFrame=0;paint();}); };
      overlay.onpointerup = () => {if(active?.selection&&Math.abs(active.end[0]-active.start[0])>.002&&Math.abs(active.end[1]-active.start[1])>.002){mask.strokes.push({polygon:true,points:selectionPoints(active),reveal:active.reveal});redo=[];}active=null;cancelAnimationFrame(paintFrame);paintFrame=0;paint();};
      overlay.onpointercancel=()=>{if(active&&!active.selection)mask.strokes.pop();active=null;cancelAnimationFrame(paintFrame);paintFrame=0;paint();};
      el.addEventListener('close',()=>cancelAnimationFrame(paintFrame),{once:true});
      el.querySelector('[data-mask-finish]').onclick = () => { if (pending.length < 3) { el.querySelector('[data-mask-status]').textContent = 'Place at least three polygon points.'; return; } if(mask.strokes.length>=1000)return;mask.strokes.push({ polygon:true, points:pending, reveal:reveal() }); pending = []; redo = []; paint(); };
      el.querySelector('[data-mask-undo]').onclick = () => { if (pending.length) pending.pop(); else if (mask.strokes.length) redo.push(mask.strokes.pop()); paint(); };
      el.querySelector('[data-mask-redo]').onclick = () => { if (redo.length) mask.strokes.push(redo.pop()); paint(); };
      el.querySelector('[data-mask-feather]').oninput = e => { mask.feather = C.num(e.target.value,0,100); paint(); };
      ['visible','hidden'].forEach(key => el.querySelector('[data-mask-' + key + ']').onclick = () => { mask.baseHidden = key === 'hidden'; mask.inverted=false;mask.fade='';el.querySelector('[data-mask-fade]').value='';mask.subject = null; mask.strokes = []; pending = []; redo = []; paint(); });
      el.querySelector('[data-mask-original]').onchange = paint;
      el.querySelector('[data-mask-view]').onchange=paint;
      el.querySelector('[data-mask-invert]').onclick=()=>{mask.inverted=!mask.inverted;paint();};
      el.querySelector('[data-mask-density]').oninput=e=>{mask.density=C.num(e.target.value,0,100,100)/100;paint();};
      el.querySelector('[data-mask-fade]').onchange=e=>{mask.fade=e.target.value;paint();};
      el.querySelector('[data-mask-apply]').onclick = () => {
        if (pending.length) { el.querySelector('[data-mask-status]').textContent = 'Finish the polygon before applying.'; return; }
        if (!valid()) { el.querySelector('[data-mask-status]').textContent = 'The layer changed. Reopen the mask editor.'; return; }
        Object.assign(b,{ layerMask:mask, textMask:null, maskDisabled:false }); app.commit(); el.close();
      };
      paint();
    }
    async function selectSubject(b) {
      if(!available(b))return;
      const targetDoc=app.document(),targetPage=app.page(),source=b.src,controller=new AbortController();
      const el=helpers.dialog('Select subject','<p class="panel-note">Selecting the main person or product on this device. The first use loads the selection model. Your photo stays private.</p><p data-subject-progress role="status">Loading subject selection…</p><button data-subject-cancel>Cancel</button>');
      el.addEventListener('close',()=>controller.abort(),{once:true});el.querySelector('[data-subject-cancel]').onclick=()=>el.close();
      try{
        const subject=await StudioSubject.select(source,msg=>{if(el.isConnected)el.querySelector('[data-subject-progress]').textContent=msg;},controller.signal);
        if(controller.signal.aborted)return;
        if(app.document()!==targetDoc||app.page()!==targetPage||!available(b)||b.src!==source)throw new Error('The photo changed. Select the subject again.');
        Object.assign(b,{layerMask:{width:b.width,height:b.height,subject,strokes:[],feather:0,revision:1},textMask:null,maskDisabled:false});app.commit();el.close();app.status('Subject selected. Open Layer mask to refine edges or brush details.');
      }catch(error){if(!controller.signal.aborted&&el.isConnected){el.querySelector('[data-subject-progress]').textContent=error.message;el.querySelector('[data-subject-cancel]').textContent='Close';}}
    }
    async function textMask(b) {
      const doc = app.document(), page = app.page(), fontList = ['Arial, sans-serif','Georgia, serif','Impact, sans-serif'].concat((doc.customFonts || []).map(f=>f.stack));
      const existing = b.textMask || {};
      const el = helpers.dialog('Image inside text', '<p class="panel-note">Your photo stays editable. Change its crop to reposition it inside the letters. This replaces a brush mask on the layer.</p><label class="field">Text<textarea data-text-mask rows="3" maxlength="300">' + esc(existing.text || 'CREATE') + '</textarea></label><label class="field">Font<select data-mask-font>' + fontList.map((f,i)=>'<option value="' + i + '">' + esc(i < 3 ? f.split(',')[0] : doc.customFonts[i-3].label) + '</option>').join('') + '</select></label><label class="field">Weight<select data-mask-weight><option value="900">Heavy</option><option value="700">Bold</option><option value="400">Regular</option></select></label><div class="feature-dialog-actions"><button data-text-mask-apply class="primary">Apply text mask</button></div><p role="status"></p>');
      el.querySelector('[data-mask-font]').value = Math.max(0,fontList.indexOf(existing.font || fontList[0]));
      el.querySelector('[data-mask-weight]').value = existing.weight || '900';
      el.querySelector('[data-text-mask-apply]').onclick = async e => {
        e.target.disabled = true;
        try {
          const text = el.querySelector('[data-text-mask]').value.trim(), font = fontList[Number(el.querySelector('[data-mask-font]').value)], weight = el.querySelector('[data-mask-weight]').value;
          if (!text) throw new Error('Enter text for the mask.');
          await document.fonts.load(weight + ' 100px ' + font);
          const scale = Math.min(2,2048/Math.max(b.width,b.height)), canvas = document.createElement('canvas'); canvas.width = Math.max(1,Math.round(b.width*scale)); canvas.height = Math.max(1,Math.round(b.height*scale));
          const ctx = canvas.getContext('2d'), lines = text.split('\n'); ctx.font = weight + ' 100px ' + font;
          const max = Math.max(...lines.map(line=>ctx.measureText(line).width),1), size = Math.min(canvas.width*.94/max*100,canvas.height*.88/(lines.length*1.05));
          ctx.font = weight + ' ' + size + 'px ' + font; ctx.fillStyle='white'; ctx.textAlign='center'; ctx.textBaseline='middle';
          lines.forEach((line,i)=>ctx.fillText(line,canvas.width/2,canvas.height/2+(i-(lines.length-1)/2)*size*1.05));
          if (!el.isConnected) return;
          if (app.document() !== doc || app.page() !== page || !available(b)) throw new Error('The design changed. Reopen this tool.');
          Object.assign(b,{ textMask:{ text,font,weight,width:canvas.width,height:canvas.height,dataUrl:canvas.toDataURL('image/png') }, layerMask:null, maskDisabled:false }); app.commit(); el.close();
        } catch(error) { el.querySelector('[role=status]').textContent=error.message; e.target.disabled=false; }
      };
    }
    function quickActions(b) {
      const same=app.page().blocks.filter(item=>(item.parentId||null)===(b.parentId||null)&&!StudioLayers.layerState(app.page(),item).locked);
      const texts=same.filter(item=>StudioFeatures.textTypes.has(item.type)),frames=same.filter(item=>item.type==='shape'&&['rect','ellipse'].includes(item.shapeKind));
      const el=section('Quick design actions','<label class="field">Text layer<select data-quick-text>'+texts.map(item=>'<option value="'+esc(item.id)+'">'+esc(item.layerName||String(item.text).slice(0,35))+'</option>').join('')+'</select></label><button data-quick-behind>Place behind text</button><button data-quick-weave>Weave through text</button><label class="field">Frame layer<select data-quick-frame>'+frames.map(item=>'<option value="'+esc(item.id)+'">'+esc(item.layerName||item.shapeKind)+'</option>').join('')+'</select></label><button data-quick-breakout>Break out of frame</button><button data-quick-shadow>Add product shadow</button><p class="panel-note">Weave creates aligned copies below and above the text. Reveal only the foreground parts you want to cross the letters. Breakout keeps the framed photo and subject editable.</p>');
      function run(fn){try{if(!available(b))return;fn();app.commit();}catch(error){app.status(error.message);}}
      el.querySelector('[data-quick-behind]').disabled=el.querySelector('[data-quick-weave]').disabled=!texts.length;
      el.querySelector('[data-quick-breakout]').disabled=!frames.length;
      el.querySelector('[data-quick-behind]').onclick=()=>run(()=>StudioCampaign.behindText(app.page(),b,el.querySelector('[data-quick-text]').value));
      el.querySelector('[data-quick-breakout]').onclick=()=>run(()=>StudioCampaign.breakout(app.page(),b,el.querySelector('[data-quick-frame]').value,StudioData.cloneBlock));
      el.querySelector('[data-quick-weave]').onclick=()=>{try{if(!available(b))return;const front=StudioCampaign.weave(app.page(),b,el.querySelector('[data-quick-text]').value,StudioData.cloneBlock);app.select([front.id]);app.commit();maskEditor(front);const dialog=document.querySelector('.creative-mask-dialog');if(dialog)dialog.querySelector('[data-mask-action]').value='reveal';app.status('Reveal foreground parts that cross the letters. Both photo copies remain editable.');}catch(error){app.status(error.message);}};
      el.querySelector('[data-quick-shadow]').onclick=()=>run(()=>StudioCampaign.productShadow(b));
      if(!available(b))el.querySelectorAll('button,select').forEach(node=>node.disabled=true);
    }
    function photoMatching(b) {
      const a=b.photoAdjustments||{},others=app.page().blocks.filter(item=>item.type==='image'&&item.src&&item.id!==b.id&&!StudioLayers.layerState(app.page(),item).hidden);
      const el=section('Color & lighting','<label class="field">Starting look<select data-photo-preset><option value="">Choose a look</option>'+Object.keys(StudioPhotoMatch.presets).map(key=>'<option value="'+key+'">'+key+'</option>').join('')+'</select></label><div class="field-row">'+field('Exposure (EV)','exposure',a.exposure||0,-2,2)+field('Temperature','temperature',a.temperature||0,-100,100)+'</div><div class="field-row">'+field('Tint','tint',a.tint||0,-60,60)+field('Contrast','contrast',a.contrast||0,-80,100)+'</div>'+field('Saturation','saturation',a.saturation||0,-100,100)+'<label class="field">Reference photo<select data-photo-reference>'+others.map(item=>'<option value="'+esc(item.id)+'">'+esc(item.layerName||'Photo')+'</option>').join('')+'</select></label><button data-photo-match>Match reference</button><button data-photo-reset>Reset color & lighting</button><p class="panel-note">Match proposes color and tonal settings from visible pixels. Adjust the result to suit your composition. Source pixels stay unchanged.</p>');
      el.querySelector('[data-creative="exposure"]').step='.05';
      el.querySelectorAll('[data-creative]').forEach(input=>input.onchange=()=>app.patch({photoAdjustments:Object.assign({},b.photoAdjustments,{[input.dataset.creative]:C.num(input.value,Number(input.min),Number(input.max))})}));
      el.querySelector('[data-photo-preset]').onchange=event=>{if(event.target.value)app.patch({photoAdjustments:Object.assign({},StudioPhotoMatch.presets[event.target.value])});};
      el.querySelector('[data-photo-reset]').onclick=()=>app.patch({photoAdjustments:{}});
      el.querySelector('[data-photo-match]').disabled=!others.length;
      el.querySelector('[data-photo-match]').onclick=async event=>{const doc=app.document(),page=app.page(),ref=others.find(item=>item.id===el.querySelector('[data-photo-reference]').value),source=b.src,refSource=ref.src,signature=JSON.stringify([b.crop,b.layerMask,b.photoAdjustments,ref.crop,ref.layerMask,ref.photoAdjustments]);event.target.disabled=true;try{const [from,to]=await Promise.all([StudioPhotoMatch.stats(b,true),StudioPhotoMatch.stats(ref)]);if(app.document()!==doc||app.page()!==page||!available(b)||b.src!==source||ref.src!==refSource||signature!==JSON.stringify([b.crop,b.layerMask,b.photoAdjustments,ref.crop,ref.layerMask,ref.photoAdjustments]))throw new Error('The photos changed. Match again.');b.photoAdjustments=StudioPhotoMatch.suggestion(from,to);app.commit();app.status('Reference matched. Fine-tune the color and lighting if needed.');}catch(error){app.status(error.message);if(event.target.isConnected)event.target.disabled=false;}};
      if(!available(b))el.querySelectorAll('input,select,button').forEach(node=>node.disabled=true);
    }
    function textMaterials(b){
      const M=g.StudioTextMaterials;if(!M||app.selection().length!==1)return;
      const current=M.settings(b),effect=b.textMaterial||{},el=section('Text effects','<p class="panel-note">50 editable, stylized materials. Text stays live. Fur, flame and fabric are illustrative texture treatments.</p><button data-material-browse>Browse 50 effects</button><p data-material-name>'+esc(current?current.p.label:'No material applied')+'</p><label class="field">Material color<input data-material-color type="color" value="'+(current?current.color:'#aebdca')+'"></label><div class="field-row"><label class="field">Texture size<input data-material-scale type="number" min="24" max="500" value="'+(current?current.scale:140)+'"></label><label class="field">Depth<input data-material-depth type="number" min="0" max="12" step=".5" value="'+(current?current.depth:3)+'"></label></div><label class="field">Contrast<input data-material-intensity type="range" min="0" max="100" value="'+(current?current.intensity:65)+'"></label><button data-material-reset>Remove material</button>'+(b.textOnPath?'<p class="panel-note">Material fills require straight text. Remove the text path to use these effects.</p>':''));
      el.querySelector('[data-material-browse]').onclick=()=>{
        const targetDoc=app.document(),targetPage=app.page();
        const dialog=helpers.dialog('Text effects','<p class="panel-note">Choose a material. Words, font and size stay editable; use host Undo to restore the previous treatment.</p><div class="field-row"><label class="field">Search<input data-material-search type="search" placeholder="Glass, fur, chrome…"></label><label class="field">Category<select data-material-category><option value="">All materials</option>'+M.groups.map(name=>'<option>'+esc(name)+'</option>').join('')+'</select></label></div><div class="studio-material-grid" data-material-grid></div><p data-material-status role="status"></p>');
        dialog.classList.add('studio-material-dialog');
        function paint(){const q=dialog.querySelector('[data-material-search]').value.trim().toLowerCase(),category=dialog.querySelector('[data-material-category]').value,choices=M.presets.filter(p=>(!category||p.category===category)&&(!q||(p.label+' '+p.category).toLowerCase().includes(q)));
          dialog.querySelector('[data-material-grid]').innerHTML=choices.map(p=>'<button class="studio-material-card" data-material-id="'+p.id+'" aria-label="'+esc(p.label)+'" aria-pressed="'+(effect.id===p.id)+'"><span class="studio-material-sample" aria-hidden="true">'+M.wrap({fontSize:34,textMaterial:{id:p.id,depth:1}},'Aa')+'</span><span>'+esc(p.label)+'</span></button>').join('');dialog.querySelector('[data-material-status]').textContent=choices.length+' materials';
          dialog.querySelectorAll('[data-material-id]').forEach(button=>button.onclick=()=>{if(app.document()!==targetDoc||app.page()!==targetPage||!available(b)||first()!==b||b.textOnPath){dialog.querySelector('[data-material-status]').textContent='The text layer changed. Reopen Text effects.';return;}app.patch({textMaterial:{id:button.dataset.materialId,scale:140,depth:3,intensity:65}});dialog.close();});
        }
        dialog.querySelector('[data-material-search]').oninput=paint;dialog.querySelector('[data-material-category]').onchange=paint;paint();
      };
      ['color','scale','depth','intensity'].forEach(key=>{const input=el.querySelector('[data-material-'+key+']');input.disabled=!current;input.onchange=()=>{if(!available(b)||!current)return;const value=key==='color'?input.value:C.num(input.value,Number(input.min),Number(input.max));app.patch({textMaterial:Object.assign({},effect,{[key]:value})});};});
      el.querySelector('[data-material-reset]').disabled=!current;el.querySelector('[data-material-reset]').onclick=()=>app.patch({textMaterial:null});
      if(!available(b)||b.textOnPath)el.querySelectorAll('input,button').forEach(node=>node.disabled=true);
    }
    function render() {
      const b = first(); if (!b || b.type === 'group') return;
      const e = b.creativeEffects || {}, el = section('Creative effects', '<label class="field">Blend mode<select data-creative-blend>' + C.modes.map(mode=>'<option value="'+mode+'">'+mode+'</option>').join('') + '</select></label><div class="field-row">' + field('Skew X','skewX',b.skewX||0,-60,60) + field('Skew Y','skewY',b.skewY||0,-60,60) + '</div><div class="creative-mask-toolbar"><button data-flip="flipX">Flip horizontal</button><button data-flip="flipY">Flip vertical</button></div><label><input data-effect="shadow" type="checkbox"' + (e.shadow?' checked':'') + '> Soft shadow</label><div class="field-row">' + field('Offset X','x',e.x||0,-300,300) + field('Offset Y','y',e.y==null?12:e.y,-300,300) + '</div><div class="field-row">' + field('Softness','softness',e.softness==null?16:e.softness,0,150) + '<label class="field">Shadow color<input data-effect="color" type="color" value="'+C.color(e.color,'#000000').slice(0,7)+'"></label></div><label><input data-effect="glow" type="checkbox"'+(e.glow?' checked':'')+'> Glow</label><div class="field-row">'+field('Glow size','glowSize',e.glowSize||12,0,100)+'<label class="field">Glow color<input data-effect="glowColor" type="color" value="'+C.color(e.glowColor,'#ffffff').slice(0,7)+'"></label></div>'+field('Layer blur','blur',e.blur||0,0,100)+'<button data-clear-effects>Reset creative effects</button>');
      el.querySelector('[data-creative-blend]').value = b.blendMode || 'normal';
      el.querySelector('[data-creative-blend]').onchange = event => app.patch({blendMode:event.target.value});
      el.querySelectorAll('[data-creative]').forEach(input=>input.onchange=()=>{
        const key=input.dataset.creative, value=C.num(input.value,Number(input.min),Number(input.max));
        if (key==='skewX'||key==='skewY') app.patch({[key]:value}); else app.patch({creativeEffects:Object.assign({},b.creativeEffects,{[key]:value})});
      });
      el.querySelectorAll('[data-effect]').forEach(input=>input.onchange=()=>app.patch({creativeEffects:Object.assign({},b.creativeEffects,{[input.dataset.effect]:input.type==='checkbox'?input.checked:input.value})}));
      el.querySelectorAll('[data-flip]').forEach(button=>button.onclick=()=>app.patch({[button.dataset.flip]:!b[button.dataset.flip]}));
      el.querySelector('[data-clear-effects]').onclick=()=>app.patch({creativeEffects:{},skewX:0,skewY:0,flipX:false,flipY:false,blendMode:'normal'});
      if (!available(b)) el.querySelectorAll('input,select,button').forEach(node=>node.disabled=true);
      if (b.type==='image' && b.src) {
        quickActions(b);photoMatching(b);
        const mask = section('Layer mask', '<p class="panel-note">Control which parts of the photo are visible. Place copies above and below text for interwoven compositions.</p><button data-edit-mask>Edit brush / polygon mask</button><button data-text-mask-open>Image inside text</button><div class="creative-mask-toolbar"><button data-toggle-mask>'+(b.maskDisabled?'Enable mask':'Disable mask')+'</button><button data-clear-mask>Remove mask</button></div><button data-inplace-copy>Duplicate in place</button>');
        mask.querySelector('[data-edit-mask]').onclick=()=>maskEditor(b);
        mask.querySelector('[data-text-mask-open]').onclick=()=>textMask(b);
        mask.querySelector('[data-toggle-mask]').disabled=mask.querySelector('[data-clear-mask]').disabled=!b.layerMask&&!b.textMask;
        mask.querySelector('[data-toggle-mask]').onclick=()=>app.patch({maskDisabled:!b.maskDisabled});
        mask.querySelector('[data-clear-mask]').onclick=()=>app.patch({layerMask:null,textMask:null,maskDisabled:false});
        mask.querySelector('[data-inplace-copy]').onclick=()=>{ if(!available(b))return; const clone=StudioData.cloneBlock(b); clone.x=b.x;clone.y=b.y;clone.zIndex=StudioData.nextZIndex(app.page());clone.layerName=(b.layerName||'Photo')+' · copy';app.page().blocks.push(clone);app.select([clone.id]);app.commit(); };
        if(!available(b))mask.querySelectorAll('button').forEach(node=>node.disabled=true);
      }
      if(b.type === 'shape' && b.shapeKind !== 'line') {
        const gradient=b.gradientFill||{from:'#7253c9',to:'#f4a261',angle:135};
        const controls=section('Gradient fill','<label><input data-gradient-enable type="checkbox"'+(b.gradientFill?' checked':'')+'> Use gradient</label><div class="field-row"><label class="field">Start<input data-gradient-from type="color" value="'+C.color(gradient.from,'#7253c9')+'"></label><label class="field">End<input data-gradient-to type="color" value="'+C.color(gradient.to,'#f4a261')+'"></label></div><label class="field">Angle<input data-gradient-angle type="number" min="0" max="360" value="'+C.num(gradient.angle,0,360,135)+'"></label>');
        controls.querySelectorAll('input').forEach(input=>input.onchange=()=>app.patch({gradientFill:controls.querySelector('[data-gradient-enable]').checked?{from:controls.querySelector('[data-gradient-from]').value,to:controls.querySelector('[data-gradient-to]').value,angle:C.num(controls.querySelector('[data-gradient-angle]').value,0,360)}:null}));
        if(!available(b))controls.querySelectorAll('input').forEach(node=>node.disabled=true);
      }
      if(StudioFeatures.textTypes.has(b.type)) {
        textMaterials(b);
        const text=section('Text outline','<div class="field-row">'+field('Outline width','textStrokeWidth',b.textStrokeWidth||0,0,20)+'<label class="field">Outline color<input data-outline-color type="color" value="'+C.color(b.textStrokeColor,'#ffffff')+'"></label></div><button data-hollow-text>Outline only</button>');
        text.querySelector('input[data-creative]').onchange=event=>app.patch({textStrokeWidth:C.num(event.target.value,0,20)});
        text.querySelector('[data-outline-color]').onchange=event=>app.patch({textStrokeColor:event.target.value});
        text.querySelector('[data-hollow-text]').onclick=()=>app.patch({color:'transparent',textStrokeWidth:b.textStrokeWidth||2});
        if(!available(b))text.querySelectorAll('input,button').forEach(node=>node.disabled=true);
      }
    }
    return { render, selectSubject, maskEditor };
  }
  g.StudioCreative={mount};
})(window);
