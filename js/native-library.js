/* Bundled native layouts. Previews and insertion share the same geometry. */
'use strict';
const NativeLibrary = (() => {
  const packs = [
    { id:'moss', name:'Moss Studio', category:'Business', note:'Warm architecture & considered living', bg:'#f5f1e8', ink:'#233c2c', accent:'#d8df9d', family:'Georgia', headline:'Spaces to\nfeel at home.', sub:'Thoughtful interiors. Natural materials. A slower, more beautiful way to live.', cta:'Start a project', image:'images/templates/botanical.jpg' },
    { id:'form', name:'Form / Practice', category:'Portfolio', note:'Expressive editorial portfolio', bg:'#f3eee7', ink:'#24201e', accent:'#ed593b', family:'Georgia', headline:'Good design.\nLasting impact.', sub:'Independent design and art direction for people with something to say.', cta:'Work with us' },
    { id:'orbit', name:'Orbit Workspace', category:'SaaS', note:'Confident product launch', bg:'#101c37', ink:'#f5f6fc', accent:'#c8f580', family:'Inter, system-ui', headline:'Less busywork.\nMore momentum.', sub:'Bring your projects, people and ideas together. Make space for the work that matters.', cta:'Talk to our team' },
  ];
  let serial = 0;
  const clone = value => JSON.parse(JSON.stringify(value));
  function layout(id, width = 1440, section = 'all') {
    const p = packs.find(p => p.id === id);
    if (!p) throw new Error('Unknown layout');
    const mobile = width < 600, narrow = width < 1000;
    const pad = mobile ? 24 : narrow ? 40 : 88;
    const inner = width - 2 * pad, heroTop = mobile ? 156 : 154;
    const split = !narrow, copyWidth = split ? inner * .48 : inner;
    const heroEnd = split ? 800 : mobile ? 1020 : 1150;
    const nodes = [];
    let part = 'header';
    function node(type, label, x,y,w,h, props={}) {
      const n = {id:'lib-'+(serial++),type,label,x,y,width:w,height:h,fill:'transparent',opacity:100,rotation:0,visible:true,locked:false,borderWidth:0,borderRadius:0,...props,_librarySection:part};
      nodes.push(n);return n;
    }
    const rect = (label,x,y,w,h,fill,r=0) => node('rect',label,x,y,w,h,{fill,borderRadius:r});
    const text = (label,value,x,y,w,h,size=16,color=p.ink,family='Inter, system-ui',weight=400) => node('text',label,x,y,w,Math.max(h,size*1.5),{text:value,textWrap:true,fontSize:size,textColor:color,fontFamily:family,fontWeight:weight,lineHeight:1.35});
    const button = (label,value,x,y,w) => rect(label,x,y,w,52,p.accent, p.id==='orbit'?26:4) && text(label+' label',value,x+16,y+17,w-32,22,15,p.id==='form'?'#fff':p.id==='orbit'?'#17233e':p.ink,'Inter, system-ui',600);
    rect('Header background',0,0,width,mobile?112:88,p.bg);
    text('Brand',p.id==='moss'?'MOSS / STUDIO':p.id==='form'?'FORM / PRACTICE':'◉  orbit',pad,30,mobile?210:330,30,p.id==='orbit'?26:20,p.ink,'Inter, system-ui',600);
    const nav=p.id==='orbit'?['Product','Benefits','Contact']:['Work','Studio','Contact'];
    nav.forEach((label,i)=>text('Navigation '+i,label,mobile?pad+i*108:width-pad-310+i*108,mobile?76:36,100,24,14));
    part='hero';
    rect('Hero background',0,mobile?112:88,width,heroEnd-(mobile?112:88),p.bg);
    text('Eyebrow',p.id==='moss'?'INTERIORS, WITH INTENTION':p.id==='form'?'INDEPENDENT DESIGN STUDIO':'YOUR NEXT CHAPTER STARTS HERE',pad,heroTop,copyWidth,30,12,p.ink,'Inter, system-ui',600);
    const fs=mobile?(p.id==='orbit'?34:48):narrow?70:p.id==='orbit'?64:88;
    p.headline.split('\n').forEach((line,i)=>text(i?'Hero headline continuation':'Hero headline',line,pad,heroTop+54+i*fs*1.4,copyWidth,fs*1.5,fs,p.ink,p.family,p.id==='orbit'?600:400));
    const sy=heroTop+54+fs*2.8+22;
    text('Hero description',p.sub,pad,sy,Math.min(copyWidth,465),mobile?92:76,mobile?17:19);
    button('Primary action',p.cta,pad,sy+(mobile?114:100),210);
    const ix=split?pad+inner*.55:pad, iy=split?152:sy+(mobile?198:204), iw=split?inner*.45:inner, ih=split?550:mobile?(p.id==='orbit'?470:290):470;
    if(p.image) node('image','Sunlit botanical interior',ix,iy,iw,ih,{src:p.image,imageFit:'cover',borderRadius:split?iw/2:12});
    else if(p.id==='form') {
      rect('Artwork coral canvas',ix,iy,iw,ih,p.accent);
      node('ellipse','Artwork dark circle',ix+iw*.13,iy+ih*.12,iw*.74,iw*.74,{fill:p.ink});
      rect('Artwork cream stripe',ix+iw*.41,iy+ih*.06,iw*.18,ih*.88,'#f3eee7');
      text('Artwork caption','01 / A DIFFERENT PERSPECTIVE',ix+24,iy+ih-42,iw-48,22,12,'#fff');
    } else {
      rect('Product board',ix,iy,iw,ih,'#f5f6fc',18);
      text('Board heading','This week, in focus',ix+24,iy+28,iw-48,32,24,'#17233e','Inter, system-ui',600);
      const cw=(iw-64)/2;
      [['24','Projects shipped'],['98%','Team confidence']].forEach((a,i)=>{
        const xx=ix+24+i*(cw+16);
        rect('Metric card '+i,xx,iy+92,cw,116,i?'#e4ebfb':'#d8f3ad',12);
        text('Metric value '+i,a[0],xx+16,iy+108,cw-32,44,36,'#17233e','Inter, system-ui',600);
        text('Metric caption '+i,a[1],xx+16,iy+166,cw-32,28,12,'#17233e');
      });
      [0,1,2].forEach(i=>{
        const yy=iy+236+i*66;
        rect('Task row '+i,ix+24,yy,iw-48,50,'#e9edf5',8);
        node('ellipse','Task indicator '+i,ix+38,yy+16,18,18,{fill:i===2?'#c8f580':'#4768ec'});
        text('Task name '+i,['Launch the next idea','Build something together','Celebrate the small wins'][i],ix+68,yy+16,iw-110,22,mobile?12:14,'#17233e');
      });
    }
    // Content-driven section height keeps stacked media clear of the next section.
    const featureTop=mobile?iy+ih+64:Math.max(heroEnd,iy+ih+64);
    const heroBackground=nodes.find(n=>n.label==='Hero background');heroBackground.height=featureTop-heroBackground.y;
    part='features';
    rect('Features background',0,featureTop,width,mobile?950:480,p.id==='orbit'?'#f5f6fc':'#fffdf8');
    const dark='#242b25';
    text('Features eyebrow','A LITTLE MORE POSSIBILITY',pad,featureTop+48,inner,22,12,dark,'Inter, system-ui',600);
    text('Features heading',p.id==='moss'?'Made for the way you live.':p.id==='form'?'Ideas, beautifully realised.':'Everything moves together.',pad,featureTop+90,inner,mobile?90:60,mobile?32:42,dark,p.family,500);
    const titles=p.id==='moss'?['Natural by design','Considered in every detail','Room to be yourself']:p.id==='form'?['Brand strategy','Visual identities','Digital experiences']:['A clear shared direction','Less switching, more doing','Progress you can feel'];
    const descriptions=p.id==='moss'?['Honest materials and warm textures, chosen to age beautifully.','From the first sketch to the last finishing touch, a thoughtful process.','Spaces that reflect your story and make everyday life feel better.']:p.id==='form'?['Find your point of view and give it a voice worth listening to.','Distinctive systems built to move confidently across every touchpoint.','Intuitive websites that connect your story with your audience.']:['Keep priorities visible and give every idea a place to grow.','Bring conversations and decisions into the flow of your work.','See what is moving forward and celebrate every milestone.'];
    const cardW=mobile?inner:(inner-48)/3;
    titles.forEach((title,i)=>{
      const xx=mobile?pad:pad+i*(cardW+24), yy=featureTop+(mobile?214+i*210:206);
      text('Feature number '+i,'0'+(i+1),xx,yy,cardW,24,13,dark);
      text('Feature title '+i,title,xx,yy+38,cardW,74,mobile?23:24,dark,p.family,600);
      text('Feature description '+i,descriptions[i],xx,yy+125,cardW,85,15,dark);
    });
    part='footer';
    const fy=featureTop+(mobile?950:480);
    const footerHeight=mobile?940:600;
    rect('Footer background',0,fy,width,footerHeight,p.id==='orbit'?'#c8f580':p.ink);
    const fc=p.id==='orbit'?'#17233e':'#f5f1e8';
    const leftWidth=mobile?inner:inner*.4;
    text('Footer invitation',p.id==='moss'?'Let’s make room for something good.':p.id==='form'?'Have something in mind?':'Your next great idea starts here.',pad,fy+44,leftWidth,mobile?100:150,mobile?30:40,fc,p.family,500);
    text('Contact description',p.id==='orbit'?'Tell us about your team and we’ll help you get started.':'Tell us a little about your project. We’d love to hear from you.',pad,fy+(mobile?170:230),leftWidth,90,17,fc);
    const fx=mobile?pad:pad+inner*.5, formY=fy+(mobile?300:48),fw=mobile?inner:inner*.5;
    const owner=p.id+'-contact';
    node('form-container','Contact form',fx,formY,fw,500,{formName:owner,formDestination:'project',formMethod:'post',formSubmitMode:'inline',nativeValidation:true,formSuccessMessage:'Thanks! Your message has been received.',formErrorMessage:'Your message could not be sent. Please try again.',fill:'transparent',padding:0});
    const control={formRef:owner,fill:'#fff',color:'#17233e',textColor:'#17233e',fontSize:16,borderColor:'#c4cbd2',borderWidth:1,cornerRadius:6,borderRadius:6};
    node('form-input','Your name',fx+12,formY+12,fw-24,76,{...control,name:'name',fieldLabel:'Your name',showFieldLabel:true,required:true,inputType:'text',autocomplete:'name',maxLength:100});
    node('form-input','Email address',fx+12,formY+108,fw-24,76,{...control,name:'email',fieldLabel:'Email address',showFieldLabel:true,required:true,inputType:'email',autocomplete:'email',maxLength:254});
    node('form-textarea','Your message',fx+12,formY+204,fw-24,144,{...control,name:'message',fieldLabel:'Your message',showFieldLabel:true,required:true,rows:4,maxLength:5000});
    node('form-button','Send message',fx+12,formY+380,180,52,{...control,buttonType:'submit',fill:p.id==='orbit'?'#17233e':p.accent,color:p.id==='form'?'#fff':p.id==='orbit'?'#fff':p.ink});
    const byLabel=label=>nodes.find(n=>n.label===label);
    function wire(label,target){const from=byLabel(label),to=byLabel(target);if(from&&to)from.link='#'+(to.type==='form-container'?to.formName:'more-'+to.id);}
    wire('Brand','Header background');
    wire('Navigation 0',p.id==='orbit'?'Product board':p.id==='form'?'Artwork coral canvas':'Sunlit botanical interior');
    wire('Navigation 1','Features background');wire('Navigation 2','Contact form');
    wire('Primary action','Contact form');wire('Primary action label','Contact form');
    let result=nodes;
    if(section!=='all') {
      result=nodes.filter(n=>n._librarySection===section);
      const top=Math.min(...result.map(n=>n.y));
      result.forEach(n=>n.y-=top);
    }
    return {nodes:result,height:Math.max(...result.map(n=>n.y+n.height)),width};
  }
  function build(id, section='all', width=1440) {
    serial=0;
    const base=layout(id,width,section);
    for(const [bp,w] of [['tablet',768],['mobile',390]]) {
      serial=0;const device=layout(id,w,section);
      base.nodes.forEach(n=>{
        const other=device.nodes.find(c=>c.label===n.label);
        // Hidden desktop navigation retains its identity when editing on mobile.
        n.responsive ||= {};
        n.responsive[bp]=other?{x:other.x,y:other.y,width:other.width,height:other.height,fontSize:other.fontSize,borderRadius:other.borderRadius,visible:true}:{visible:false};
      });
    }
    return base;
  }
  async function imageData(src) {
    const res=await fetch(src);if(!res.ok)throw new Error('Bundled image could not load.');
    const raw=await res.blob();const blob=raw.type.startsWith('image/')?raw:new Blob([raw],{type:'image/jpeg'});
    return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);});
  }
  async function insert(id,section='all') {
    if(State.get('rawPageHtml'))throw new Error('Open a native canvas page to insert these editable layers.');
    if(State.getActiveFrameEdit?.())State.exitGroupEdit();
    const bp=CanvasFeatures.getActiveBreakpointId();
    const width=bp==='desktop'?State.get('frameWidth'):(State.get('desktopFrameSize')?.width||1440);
    const draft=build(id,section,width);
    const images=new Map();
    for(const n of draft.nodes)if(n.src){if(!images.has(n.src))images.set(n.src,await imageData(n.src));n.src=images.get(n.src);}
    const existing=State.getLayerOrder().map(id=>State.getElement(id)).filter(Boolean);
    const offsets={};
    for(const device of ['desktop','tablet','mobile'])offsets[device]=existing.length?Math.max(...existing.map(n=>{const d=device==='desktop'?n:{...n,...n.responsive?.[device]};return (+d.y||0)+(+d.height||0); }))+48:0;
    const suffix='-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);
    const insertedIds=new Set(draft.nodes.map(n=>n.id)),formNames=new Set(draft.nodes.filter(n=>n.formName).map(n=>n.formName));
    draft.nodes.forEach(n=>{
      if(n.link?.startsWith('#more-')){const target=n.link.slice(6);if(insertedIds.has(target))n.link+=suffix;else delete n.link;}
      else if(n.link?.startsWith('#')){if(formNames.has(n.link.slice(1)))n.link+=suffix;else delete n.link;}
      if(n.formName)n.formName+=suffix;if(n.formRef)n.formRef+=suffix;
    });
    draft.nodes.forEach(n=>{n.id+=suffix;n.y+=offsets.desktop;for(const device of ['tablet','mobile'])if(n.responsive[device].visible)n.responsive[device].y+=offsets[device];delete n._librarySection;});
    State.pushHistory();
    State.runWithoutHistory(()=>{
      State.addElements(draft.nodes);
      const height=draft.height+offsets.desktop;
      if(bp==='desktop')State.set('frameHeight',existing.length?Math.max(State.get('frameHeight'),height):height);
      State.set('desktopFrameSize',{width,height:existing.length?Math.max(State.get('desktopFrameSize')?.height||900,height):height});
      State.selectElement(null);
    });
    CanvasFeatures.invalidateAutoLayout();CanvasFeatures.setActiveBreakpoint(bp,{silent:true});Canvas.renderAll();
    Panel.rebuildLayers?.();State.markDirty();UI.showToast('Editable '+(section==='all'?'layout':'section')+' added. Undo restores your canvas.');
    return draft.nodes;
  }
  function preview(id,width=1440,section='all') {
    return renderPreview(layout(id,width,section));
  }
  function renderPreview(data){
    const width=data.width,scene=document.createElement('div');
    scene.className='native-library-scene';scene.style.cssText=`position:relative;width:${width}px;height:${data.height}px;background:white;overflow:hidden;transform-origin:top left;`;
    for(const n of data.nodes){
      const el=document.createElement(n.type==='image'?'img':'div');
      el.style.cssText=`position:absolute;left:${n.x}px;top:${n.y}px;width:${n.width}px;height:${n.height}px;box-sizing:border-box;background:${n.fill};border-radius:${n.type==='ellipse'?'50%':n.borderRadius+'px'};overflow:hidden;`;
      if(n.type.startsWith('form-')&&n.type!=='form-container'){el.textContent=n.type==='form-button'?n.label:(n.fieldLabel||n.label)+(n.required?' *':'');Object.assign(el.style,{padding:'12px',font:'16px system-ui',color:n.color||'#17233e',border:'1px solid #c4cbd2'});}
      if(n.type==='text'){el.textContent=n.text;Object.assign(el.style,{whiteSpace:'pre-wrap',fontFamily:n.fontFamily,fontSize:n.fontSize+'px',lineHeight:String(n.lineHeight),fontWeight:n.fontWeight,color:n.textColor});}
      if(n.src){el.src=n.src;el.alt=n.label;el.style.objectFit='cover';}
      scene.appendChild(el);
    }
    return {scene,height:data.height};
  }
  async function apply(doc) {
    if(doc?.moreNativeTemplate !== 1 || !doc.elements || !Array.isArray(doc.layerOrder))throw new Error('Invalid native template.');
    if(State.getActiveFrameEdit?.())State.exitGroupEdit();
    State.pushHistory();
    State.runWithoutHistory(()=>{
      State.clearCanvasSilent();
      State.set('rawPageHtml',null);State.set('rawPageHtmlDirty',false);State.set('htmlResponsive',{});
      State.set('moreTemplate',null);State.set('templateBundlePages',null);State.set('templateNavigation',[]);
      State.set('elements',clone(doc.elements));State.set('layerOrder',doc.layerOrder.slice());
      State.set('desktopFrameSize',{width:doc.frameWidth,height:doc.frameHeight});
      State.set('frameWidth',doc.frameWidth);State.set('frameHeight',doc.frameHeight);
      const page=State.getActivePage?.();if(page){page.rawPageHtml=null;page.rawPageHtmlDirty=false;page.htmlResponsive={};}
      State.selectElement(null);
    });
    CanvasFeatures.invalidateAutoLayout();CanvasFeatures.setActiveBreakpoint('desktop',{silent:true});Canvas.renderAll();Panel.rebuildLayers?.();State.markDirty();
    UI.showToast('Template placed on canvas. Every layer is editable.');
  }
  function mount(container,compact=false) {
    if(!container||container.querySelector('[data-native-library]'))return;
    const section=document.createElement('section');section.dataset.nativeLibrary='';section.className='comp-section';section.style.cssText='padding:12px;border-bottom:1px solid var(--border);';
    const heading=document.createElement('h3');heading.textContent='Designed sections';heading.style.cssText='font:600 13px system-ui;margin:0 0 6px;color:var(--text-primary)';
    const note=document.createElement('p');note.textContent='Insert a header, hero, features or footer.';note.style.cssText='font:11px/1.5 system-ui;color:var(--text-secondary);margin:0 0 12px';section.append(heading,note);
    packs.forEach(p=>{
      const card=document.createElement('button');card.type='button';card.dataset.nativePack=p.id;card.className='comp-card';card.style.cssText='display:block;width:100%;text-align:left;border:1px solid var(--border);border-radius:10px;overflow:hidden;background:var(--surface);padding:0;margin:0 0 12px;color:var(--text-primary);cursor:pointer;';
      const thumb=document.createElement('div');thumb.style.cssText='height:150px;overflow:hidden;pointer-events:none;background:'+p.bg;
      const v=preview(p.id);v.scene.style.transform='scale(.18)';thumb.appendChild(v.scene);new ResizeObserver(entries=>{const w=entries[0].contentRect.width;if(w)v.scene.style.transform=`scale(${w/1440})`;}).observe(thumb);
      const caption=document.createElement('div');caption.style.cssText='padding:10px;font:12px/1.5 system-ui';const title=document.createElement('strong');title.textContent=p.name;const desc=document.createElement('div');desc.textContent=p.note;desc.style.cssText='font-size:10px;color:var(--text-secondary)';caption.append(title,desc);card.append(thumb,caption);card.onclick=()=>insert(p.id,'hero').catch(e=>UI.showToast(e.message));section.appendChild(card);
      const actions=document.createElement('div');actions.style.cssText='display:flex;flex-wrap:wrap;gap:4px;margin:-6px 0 14px';
      for(const part of ['header','hero','features','footer']){const b=document.createElement('button');b.type='button';b.textContent=part;b.dataset.nativeSection=part;b.style.cssText='font:11px system-ui;border:1px solid var(--border);border-radius:5px;background:var(--surface);color:var(--text-primary);padding:5px;cursor:pointer';b.onclick=()=>insert(p.id,part).catch(e=>UI.showToast(e.message));actions.appendChild(b);}section.appendChild(actions);
    });
    container.prepend(section);
  }
  return {packs:clone(packs),build,insert,apply,mount,preview,previewDocument:doc=>renderPreview({width:doc.frameWidth,height:doc.frameHeight,nodes:doc.layerOrder.map(id=>doc.elements[id])})};
})();
if(typeof module !== 'undefined' && module.exports)module.exports=NativeLibrary;
if(typeof window !== 'undefined')window.NativeLibrary=NativeLibrary;
