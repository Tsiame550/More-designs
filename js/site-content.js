/* Project-owned CMS. Content materializes as editable native layers and static pages. */
'use strict';
window.SiteContent=(()=>{
  const clone=value=>JSON.parse(JSON.stringify(value));
  const uid=()=>crypto.randomUUID();
  const collections=()=>State.get('contentCollections')||[];
  const pages=()=>State.get('pages')||[];
  const collection=id=>{const value=collections().find(c=>c.id===id);if(!value)throw Error('Choose a collection.');return value;};
  let syncing=false;
  function refresh(){CanvasFeatures.invalidateAutoLayout();Canvas.renderAll();Pages.render();Panel.rebuildLayers?.();State.markDirty();}
  function mutate(action){
    if(State.getActiveFrameEdit?.())throw Error('Finish editing this frame before changing content.');
    State._flushActivePage();State.pushHistory({sitePages:true});syncing=true;
    try{const result=action();sync();refresh();return result;}finally{syncing=false;}
  }
  function createCollection(name){
    name=String(name||'').trim();if(!name||name.length>60)throw Error('Use a collection name of 1–60 characters.');
    if(collections().length>=20)throw Error('This project supports up to 20 collections.');
    return mutate(()=>{const value={id:uid(),name,fields:[{id:'title',name:'Title',type:'text'},{id:'summary',name:'Summary',type:'text'},{id:'body',name:'Body',type:'longtext'},{id:'image',name:'Image',type:'image'}],items:[]};State.set('contentCollections',[...collections(),value]);return value.id;});
  }
  function removeCollection(id){
    collection(id);
    mutate(()=>{
      const removed=pages().filter(p=>p.cmsTemplate===id||p.cmsItem?.collectionId===id),remaining=pages().filter(p=>!removed.includes(p));
      if(!remaining.length){const blank=State.addPage('Home');remaining.push(blank);}
      if(removed.some(p=>p.id===State.getActivePageId()))State.switchPage(remaining[0].id);
      for(const page of remaining){
        const lists=(page.cmsLists||[]).filter(list=>list.collectionId===id).map(list=>list.id);
        for(const n of Object.values(page.elements||{})){if(lists.includes(n.cmsList))delete page.elements[n.id];else if(n.cmsBinding?.collectionId===id)delete n.cmsBinding;if(removed.some(p=>p.id===n.pageTargetId))delete n.pageTargetId;}
        page.layerOrder=(page.layerOrder||[]).filter(key=>page.elements[key]);page.cmsLists=(page.cmsLists||[]).filter(list=>list.collectionId!==id);
      }
      State.set('pages',remaining);State.set('contentCollections',collections().filter(c=>c.id!==id));
      // Load the edited active page before sync flushes it.
      const active=State.getActivePage();State.set('elements',clone(active.elements));State.set('layerOrder',active.layerOrder.slice());
    });
  }
  function addField(id,name,type){
    const c=collection(id);name=String(name||'').trim();
    if(!name||name.length>60||!['text','longtext','image'].includes(type))throw Error('Choose a field name and type.');
    if(c.fields.length>=20)throw Error('A collection supports up to 20 fields.');
    if(c.fields.some(f=>f.name.toLowerCase()===name.toLowerCase()))throw Error('A field with that name already exists.');
    return mutate(()=>{const field={id:uid(),name,type};c.fields.push(field);return field.id;});
  }
  function image(value){
    if(!value)return '';
    if(/^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(value)&&value.length<=6*1024*1024)return value;
    try{const url=new URL(value);if(['https:','http:'].includes(url.protocol)&&!url.username&&!url.password)return url.href;}catch(_){}
    throw Error('Use an HTTPS image URL or upload a PNG, JPEG, WebP or GIF up to 4 MB.');
  }
  function saveItem(id,itemId,values,published){
    const c=collection(id),old=itemId?c.items.find(i=>i.id===itemId):null;
    if(itemId&&!old)throw Error('This item no longer exists.');
    if(!old&&c.items.length>=100)throw Error('A collection supports up to 100 items.');
    const checked={};
    for(const field of c.fields){const value=String(values[field.id]||'');if(value.length>(field.type==='image'?6*1024*1024:field.type==='longtext'?10000:300))throw Error(field.name+' is too long.');checked[field.id]=field.type==='image'?image(value):value;}
    if(!checked.title.trim())throw Error('Enter a title.');
    return mutate(()=>{const item=old||{id:uid(),slug:SitePages.uniqueSlug(c.name+'-'+checked.title)};Object.assign(item,{values:checked,published:!!published});if(!old)c.items.push(item);return item.id;});
  }
  function removeItem(id,itemId){const c=collection(id);if(!c.items.some(i=>i.id===itemId))throw Error('This item no longer exists.');mutate(()=>c.items=c.items.filter(i=>i.id!==itemId));}
  function node(type,label,x,y,width,height,props={}){return {id:'cms-'+uid(),type,label,x,y,width,height,fill:'transparent',opacity:100,rotation:0,visible:true,locked:false,borderWidth:0,...props};}
  function responsive(n,tablet,mobile){n.responsive={tablet,mobile};return n;}
  function text(label,value,y,height,size=20){return responsive(node('text',label,88,y,1264,height,{text:value,fontFamily:'Inter, system-ui',fontSize:size,fontWeight:size>30?700:400,textColor:'#242331',textWrap:true,lineHeight:1.5}),{x:40,y,width:688,height,fontSize:Math.min(size,40)},{x:24,y,width:342,height,fontSize:Math.min(size,30)});}
  function template(id){
    const c=collection(id),existing=pages().find(p=>p.cmsTemplate===id);if(existing){SitePages.navigate(existing.id);return existing.id;}
    return mutate(()=>{
      const page=State.addPage(c.name+' · Detail design');page.cmsTemplate=id;page.slug=SitePages.uniqueSlug(c.name+'-detail-design');
      const title=text('Content title','Your item title',80,150,56);title.cmsBinding={collectionId:id,fieldId:'title',property:'text'};
      const summary=text('Content summary','A short introduction to this item.',250,150,22);summary.cmsBinding={collectionId:id,fieldId:'summary',property:'text'};
      const photo=responsive(node('image','Content image',88,440,1264,520,{src:'',imageFit:'cover'}),{x:40,y:440,width:688,height:360},{x:24,y:440,width:342,height:240});photo.cmsBinding={collectionId:id,fieldId:'image',property:'src'};
      const body=text('Content body','Your full content goes here.',1020,600,19);body.responsive.tablet.y=860;body.responsive.mobile.y=740;body.cmsBinding={collectionId:id,fieldId:'body',property:'text'};
      page.elements=Object.fromEntries([title,summary,photo,body].map(n=>[n.id,n]));page.layerOrder=Object.keys(page.elements);page.frameWidth=1440;page.frameHeight=1700;page.desktopFrameSize={width:1440,height:1700};page.rawPageHtml=null;
      // Navigate only after the template is fully populated.
      State.switchPage(page.id);return page.id;
    });
  }
  function bind(id,itemId,fieldId){
    const c=collection(id),field=c.fields.find(f=>f.id===fieldId),selected=State.getSelectedIds();
    if(!field||selected.length!==1)throw Error('Select one text or image layer and choose a field.');
    const n=State.getElement(selected[0]);if(!n||n._groupChild||!['text','image'].includes(n.type))throw Error('Select a top-level text or image layer.');
    if((n.type==='image')!==(field.type==='image'))throw Error('Image fields connect to images; text fields connect to text.');
    const isTemplate=State.getActivePage()?.cmsTemplate===id;
    if(!isTemplate&&!c.items.some(i=>i.id===itemId&&i.published))throw Error('Choose a published item.');
    mutate(()=>{n.cmsBinding={collectionId:id,fieldId,property:n.type==='image'?'src':'text',...(isTemplate?{}:{itemId})};});
  }
  function detach(){const nodes=State.getSelectedIds().map(id=>State.getElement(id)).filter(n=>n?.cmsBinding);if(!nodes.length)throw Error('Select a connected layer.');mutate(()=>nodes.forEach(n=>delete n.cmsBinding));}
  function addList(id){
    collection(id);if(!pages().some(p=>p.cmsTemplate===id))throw Error('Create the detail design first, then add collection cards.');if(State.get('rawPageHtml'))throw Error('Choose a native canvas page.');if(State.getActivePage()?.cmsTemplate)throw Error('Add collection cards to a normal page.');
    return mutate(()=>{const page=State.getActivePage();page.cmsLists||=[];const all=Object.values(State.peekElements()),starts={};for(const bp of ['desktop','tablet','mobile'])starts[bp]=Math.max(0,...all.map(n=>{const v=bp==='desktop'?n:{...n,...n.responsive?.[bp]};return (+v.y||0)+(+v.height||0);}))+48;page.cmsLists.push({id:uid(),collectionId:id,starts});});
  }
  function resolveBindings(nodes,c,item){
    function visit(n){const b=n.cmsBinding;if(b?.collectionId===c.id){const target=b.itemId?c.items.find(i=>i.id===b.itemId&&i.published):item;if(target){n[b.property]=target.values[b.fieldId]||'';if(b.property==='src')n.visible=!!n.src;}else if(b.itemId){n[b.property]='';if(b.property==='src')n.visible=false;}}(n.children||[]).forEach(visit);}
    Object.values(nodes).forEach(visit);
  }
  function sync(){
    State._flushActivePage();const all=pages();
    for(const c of collections()){
      const source=all.find(p=>p.cmsTemplate===c.id);
      const obsolete=all.filter(p=>p.cmsItem?.collectionId===c.id&&!c.items.some(i=>i.id===p.cmsItem.itemId&&i.published));
      if(obsolete.some(p=>p.id===State.getActivePageId())){const fallback=all.find(p=>!p.cmsItem&&!p.cmsTemplate);if(fallback)State.switchPage(fallback.id);else if(source)State.switchPage(source.id);}
      for(const p of obsolete)all.splice(all.indexOf(p),1);
      for(const page of all)for(const n of Object.values(page.elements||{}))if(obsolete.some(p=>p.id===n.pageTargetId))delete n.pageTargetId;
      if(source)for(const item of c.items.filter(i=>i.published)){
        let page=all.find(p=>p.cmsItem?.collectionId===c.id&&p.cmsItem.itemId===item.id);
        if(!page){page={id:'cms-page-'+uid(),slug:SitePages.uniqueSlug(item.slug),cmsItem:{collectionId:c.id,itemId:item.id}};item.slug=page.slug;all.push(page);}
        const previous=page.elements||{},mapping=new Map(Object.keys(source.elements).map(id=>[id,Object.values(previous).find(n=>n.cmsSourceId===id)?.id||'cms-'+uid()]));
        const nodes=clone(source.elements);for(const n of Object.values(nodes)){const old=n.id;n.id=mapping.get(old);n.cmsSourceId=old;if(n.link?.startsWith('#more-')&&mapping.has(n.link.slice(6)))n.link='#more-'+mapping.get(n.link.slice(6));}
        page.elements=Object.fromEntries(Object.values(nodes).map(n=>[n.id,n]));resolveBindings(page.elements,c,item);page.layerOrder=source.layerOrder.map(id=>mapping.get(id));page.name=item.values.title;page.frameWidth=source.frameWidth;page.frameHeight=source.frameHeight;page.desktopFrameSize=clone(source.desktopFrameSize);page.rawPageHtml=null;
        // Grow the final text block to fit its content at every device width.
        for(const bp of ['desktop','tablet','mobile']){
          const ordered=Object.values(page.elements).sort((a,b)=>(bp==='desktop'?a.y:a.responsive?.[bp]?.y??a.y)-(bp==='desktop'?b.y:b.responsive?.[bp]?.y??b.y));
          for(const n of ordered){
            if(n.type!=='text')continue;
            const v=bp==='desktop'?n:{...n,...n.responsive?.[bp]},lines=TextEngine.splitLines(v,n.text||'',v.width);
            const height=Math.max(v.height,Math.ceil(lines.length*(v.fontSize||16)*(v.lineHeight||1.5))+8),delta=height-v.height,bottom=v.y+v.height;
            if(bp==='desktop')n.height=height;else{n.responsive||={};n.responsive[bp]={...n.responsive[bp],height};}
            if(delta>0)for(const other of ordered){if(other===n)continue;const y=bp==='desktop'?other.y:other.responsive?.[bp]?.y??other.y;if(y>=bottom){if(bp==='desktop')other.y+=delta;else{other.responsive||={};other.responsive[bp]={...other.responsive[bp],y:y+delta};}}}
          }
        }
        page.frameHeight=Math.max(page.frameHeight,...Object.values(page.elements).map(n=>n.y+n.height+64));page.desktopFrameSize.height=page.frameHeight;
      }
      for(const page of all){
        if(page.cmsTemplate)continue;
        resolveBindings(page.elements||{},c,null);
        for(const list of page.cmsLists||[]){if(list.collectionId!==c.id)continue;
          const previous=Object.values(page.elements||{}).filter(n=>n.cmsList===list.id),keep=Object.values(page.elements||{}).filter(n=>n.cmsList!==list.id);page.elements=Object.fromEntries(keep.map(n=>[n.id,n]));page.layerOrder=(page.layerOrder||[]).filter(id=>page.elements[id]);
          const items=c.items.filter(i=>i.published),layouts=new Map();
          for(const bp of ['desktop','tablet','mobile']){
            const cols=bp==='desktop'?3:bp==='tablet'?2:1,width=bp==='desktop'?400:bp==='tablet'?332:342,pad=bp==='desktop'?88:bp==='tablet'?40:24;
            let top=list.starts[bp];
            for(let start=0;start<items.length;start+=cols){let rowHeight=0;
              for(let col=0;col<cols&&start+col<items.length;col++){
                const item=items[start+col],hasImage=!!item.values.image;
                const measured=role=>{const old=previous.find(n=>n.cmsItemId===item.id&&n.cmsRole===role);const style={fontFamily:'Inter, system-ui',fontSize:role==='title'?24:16,lineHeight:1.5,...old,...old?.responsive?.[bp]};const value=item.values[old?.cmsBinding?.fieldId||role]||'';return Math.ceil(TextEngine.splitLines(style,value,width-32).length*(style.fontSize||16)*(style.lineHeight||1.5))+8;};
                const titleTop=hasImage?230:24,titleHeight=Math.max(64,measured('title')),summaryTop=titleTop+titleHeight+12,summaryHeight=Math.max(48,measured('summary')),linkTop=summaryTop+summaryHeight+16,height=linkTop+56;
                layouts.set(bp+':'+item.id,{x:pad+col*(width+24),y:top,width,height,titleTop,titleHeight,summaryTop,summaryHeight,linkTop});rowHeight=Math.max(rowHeight,height);
              }
              top+=rowHeight+32;
            }
          }
          items.forEach(item=>{
            const target=all.find(p=>p.cmsItem?.collectionId===c.id&&p.cmsItem.itemId===item.id);
            for(const role of ['background','image','title','summary','link']){
              const prev=previous.find(n=>n.cmsItemId===item.id&&n.cmsRole===role),g=layouts.get('desktop:'+item.id);
              const n=prev?clone(prev):node(role==='image'?'image':role==='background'?'rect':'text',c.name+' '+role,g.x,g.y,g.width,32,{fill:role==='background'?'#f4f3f7':'transparent',fontSize:role==='title'?24:16,fontWeight:role==='title'?600:400,textColor:'#252331',fontFamily:'Inter, system-ui',textWrap:true,lineHeight:1.5,imageFit:'cover'});
              n.cmsList=list.id;n.cmsItemId=item.id;n.cmsRole=role;
              for(const bp of ['desktop','tablet','mobile']){const box=layouts.get(bp+':'+item.id),dy={background:0,image:0,title:box.titleTop,summary:box.summaryTop,link:box.linkTop}[role],height={background:box.height,image:210,title:box.titleHeight,summary:box.summaryHeight,link:32}[role];const v={x:box.x+(role==='background'||role==='image'?0:16),y:box.y+dy,width:box.width-(role==='background'||role==='image'?0:32),height};if(bp==='desktop')Object.assign(n,v);else{n.responsive||={};n.responsive[bp]={...n.responsive[bp],...v};}}
              if(['image','title','summary'].includes(role)){n.cmsBinding||={collectionId:c.id,itemId:item.id,fieldId:role,property:role==='image'?'src':'text'};const value=item.values[n.cmsBinding.fieldId]||'';if(role==='image'){n.src=value;n.visible=!!value;}else n.text=value;}else if(role==='link')n.text='Read more →';
              if(target&&['background','image','title','link'].includes(role))n.pageTargetId=target.id;else delete n.pageTargetId;
              page.elements[n.id]=n;page.layerOrder.push(n.id);
            }
          });
          const bottom=Math.max(0,...Object.values(page.elements).map(n=>n.y+n.height))+48;page.frameHeight=Math.max(page.frameHeight||900,bottom);page.desktopFrameSize={width:page.desktopFrameSize?.width||1440,height:page.frameHeight};
        }
      }
    }
    State.set('pages',all.slice());const active=State.getActivePage();if(active&&!active.cmsTemplate){State.set('elements',clone(active.elements));State.set('layerOrder',active.layerOrder.slice());State.set('desktopFrameSize',clone(active.desktopFrameSize||{width:1440,height:active.frameHeight}));if(CanvasFeatures.getActiveBreakpointId()==='desktop')State.set('frameHeight',active.frameHeight);}
  }
  function open(){
    document.getElementById('site-content')?.remove();
    if(!document.getElementById('site-content-style')){
      const style=document.createElement('style');style.id='site-content-style';style.textContent=`
        #site-content{box-sizing:border-box;position:fixed;inset:auto;left:50%;top:50%;transform:translate(-50%,-50%);margin:0;padding:0;width:min(960px,calc(100vw - 32px));max-width:calc(100vw - 32px);height:min(800px,calc(100dvh - 32px));max-height:calc(100dvh - 32px);border:1px solid #ddd5e8;border-radius:16px;background:var(--surface,#fff);color:var(--text-primary,#252331);box-shadow:0 24px 80px #19112433;font:14px/1.5 system-ui,sans-serif;overflow:hidden}
        #site-content[open]{display:flex;flex-direction:column}#site-content [hidden]{display:none!important}#site-content::backdrop{background:#1b142b66}#site-content *{box-sizing:border-box}
        #site-content h2{font-size:22px;font-weight:650;margin:0 0 4px}#site-content h3{font-size:17px;font-weight:650;margin:0 0 12px}#site-content p{margin:0 0 14px}#site-content small,#site-content .cms-muted{color:var(--text-secondary,#6f687b);font-size:13px}
        #site-content button{font:inherit;border:1px solid #d9d0e6;border-radius:8px;padding:9px 13px;background:var(--surface,#fff);color:inherit;cursor:pointer;line-height:1.35}#site-content button:hover{background:#7350b612}#site-content button:disabled{opacity:.5;cursor:default}#site-content button.cms-primary{background:#7350b6;color:white;border-color:#7350b6}#site-content button.cms-danger{color:#a32d34}
        #site-content input:not([type=checkbox]):not([type=file]),#site-content textarea,#site-content select{display:block;width:100%;font:inherit;font-weight:400;color:inherit;background:var(--surface,#fff);border:1px solid #ccc4d8;border-radius:8px;padding:10px;margin-top:5px}#site-content textarea{resize:vertical;min-height:110px}#site-content input[type=checkbox]{width:17px;height:17px;accent-color:#7350b6;flex-shrink:0}#site-content input[type=file]{display:block;max-width:100%;margin:10px 0;font:inherit}#site-content :focus-visible{outline:2px solid #7350b6;outline-offset:3px}
        #site-content .cms-header{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;padding:22px 24px 16px;flex-shrink:0}#site-content .cms-header p{margin:0}#site-content .cms-steps{display:flex;gap:8px;padding:0 24px 18px;border-bottom:1px solid #e6e0ed;flex-shrink:0}#site-content .cms-steps button{flex:1;text-align:left;background:transparent}#site-content .cms-steps .is-active{border-color:#7350b6;background:#7350b612;color:#6740a9;font-weight:600}
        #site-content .cms-main{padding:22px 24px;overflow:auto;min-height:0;flex:1}#site-content .cms-toolbar{display:flex;gap:12px;align-items:flex-end;margin-bottom:20px}#site-content .cms-toolbar label{flex:1;min-width:0}#site-content .cms-create{padding:20px;background:#7350b609;border:1px solid #e2d9ed;border-radius:10px;margin-bottom:20px}#site-content .cms-create button{margin-top:12px}
        #site-content .cms-content-grid{display:grid;grid-template-columns:220px minmax(0,1fr);gap:24px}#site-content .cms-items{display:grid;align-content:start;gap:8px}#site-content .cms-items button{text-align:left;overflow-wrap:anywhere}#site-content .cms-item-active{border-color:#7350b6;background:#7350b60d}#site-content .cms-items small{display:block;margin-top:4px}#site-content .cms-editor label.cms-field{display:block;margin-bottom:16px;font-weight:550}#site-content .cms-editor label.cms-field small{display:block;font-weight:400;margin-top:4px}#site-content .cms-ready{display:flex;align-items:center;gap:9px;margin:14px 0 5px}#site-content .cms-editor-actions{display:flex;gap:10px;margin-top:18px;flex-wrap:wrap}
        #site-content .cms-card{border:1px solid #e2d9ed;border-radius:12px;padding:20px;margin:0 0 18px}#site-content .cms-card>button{margin-top:10px;margin-right:8px}#site-content .cms-summary{display:grid;gap:8px;margin:14px 0}#site-content .cms-summary li{margin-left:18px}#site-content details{border-top:1px solid #e6e0ed;margin-top:22px;padding-top:16px}#site-content summary{cursor:pointer;font-weight:550}#site-content .cms-advanced-body{padding-top:16px}#site-content .cms-advanced-body form,#site-content .cms-advanced-body>div{margin-bottom:20px}#site-content .cms-advanced-body select{margin-bottom:10px}#site-content .cms-image-preview{display:block;max-width:100%;width:180px;height:110px;object-fit:cover;border-radius:8px;margin:10px 0}
        #site-content .cms-footer{padding:14px 24px;border-top:1px solid #e6e0ed;display:flex;align-items:center;justify-content:space-between;gap:18px;flex-shrink:0}#site-content .cms-footer [role=status]{margin:0;max-width:70%;font-size:13px;color:var(--text-secondary,#6f687b)}
        @media(max-width:700px){#site-content .cms-header{padding:16px}#site-content .cms-steps{padding:0 16px 12px;gap:5px}#site-content .cms-steps button{font-size:12px;padding:9px 7px}#site-content .cms-main{padding:16px}#site-content .cms-content-grid{grid-template-columns:minmax(0,1fr);gap:20px}#site-content .cms-items{max-height:190px;overflow:auto}#site-content .cms-footer{padding:12px 16px;align-items:flex-start;gap:10px}#site-content .cms-footer [role=status]{max-width:55%}#site-content .cms-toolbar{align-items:stretch;flex-direction:column}}
      `;document.head.append(style);
    }
    const dialog=document.createElement('dialog');dialog.id='site-content';dialog.setAttribute('aria-labelledby','site-content-title');
    dialog.innerHTML='<header class="cms-header"><div><h2 id="site-content-title">Website content</h2><p class="cms-muted">Update text and pictures here. Publish when you’re ready to put them on your website.</p></div><button type="button" data-close>Close</button></header><nav class="cms-steps" aria-label="Content setup"><button type="button" data-step="0">1 · Add content</button><button type="button" data-step="1">2 · Place on page</button><button type="button" data-step="2">3 · Publish</button></nav><main class="cms-main"><div class="cms-toolbar"><label>Your collection<select data-collection></select></label><button type="button" data-new-collection>+ New collection</button></div><form class="cms-create" data-create><h3>Create your first collection</h3><p class="cms-muted">A collection is a list of similar things, such as courses, projects or news.</p><label>Collection name<input name="name" required maxlength="60" placeholder="e.g. Courses"></label><button class="cms-primary">Create collection</button></form><div data-work></div></main><footer class="cms-footer"><p role="status" aria-live="polite"></p><div data-next></div></footer>';
    let selected=collections()[0]?.id,itemId=collections()[0]?.items[0]?.id||null,step=0,newCollectionOpen=!selected,dirty=false,uploading=false;
    const status=dialog.querySelector('[role=status]');
    const activeId=State.getActivePageId();let destination=pages().find(p=>p.id===activeId&&!p.cmsTemplate&&!p.cmsItem)?.id||pages().find(p=>!p.cmsTemplate&&!p.cmsItem)?.id;
    function button(label,action,primary=false){const b=document.createElement('button');b.type='button';b.textContent=label;if(primary)b.className='cms-primary';b.onclick=()=>attempt(action);return b;}
    function attempt(action){try{return action();}catch(e){status.textContent=e.message;}}
    function commitEditor(){
      if(uploading){status.textContent='Wait for the image to finish uploading.';return false;}
      if(!dirty)return true;
      const editor=dialog.querySelector('[data-item-editor]');if(!editor?.reportValidity())return false;editor.requestSubmit();return !dirty;
    }
    function go(next){if(!commitEditor())return;step=next;status.textContent='';render();dialog.querySelector('.cms-main').scrollTop=0;}
    function close(){if(dirty&&!confirm('Close without saving your item changes?'))return;dialog.close();}
    function viewCards(pageId,c){
      SitePages.navigate(pageId);const list=State.getActivePage()?.cmsLists?.find(l=>l.collectionId===c.id),first=Object.values(State.peekElements()).find(n=>n.cmsList===list?.id);dialog.close();if(first){Canvas.selectElement(first.id);Canvas.zoomToSelection();}
    }
    function place(c,pageId){
      const page=pages().find(p=>p.id===pageId&&!p.cmsTemplate&&!p.cmsItem&&!p.rawPageHtml);if(!page)throw Error('Choose a canvas page for your cards.');
      if(!c.items.some(i=>i.published))throw Error('Save at least one item with “Include on website” checked.');
      if(State.getActiveFrameEdit?.())throw Error('Finish editing this frame before placing content.');
      State._flushActivePage();State.pushHistory({sitePages:true});
      State.runWithoutHistory(()=>{if(!pages().some(p=>p.cmsTemplate===c.id))template(c.id);SitePages.navigate(pageId);if(!page.cmsLists?.some(l=>l.collectionId===c.id))addList(c.id);});
      render();status.textContent='Cards added to '+page.name+'. Each card opens its full item page. Use “View on canvas” to see them.';
    }
    function advanced(c,work){
      const details=document.createElement('details');details.innerHTML='<summary>Advanced · custom fields and connections</summary><div class="cms-advanced-body"></div>';const body=details.firstElementChild.nextElementSibling;
      const description=document.createElement('p');description.className='cms-muted';description.textContent='Optional: add extra fields or connect a selected text/image layer yourself.';body.append(description);
      const fieldForm=document.createElement('form');fieldForm.innerHTML='<label>Field name<input name="name" required maxlength="60"></label><label>Field type<select name="type"><option value="text">Text</option><option value="longtext">Long text</option><option value="image">Image</option></select></label><button>Add field</button>';fieldForm.onsubmit=e=>{e.preventDefault();attempt(()=>{if(!commitEditor())return;addField(c.id,fieldForm.elements.name.value,fieldForm.elements.type.value);render();status.textContent='Field added. It is available on every item in this collection.';});};body.append(fieldForm);
      const connection=document.createElement('div'),fieldSelect=document.createElement('select'),itemSelect=document.createElement('select');fieldSelect.setAttribute('aria-label','Field to connect');itemSelect.setAttribute('aria-label','Item to connect');
      for(const f of c.fields){const o=document.createElement('option');o.value=f.id;o.textContent=f.name;fieldSelect.append(o);}for(const item of c.items.filter(i=>i.published)){const o=document.createElement('option');o.value=item.id;o.textContent=item.values.title;itemSelect.append(o);}
      connection.append(fieldSelect,itemSelect,button('Connect selected layer',()=>{if(!commitEditor())return;bind(c.id,itemSelect.value,fieldSelect.value);dialog.close();}),button('Disconnect selected layer',()=>{if(!commitEditor())return;detach();status.textContent='Connection removed. The layer keeps its current content.';}));body.append(connection);
      body.append(button('Refresh connected content',()=>{if(!commitEditor())return;mutate(()=>{});status.textContent='Connected content refreshed.';}));
      const remove=button('Delete collection',()=>{if(!commitEditor())return;if(confirm('Delete “'+c.name+'”, its items, full-page design and generated cards/pages from this draft?')){removeCollection(c.id);selected=collections()[0]?.id;itemId=collections()[0]?.items[0]?.id||null;newCollectionOpen=!selected;render();status.textContent='Collection deleted from this project draft. Undo can restore it.';}});remove.className='cms-danger';body.append(remove);work.append(details);
    }
    function content(c,work){
      const heading=document.createElement('h3');heading.textContent='1. Add your content';work.append(heading);
      const grid=document.createElement('div');grid.className='cms-content-grid';const items=document.createElement('aside');items.className='cms-items';items.setAttribute('aria-label','Collection items');
      const add=button('+ Add item',()=>{if(!commitEditor())return;itemId=null;render();dialog.querySelector('[data-item-editor] [name=title]').focus();},true);items.append(add);
      for(const item of c.items){const b=button('',()=>{if(!commitEditor())return;itemId=item.id;render();});if(item.id===itemId)b.className='cms-item-active';const title=document.createElement('span'),badge=document.createElement('small');title.textContent=item.values.title;badge.textContent=item.published?'Ready to publish':'Draft · hidden from website';b.append(title,badge);items.append(b);}
      grid.append(items);const editor=document.createElement('form');editor.dataset.itemEditor='';editor.className='cms-editor';const current=c.items.find(i=>i.id===itemId),title=document.createElement('h3');title.textContent=current?'Edit item':'Add an item';editor.append(title);
      for(const field of c.fields){
        const label=document.createElement('label');label.className='cms-field';label.append(document.createTextNode(({summary:'Short description',body:'Full content'})[field.id]||field.name));const input=document.createElement(field.type==='longtext'?'textarea':'input');input.name=field.id;input.value=current?.values[field.id]||'';input.required=field.id==='title';if(field.type==='longtext'){input.rows=5;input.maxLength=10000;}else if(field.type!=='image')input.maxLength=300;
        if(field.type!=='image')label.append(input);
        else{
          const preview=document.createElement('img');preview.className='cms-image-preview';preview.alt='Item image preview';if(input.value){preview.src=input.value;label.append(preview);}
          const upload=document.createElement('input');upload.type='file';upload.accept='image/png,image/jpeg,image/webp,image/gif';upload.setAttribute('aria-label','Upload '+field.name);
          upload.onchange=async()=>{const file=upload.files[0];if(!file)return;if(file.size>4*1024*1024){status.textContent='Choose an image up to 4 MB.';return;}uploading=true;save.disabled=true;status.textContent='Adding image…';try{
            let value;
            if(window.ApiBridge?.fileId&&window.API?.assets?.upload){const result=await API.assets.upload(file,ApiBridge.fileId);if(!result.asset?.url)throw Error('Image upload did not return an asset.');value=new URL(result.asset.url,Deploy.apiBase()+'/').href;}
            else{if(file.size>512*1024)throw Error('For local drafts choose an image under 512 KB, or save the project to your account before uploading larger images.');value=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});}
            if(input.isConnected){input.value=image(value);preview.src=input.value;if(!preview.isConnected)label.prepend(preview);dirty=true;status.textContent='Image added. Save your item to keep it.';}
          }catch(e){status.textContent=e.message||'Image upload failed.';}finally{uploading=false;save.disabled=false;}};
          label.append(upload);const url=document.createElement('details');url.innerHTML='<summary>Use an image URL instead</summary>';input.placeholder='https://…';url.append(input);label.append(url);
        }
        if(field.id==='summary'||field.id==='body'){const help=document.createElement('small');help.textContent=field.id==='summary'?'A short introduction shown on the card.':'The main text shown on the item’s full page.';label.append(help);}editor.append(label);
      }
      const include=document.createElement('label');include.className='cms-ready';const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.name='published';checkbox.checked=current?!!current.published:true;include.append(checkbox,document.createTextNode('Include on website'));editor.append(include);const hint=document.createElement('p');hint.className='cms-muted';hint.textContent='Uncheck to keep this item as a draft. Changes go live only after you publish.';editor.append(hint);
      const actions=document.createElement('div');actions.className='cms-editor-actions';const save=document.createElement('button');save.className='cms-primary';save.textContent='Save item';actions.append(save);
      if(current){const remove=button('Delete item',()=>{if(confirm('Delete “'+current.values.title+'” and its generated page from this draft?')){removeItem(c.id,current.id);dirty=false;itemId=c.items[0]?.id||null;render();status.textContent='Item deleted from the draft. Undo can restore it.';}});remove.className='cms-danger';actions.append(remove);}editor.append(actions);
      editor.oninput=()=>{dirty=true;status.textContent='Unsaved item changes. Save, or continue to the next step to save them.';};
      editor.onsubmit=e=>{e.preventDefault();attempt(()=>{if(uploading)throw Error('Wait for the image to finish uploading.');const values={};for(const f of c.fields)values[f.id]=editor.elements.namedItem(f.id).value;itemId=saveItem(c.id,itemId,values,checkbox.checked);dirty=false;render();status.textContent=checkbox.checked?'Item saved. Next, place it on a page.':'Draft saved. It will stay off your website.';});};
      grid.append(editor);work.append(grid);advanced(c,work);
    }
    function placement(c,work){
      const ready=c.items.filter(i=>i.published),heading=document.createElement('h3');heading.textContent='2. Place your content on a page';work.append(heading);
      const card=document.createElement('section');card.className='cms-card';const intro=document.createElement('p');intro.textContent='Add cards to a page. Each card shows an item’s title, picture and short description. Clicking it opens the full page.';card.append(intro);
      const label=document.createElement('label');label.textContent='Which page should show the cards?';const select=document.createElement('select');select.setAttribute('aria-label','Page for content');
      const choices=pages().filter(p=>!p.cmsTemplate&&!p.cmsItem&&!p.rawPageHtml);if(!choices.some(p=>p.id===destination))destination=choices[0]?.id;
      for(const page of choices){const o=document.createElement('option');o.value=page.id;o.textContent=page.name;select.append(o);}select.value=destination||'';select.onchange=()=>{destination=select.value;render();};label.append(select);card.append(label);
      const existing=pages().find(p=>p.id===destination)?.cmsLists?.some(l=>l.collectionId===c.id);
      const action=button(existing?'View on canvas':'Add to page',()=>existing?viewCards(destination,c):place(c,destination),true);action.disabled=!destination||!ready.length;card.append(action);
      const note=document.createElement('p');note.className='cms-muted';note.style.marginTop='12px';note.textContent=existing?'Already added to this page. Saved content changes update these cards automatically.':!ready.length?'Add an item with “Include on website” checked in step 1.':'Cards are added below the content already on this page. We’ll create the item pages for you.';card.append(note);work.append(card);
      const design=document.createElement('section');design.className='cms-card';design.innerHTML='<h3>Optional: customize the full-page design</h3><p class="cms-muted">All items share one design. Change its fonts, colors and layout on the canvas whenever you like.</p>';design.append(button('Customize item pages',()=>{template(c.id);dialog.close();}));work.append(design);
    }
    function publishing(c,work){
      const ready=c.items.filter(i=>i.published),placed=pages().filter(p=>p.cmsLists?.some(l=>l.collectionId===c.id)),heading=document.createElement('h3');heading.textContent='3. Publish your changes';work.append(heading);
      const card=document.createElement('section');card.className='cms-card';const text=document.createElement('p');text.textContent='Your content is saved in this project. Publishing updates the website at its existing address.';card.append(text);const summary=document.createElement('ul');summary.className='cms-summary';
      for(const line of [ready.length+' item(s) ready to publish',c.items.filter(i=>!i.published).length+' draft item(s) stay off the website',placed.length?'Cards appear on: '+placed.map(p=>p.name).join(', '):'No cards placed yet']){const li=document.createElement('li');li.textContent=line;summary.append(li);}card.append(summary);
      const publish=button('Publish website',()=>{dialog.close();SitePublishing.open();},true);publish.disabled=!ready.length;card.append(publish);
      if(!placed.length){const hint=document.createElement('p');hint.className='cms-muted';hint.style.marginTop='12px';hint.textContent='Use step 2 to add cards so visitors can find these items.';card.append(hint,button('Back to placement',()=>go(1)));}work.append(card);
    }
    function render(){
      for(const b of dialog.querySelectorAll('[data-step]')){const active=+b.dataset.step===step;b.classList.toggle('is-active',active);b.setAttribute('aria-current',active?'step':'false');b.disabled=!selected&&+b.dataset.step>0;}
      const select=dialog.querySelector('[data-collection]');select.replaceChildren();for(const c of collections()){const o=document.createElement('option');o.value=c.id;o.textContent=c.name;select.append(o);}select.value=selected||'';dialog.querySelector('.cms-toolbar').hidden=!collections().length;
      const create=dialog.querySelector('[data-create]');create.hidden=!newCollectionOpen;create.querySelector('h3').textContent=collections().length?'New collection':'Create your first collection';
      const work=dialog.querySelector('[data-work]');work.replaceChildren();const next=dialog.querySelector('[data-next]');next.replaceChildren();if(!selected)return;const c=collection(selected);
      if(step===0)content(c,work);else if(step===1)placement(c,work);else publishing(c,work);
      if(step<2){const b=button(step===0?'Next: Place on page':'Next: Publish',()=>go(step+1),true);b.disabled=!c.items.some(i=>i.published)&&step===1;next.append(b);}else next.append(button('Done',close));
    }
    dialog.querySelector('[data-create]').onsubmit=e=>{e.preventDefault();attempt(()=>{if(!commitEditor())return;selected=createCollection(e.currentTarget.elements.name.value);itemId=null;step=0;newCollectionOpen=false;e.currentTarget.reset();render();status.textContent='Collection created. Add your first item below.';});};
    dialog.querySelector('[data-new-collection]').onclick=()=>{if(!commitEditor())return;newCollectionOpen=!newCollectionOpen;render();if(newCollectionOpen)dialog.querySelector('[data-create] input').focus();};
    dialog.querySelector('[data-collection]').onchange=e=>{const next=e.target.value;if(!commitEditor()){e.target.value=selected;return;}selected=next;itemId=collection(next).items[0]?.id||null;newCollectionOpen=false;render();status.textContent='';};
    for(const b of dialog.querySelectorAll('[data-step]'))b.onclick=()=>go(+b.dataset.step);
    dialog.querySelector('[data-close]').onclick=close;dialog.addEventListener('cancel',event=>{if(dirty&&!confirm('Close without saving your item changes?'))event.preventDefault();});dialog.addEventListener('close',()=>dialog.remove());
    render();document.body.append(dialog);dialog.showModal();
  }
  function init(){State.on('elements',()=>{if(syncing||!collections().length||!State.getActivePage()?.cmsTemplate||State.getActiveFrameEdit?.())return;syncing=true;try{sync();State.markDirty();}finally{syncing=false;}});}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
  return {open,collections,createCollection,removeCollection,addField,saveItem,removeItem,template,bind,detach,addList,refresh:()=>mutate(()=>{})};
})();
