/* Linked native sections and stable page routes for complete websites. */
'use strict';
const SitePages = (() => {
  const copy=value=>JSON.parse(JSON.stringify(value));
  const uid=prefix=>prefix+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
  let busy=false,lastPage=null,baseline=new Map();
  const pages=()=>State.get('pages')||[];
  function routes(){
    const home=pages().find(p=>p.siteHome),used=new Set(home?['home']:[]);
    return pages().filter(page=>!page.cmsTemplate).map((page,index)=>{
      const base=String(page.slug||page.name||'page-'+(index+1)).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'page';
      let slug=page.id===home?.id?'home':base,n=2;
      while(page.id!==home?.id&&used.has(slug==='index'?'home':slug))slug=base+'-'+n++;
      used.add(slug==='index'?'home':slug);
      return {id:page.id,name:page.name,slug,href:['home','index'].includes(slug)?'index.html':slug+'.html'};
    });
  }
  function uniqueSlug(value){
    const used=new Set(routes().map(p=>p.slug)),base=String(value||'page').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'page';
    let slug=base,n=2;while(used.has(slug)||(['home','index'].includes(slug)&&[...used].some(s=>['home','index'].includes(s))))slug=base+'-'+n++;return slug;
  }
  function usesDocumentHistory(){return pages().some(p=>p.siteProjectId)||(State.get('contentCollections')||[]).length>0;}
  function captureHistory(opts={},live){
    if(!opts.sitePages&&!usesDocumentHistory())return {};
    const active=State.getActivePageId();
    return {sitePagesSnapshot:true,contentCollections:State.get('contentCollections')||[],pages:pages().map(({_history,...page})=>page.id===active?{...page,elements:live?.elements||State.peekElements(),layerOrder:live?.order||State.getLayerOrder(),frameWidth:State.get('frameWidth'),frameHeight:State.get('frameHeight'),desktopFrameSize:State.get('desktopFrameSize'),rawPageHtml:State.get('rawPageHtml')}:page)};
  }
  function restoreHistory(){resetBaseline();}
  function resetBaseline(){lastPage=State.getActivePageId();baseline=new Map(Object.values(State.peekElements()).filter(n=>n.siteSection&&!n._groupChild).map(n=>[n.id,copy(n)]));}
  function nodeMap(page){return page.id===State.getActivePageId()?State.peekElements():page.elements||{};}
  const sameSection=(a,b)=>a?.owner===b?.owner&&a?.kind===b?.kind;
  function offsets(nodes){
    const out={};for(const bp of ['desktop','tablet','mobile'])out[bp]=Math.min(...nodes.map(n=>+(bp==='desktop'?n.y:n.responsive?.[bp]?.y??n.y)||0));return out;
  }
  function remap(source,target,sourceNodes,targetNodes){
    const result=copy(source),ids=new Map(),names=new Map();
    sourceNodes.forEach(n=>{const other=targetNodes.find(t=>t.siteSection?.key===n.siteSection?.key&&sameSection(t.siteSection,n.siteSection));if(other){ids.set(n.id,other.id);if(n.formName&&other.formName)names.set(n.formName,other.formName);}});
    ids.set(source.id,target.id);if(source.formName)names.set(source.formName,target.formName||uid(source.formName));
    function allocate(node,previous){
      if(node!==result){const old=node.id;node.id=previous?.id||uid('site-layer');ids.set(old,node.id);}
      (node.children||[]).forEach((child,i)=>allocate(child,previous?.children?.[i]));
    }
    allocate(result,target);
    function refs(node){
      if(node.link?.startsWith('#more-')){const mapped=ids.get(node.link.slice(6));if(mapped)node.link='#more-'+mapped;}
      else if(node.link?.startsWith('#')&&names.has(node.link.slice(1)))node.link='#'+names.get(node.link.slice(1));
      if(node.formName)node.formName=names.get(node.formName)||node.formName;
      if(node.formRef)node.formRef=names.get(node.formRef)||node.formRef;
      (node.children||[]).forEach(refs);
    }
    refs(result);
    const from=source.siteSection.offsets,to=target.siteSection.offsets;
    result.id=target.id;result.siteSection=copy(target.siteSection);
    result.y=source.y-from.desktop+to.desktop;
    for(const bp of ['tablet','mobile'])if(result.responsive?.[bp]?.y!=null)result.responsive[bp].y=result.responsive[bp].y-from[bp]+to[bp];
    return result;
  }
  function sync(){
    if(busy||State.getActiveFrameEdit?.())return;
    if(lastPage!==State.getActivePageId()){resetBaseline();return;}
    const live=State.peekElements(),sourceNodes=Object.values(live).filter(n=>n.siteSection&&!n._groupChild);
    if(!sourceNodes.length&&!baseline.size)return;
    busy=true;let changed=false;
    try{
      // A duplicated linked layer becomes a new member instead of sharing its sibling's key.
      const keys=new Set();for(const n of sourceNodes){const key=n.siteSection.owner+':'+n.siteSection.kind+':'+n.siteSection.key;if(keys.has(key))n.siteSection.key=uid('member');keys.add(key);}
      for(const source of sourceNodes){
        if(JSON.stringify(source)===JSON.stringify(baseline.get(source.id)))continue;
        for(const page of pages()){
          if(page.id===State.getActivePageId())continue;
          const targets=Object.values(page.elements||{}),group=targets.filter(n=>sameSection(n.siteSection,source.siteSection));if(!group.length)continue;
          let target=group.find(n=>n.siteSection.key===source.siteSection.key);
          if(!target){target={id:uid('site-layer'),siteSection:{...copy(source.siteSection),offsets:copy(group[0].siteSection.offsets)}};page.layerOrder.push(target.id);}
          page.elements[target.id]=remap(source,target,sourceNodes,targets);changed=true;
        }
      }
      for(const [id,old] of baseline)if(!live[id])for(const page of pages()){
        if(page.id===State.getActivePageId())continue;
        for(const node of Object.values(page.elements||{}))if(sameSection(node.siteSection,old.siteSection)&&node.siteSection.key===old.siteSection.key){delete page.elements[node.id];page.layerOrder=page.layerOrder.filter(id=>id!==node.id);changed=true;}
      }
      resetBaseline();
      if(changed)State.markDirty();
    }finally{busy=false;}
  }
  function refresh(){CanvasFeatures.invalidateAutoLayout();Canvas.renderAll();Pages.render();Panel.rebuildLayers?.();State.markDirty();}
  function navigate(pageId){
    const page=pages().find(p=>p.id===pageId);if(!page)return false;
    const bp=CanvasFeatures.getActiveBreakpointId();State.switchPage(pageId);
    CanvasFeatures.setActiveBreakpoint(bp,{silent:true});refresh();CanvasPreview.syncNow();return true;
  }
  function setPageLink(pageId){
    if(pageId&&!pages().some(p=>p.id===pageId))throw Error('Choose an existing page.');
    const selected=State.getSelectedIds().map(id=>State.getElement(id)).filter(n=>n&&!n._groupChild&&!n.type.startsWith('form-'));
    if(!selected.length)throw Error('Select text, a shape or an image to link.');
    State.pushHistory();State.runWithoutHistory(()=>selected.forEach(n=>State.updateElement(n.id,{pageTargetId:pageId||null,link:null})));refresh();
  }
  function shareSelection(kind){
    if(State.get('rawPageHtml'))throw Error('Shared sections need a native canvas page.');
    const nodes=State.getSelectedIds().map(id=>State.getElement(id)).filter(n=>n&&!n._groupChild);if(!nodes.length)throw Error('Select the layers for your '+kind+'.');
    if(nodes.some(n=>n.siteSection))throw Error('Detach this section before sharing it again.');
    State.pushHistory({sitePages:true});
    const owner=pages().find(p=>p.siteProjectId)?.siteProjectId||uid('website'),origin=offsets(nodes);
    busy=true;
    try{nodes.forEach(n=>n.siteSection={owner,kind,key:uid('member'),offsets:origin});const active=State.getActivePage();if(active)active.siteProjectId=owner;State.notifyElements();resetBaseline();refresh();}finally{busy=false;}
    UI.showToast('Shared '+kind+' saved. Use it on another page.');
  }
  function useSection(kind){
    const active=State.getActivePage();if(!active||State.get('rawPageHtml'))throw Error('Choose a native canvas page.');
    const existing=Object.values(State.peekElements()),previous=new Map(existing.map(n=>[n.id,copy(n)]));if(existing.some(n=>n.siteSection?.kind===kind))throw Error('This page already has a shared '+kind+'.');
    const sourcePage=pages().find(p=>Object.values(nodeMap(p)).some(n=>n.siteSection?.kind===kind));if(!sourcePage)throw Error('Share a '+kind+' first.');
    const source=Object.values(nodeMap(sourcePage)).filter(n=>n.siteSection?.kind===kind),origin=source[0].siteSection.offsets,targetOffsets={};
    State.pushHistory({sitePages:true});busy=true;
    try{
      for(const bp of ['desktop','tablet','mobile']){
        const bottom=Math.max(0,...existing.map(n=>{const v=bp==='desktop'?n:{...n,...n.responsive?.[bp]};return (+v.y||0)+(+v.height||0);}));
        targetOffsets[bp]=kind==='header'?0:bottom+48;
        if(kind==='header'){
          const h=Math.max(...source.map(n=>{const v=bp==='desktop'?n:{...n,...n.responsive?.[bp]};return v.y+v.height-origin[bp];}))+32;
          existing.forEach(n=>{if(bp==='desktop')n.y+=h;else{n.responsive||={};n.responsive[bp]={...n.responsive[bp],y:(previous.get(n.id).responsive?.[bp]?.y??previous.get(n.id).y)+h};}});
        }
      }
      const skeleton=source.map(n=>({id:uid('site-layer'),siteSection:{...copy(n.siteSection),offsets:targetOffsets},...(n.formName?{formName:uid('contact')}:{})}));
      const additions=source.map((n,i)=>remap(n,skeleton[i],source,skeleton));
      State.runWithoutHistory(()=>State.addElements(additions));active.siteProjectId=source[0].siteSection.owner;
      if(kind==='header')State.set('layerOrder',[...additions.map(n=>n.id),...State.getLayerOrder().filter(id=>!additions.some(n=>n.id===id))]);
      const height=Math.max(...Object.values(State.peekElements()).map(n=>n.y+n.height))+32;State.set('desktopFrameSize',{width:State.get('desktopFrameSize')?.width||1440,height});if(CanvasFeatures.getActiveBreakpointId()==='desktop')State.set('frameHeight',height);
      resetBaseline();refresh();
    }finally{busy=false;}
  }
  function detach(){
    const selected=State.getSelectedIds().map(id=>State.getElement(id)).filter(n=>n?.siteSection);if(!selected.length)throw Error('Select a shared header or footer layer.');
    State.pushHistory({sitePages:true});busy=true;
    try{const groups=selected.map(n=>n.siteSection);for(const n of Object.values(State.peekElements()))if(groups.some(g=>sameSection(g,n.siteSection)))delete n.siteSection;resetBaseline();State.notifyElements();refresh();}finally{busy=false;}
    UI.showToast('This page’s section is now independent.');
  }
  async function createSite(packId,options={}){
    if(pages().some(p=>p.siteProjectId))throw Error('This project already has a website. Add a page or reuse a shared section.');
    if(State.getActiveFrameEdit?.())State.exitGroupEdit();
    const pack=NativeLibrary.packs.find(p=>p.id===packId);if(!pack)throw Error('Choose a website style.');
    const draft=NativeLibrary.build(packId),images=new Map();
    for(const n of draft.nodes)if(n.src){const response=await fetch(n.src,{signal:options.signal});if(!response.ok)throw Error('The bundled image could not load.');const blob=await response.blob();images.set(n.src,await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);}));}
    if(options.signal?.aborted)throw new Error('Website creation cancelled.');
    State._flushActivePage();State.pushHistory({sitePages:true});busy=true;
    try{
      const owner=uid('website'),specs=[['Home','home'],['About','about'],['Services','services'],['Contact','contact']];
      const records=specs.map(([name,slug])=>{const p=State.addPage(name);p.slug=slug;p.siteProjectId=owner;p.siteHome=slug==='home';return p;});
      for(const [index,page] of records.entries()){
        let base=copy(draft.nodes);
        if(index===3){base=base.filter(n=>n._librarySection!=='features');for(const n of base)if(n._librarySection==='footer'){n.y-=480;for(const bp of ['tablet','mobile'])n.responsive[bp].y-=bp==='mobile'?950:480;}}
        const suffix='-'+page.id,ids=new Map(base.map(n=>[n.id,n.id+suffix])),names=new Map(base.filter(n=>n.formName).map(n=>[n.formName,n.formName+suffix]));
        const header=base.filter(n=>n._librarySection==='header'),footer=base.filter(n=>n._librarySection==='footer'),headerOffsets=offsets(header),footerOffsets=offsets(footer);
        for(const n of base){
          n.id=ids.get(n.id);if(n.src)n.src=images.get(n.src);
          if(n.link?.startsWith('#more-'))n.link='#more-'+ids.get(n.link.slice(6));else if(n.link?.startsWith('#')&&names.has(n.link.slice(1)))n.link='#'+names.get(n.link.slice(1));
          if(n.formName)n.formName=names.get(n.formName);if(n.formRef)n.formRef=names.get(n.formRef);
          if(['header','footer'].includes(n._librarySection))n.siteSection={owner,kind:n._librarySection,key:n.label,offsets:n._librarySection==='header'?headerOffsets:footerOffsets};
          delete n._librarySection;
        }
        const byLabel=label=>base.find(n=>n.label===label);
        const nav=[['Brand',records[0].id],['Navigation 0',records[1].id],['Navigation 1',records[2].id],['Navigation 2',records[3].id]];
        nav.forEach(([label,target])=>{const n=byLabel(label);n.pageTargetId=target;delete n.link;});
        ['About','Services','Contact'].forEach((text,i)=>byLabel('Navigation '+i).text=text);
        if(index){const titles={about:['Our story.','Our purpose.'],services:['Good work.','Clear results.'],contact:['Say hello.','Let’s begin.']};const lines=titles[page.slug];byLabel('Hero headline').text=lines[0];byLabel('Hero headline continuation').text=lines[1];byLabel('Hero description').text=index===1?'Meet the people and principles behind our work.':index===2?'Thoughtful services that bring your next project to life.':'Tell us about your next project using the form below.';}
        if(index===1){['People first','A thoughtful process','Built on trust'].forEach((title,i)=>byLabel('Feature title '+i).text=title);['We listen carefully and shape our work around the people who use it.','Clear steps and open conversations, from the first idea to the final detail.','Lasting relationships built through care, consistency and honest work.'].forEach((text,i)=>byLabel('Feature description '+i).text=text);byLabel('Features heading').text='The principles behind our work.';}
        // Every page retains independent editable body content and responsive geometry.
        page.elements=Object.fromEntries(base.map(n=>[n.id,n]));page.layerOrder=base.map(n=>n.id);page.frameWidth=1440;page.frameHeight=draft.height-(index===3?480:0);page.desktopFrameSize={width:1440,height:page.frameHeight};page.rawPageHtml=null;
      }
      const first=records[0];State.set('activePageId',first.id);State.set('elements',copy(first.elements));State.set('layerOrder',first.layerOrder.slice());State.set('frameWidth',1440);State.set('frameHeight',first.frameHeight);State.set('desktopFrameSize',copy(first.desktopFrameSize));State.set('rawPageHtml',null);State.set('rawPageHtmlDirty',false);State.selectElement(null);
      resetBaseline();CanvasFeatures.setActiveBreakpoint('desktop',{silent:true});refresh();return records;
    }finally{busy=false;}
  }
  function setHome(){
    const active=State.getActivePage();if(!active)return;
    if(active.cmsTemplate)throw Error('Choose a normal page or an item page as the homepage. Detail designs are not published.');
    State.pushHistory({sitePages:true});for(const page of pages())page.siteHome=page.id===active.id;
    State.set('pages',pages().slice());refresh();UI.showToast('This page is the website homepage (index.html).');
  }
  function openBuilder(){
    document.getElementById('website-builder')?.remove();const dialog=document.createElement('dialog');dialog.id='website-builder';dialog.style.cssText='max-width:480px;border:1px solid #ddd;border-radius:14px;padding:24px;background:var(--surface);color:var(--text-primary)';
    dialog.innerHTML='<h2 style="font:600 22px system-ui">Build a complete website</h2><p style="font:14px/1.6 system-ui">Adds Home, About, Services and Contact pages with a linked header and footer. Existing pages stay in this project.</p><label>Website style <select id="website-style"></select></label><p role="status"></p><div style="display:flex;gap:10px;margin-top:20px"><button id="website-create">Create linked pages</button><button id="website-cancel">Cancel</button></div>';
    for(const p of NativeLibrary.packs){const option=document.createElement('option');option.value=p.id;option.textContent=p.name;dialog.querySelector('select').appendChild(option);}
    const controller=new AbortController();
    dialog.querySelector('#website-cancel').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{controller.abort();dialog.remove();});
    dialog.querySelector('select').style.cssText='display:block;width:100%;padding:10px;margin-top:8px;border:1px solid #d9d1e5;border-radius:7px;background:var(--surface);color:var(--text-primary)';
    dialog.querySelector('#website-create').style.cssText='padding:10px 16px;border:0;border-radius:7px;background:#7350b6;color:white;font:600 13px system-ui;cursor:pointer';
    dialog.querySelector('#website-cancel').style.cssText='padding:10px 16px;border:1px solid #d9d1e5;border-radius:7px;background:var(--surface);color:var(--text-primary);cursor:pointer';
    dialog.querySelector('#website-create').onclick=async()=>{const b=dialog.querySelector('#website-create');b.disabled=true;try{await createSite(dialog.querySelector('select').value,{signal:controller.signal});dialog.close();UI.showToast('Four linked pages created. Edit a shared header or footer on any page.');}catch(e){if(dialog.open)dialog.querySelector('[role=status]').textContent=e.message;b.disabled=false;}};
    document.body.appendChild(dialog);dialog.showModal();
  }
  function renderTools(){
    const panel=document.getElementById('panel-pages');if(!panel)return;
    let tools=document.getElementById('website-tools');if(!tools){tools=document.createElement('details');tools.id='website-tools';tools.style.cssText='padding:12px;border-top:1px solid var(--border);font:12px/1.5 system-ui;flex-shrink:0;max-height:65%;overflow:auto';tools.innerHTML='<summary style="cursor:pointer;font-weight:600">Website tools</summary><p style="font-size:11px">Shared header and footer edits update linked pages. Detach a section to change only this page.</p><div data-actions style="display:grid;gap:6px;margin-top:10px"></div><label style="display:block;margin-top:12px">Link selected layer to page<select id="website-link-target" style="width:100%"></select></label><button id="website-link-apply" style="margin-top:6px">Apply page link</button><p role="status" style="font-size:11px"></p>';panel.appendChild(tools);
      const actions=[['Build website',openBuilder],['Publish website',()=>window.SitePublishing.open()],['Manage content',()=>window.SiteContent.open()],['Set this page as homepage',setHome],['Share selection as header',()=>shareSelection('header')],['Share selection as footer',()=>shareSelection('footer')],['Use shared header on this page',()=>useSection('header')],['Use shared footer on this page',()=>useSection('footer')],['Detach selected shared section',detach],['Export complete website',()=>ExportZip.downloadZip('html',{scope:'full',flatRoot:true,includeJS:true})]];
      for(const [label,action] of actions){const b=document.createElement('button');b.textContent=label;b.type='button';b.style.cssText='padding:8px;text-align:left;border:1px solid var(--border);border-radius:6px;background:var(--surface);color:var(--text-primary);cursor:pointer';b.onclick=()=>{try{action();}catch(e){tools.querySelector('[role=status]').textContent=e.message;}};tools.querySelector('[data-actions]').appendChild(b);}
      tools.querySelector('#website-link-apply').onclick=()=>{try{setPageLink(tools.querySelector('select').value);tools.querySelector('[role=status]').textContent='Page link updated.';}catch(e){tools.querySelector('[role=status]').textContent=e.message;}};
    }
    const select=tools.querySelector('select'),value=select.value;select.replaceChildren();const none=document.createElement('option');none.value='';none.textContent='No page link';select.appendChild(none);for(const route of routes()){const option=document.createElement('option');option.value=route.id;option.textContent=route.name+' · '+route.href;select.appendChild(option);}select.value=value;
  }
  function init(){resetBaseline();State.on('elements',sync);State.on('pages',()=>{resetBaseline();renderTools();});State.on('selectedElementId',()=>{const select=document.getElementById('website-link-target');if(select)select.value=State.getSelectedIds().map(id=>State.getElement(id)?.pageTargetId).find(Boolean)||'';});renderTools();}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
  return {routes,uniqueSlug,usesDocumentHistory,captureHistory,restoreHistory,navigate,setPageLink,shareSelection,useSection,detach,createSite,openBuilder};
})();
globalThis.SitePages=SitePages;
