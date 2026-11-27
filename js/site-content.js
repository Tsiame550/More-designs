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
    document.getElementById('site-content')?.remove();const dialog=document.createElement('dialog');dialog.id='site-content';dialog.style.cssText='width:min(850px,92vw);max-height:86vh;border:1px solid #ddd;border-radius:16px;padding:24px;background:var(--surface,#fff);color:var(--text-primary,#252331);overflow:auto';
    dialog.innerHTML='<h2>Website content</h2><p>Create content here, connect it to your design, then publish your website when ready. Draft items stay out of your published site.</p><form data-create><label>New collection <input name="name" required maxlength="60" placeholder="e.g. Projects, Courses, News"></label> <button>Create collection</button></form><p><label>Collection <select data-collection></select></label></p><div data-work></div><p role="status" aria-live="polite"></p><button type="button" data-close>Close</button>';
    document.body.appendChild(dialog);dialog.showModal();let selected=collections()[0]?.id,itemId=null;
    const status=dialog.querySelector('[role=status]');
    function attempt(action){try{const result=action();status.textContent='Updated in your draft. Publish the website to update the live version.';return result;}catch(e){status.textContent=e.message;}}
    function button(label,action){const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='padding:8px 12px;margin:4px;border:1px solid #d4c9e6;border-radius:7px;background:var(--surface,#fff);color:inherit;cursor:pointer';b.onclick=()=>attempt(action);return b;}
    function render(){
      const select=dialog.querySelector('[data-collection]');select.replaceChildren();for(const c of collections()){const option=document.createElement('option');option.value=c.id;option.textContent=c.name;select.append(option);}select.value=selected||'';
      const work=dialog.querySelector('[data-work]');work.replaceChildren();if(!selected)return;const c=collection(selected);
      const tools=document.createElement('div');tools.append(button('Delete collection',()=>{if(confirm('Delete “'+c.name+'”, its items, detail design and generated cards/pages from this draft?')){removeCollection(c.id);selected=collections()[0]?.id;itemId=null;render();}}));tools.append(button('Add cards to this page',()=>{addList(c.id);dialog.close();}),button('Design detail page',()=>{template(c.id);dialog.close();}),button('Refresh connected content',()=>mutate(()=>{})),button('Disconnect selected layer',detach));work.append(tools);
      const note=document.createElement('p');note.textContent='Detail design pages are reusable templates and are excluded from the published website. Edit their canvas layers to update every item page. Collection cards are placed below existing content.';work.append(note);
      const fieldForm=document.createElement('form');fieldForm.innerHTML='<label>New field <input name="name" required maxlength="60"></label> <label>Type <select name="type"><option value="text">Text</option><option value="longtext">Long text</option><option value="image">Image</option></select></label> <button>Add field</button>';fieldForm.onsubmit=e=>{e.preventDefault();attempt(()=>{addField(c.id,fieldForm.elements.name.value,fieldForm.elements.type.value);render();});};work.append(fieldForm);
      const connection=document.createElement('div'),fieldSelect=document.createElement('select'),itemSelect=document.createElement('select');fieldSelect.setAttribute('aria-label','Field to connect');itemSelect.setAttribute('aria-label','Item to connect');
      for(const f of c.fields){const o=document.createElement('option');o.value=f.id;o.textContent=f.name;fieldSelect.append(o);}for(const item of c.items.filter(i=>i.published)){const o=document.createElement('option');o.value=item.id;o.textContent=item.values.title;itemSelect.append(o);}
      connection.append(fieldSelect,itemSelect,button('Connect selected layer',()=>{bind(c.id,itemSelect.value,fieldSelect.value);dialog.close();}));work.append(connection);
      const heading=document.createElement('h3');heading.textContent='Items';work.append(heading);
      for(const item of c.items){const row=document.createElement('div'),label=document.createElement('span');label.textContent=item.values.title+(item.published?' · Published in draft':' · Draft');row.append(label,button('Edit',()=>{itemId=item.id;render();}),button('Delete',()=>{if(confirm('Delete “'+item.values.title+'” and its generated page from this draft?')){removeItem(c.id,item.id);itemId=null;render();}}));work.append(row);}
      work.append(button('New item',()=>{itemId=null;render();}));
      const editor=document.createElement('form');editor.dataset.itemEditor='';const current=c.items.find(i=>i.id===itemId),title=document.createElement('h3');title.textContent=current?'Edit item':'New item';editor.append(title);
      for(const field of c.fields){const label=document.createElement('label');label.style.cssText='display:block;margin:10px 0';label.append(document.createTextNode(field.name));const input=document.createElement(field.type==='longtext'?'textarea':'input');input.name=field.id;input.value=current?.values[field.id]||'';input.required=field.id==='title';input.style.cssText='display:block;width:100%;box-sizing:border-box;padding:9px;margin-top:4px;border:1px solid #ccc;border-radius:6px;background:var(--surface,#fff);color:inherit';if(field.type==='longtext'){input.rows=5;input.maxLength=10000;}else if(field.type!=='image')input.maxLength=300;label.append(input);
        if(field.type==='image'){input.placeholder='HTTPS image URL or choose a file';const upload=document.createElement('input');upload.type='file';upload.accept='image/png,image/jpeg,image/webp,image/gif';upload.setAttribute('aria-label','Upload '+field.name);upload.onchange=async()=>{const file=upload.files[0];if(!file)return;if(file.size>4*1024*1024){status.textContent='Choose an image up to 4 MB.';return;}save.disabled=true;try{
            let value;
            if(window.ApiBridge?.fileId&&window.API?.assets?.upload){const result=await API.assets.upload(file,ApiBridge.fileId);if(!result.asset?.url)throw Error('Image upload did not return an asset.');value=new URL(result.asset.url,Deploy.apiBase()+'/').href;}
            else{if(file.size>512*1024)throw Error('For local drafts choose an image under 512 KB, or save the project to your account before uploading larger images.');value=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file);});}
            if(input.isConnected)input.value=image(value);
          }catch(e){status.textContent=e.message||'Image upload failed.';}finally{save.disabled=false;}};label.append(upload);}editor.append(label);
      }
      const publish=document.createElement('label'),checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.name='published';checkbox.checked=!!current?.published;publish.append(checkbox,document.createTextNode(' Include this item when publishing the website'));editor.append(publish);const save=document.createElement('button');save.textContent='Save item';save.style.cssText='display:block;margin:14px 0;padding:10px 16px';editor.append(save);
      editor.onsubmit=e=>{e.preventDefault();attempt(()=>{const values={};for(const f of c.fields)values[f.id]=editor.elements.namedItem(f.id).value;itemId=saveItem(c.id,itemId,values,checkbox.checked);render();});};work.append(editor);
    }
    dialog.querySelector('[data-create]').onsubmit=e=>{e.preventDefault();attempt(()=>{selected=createCollection(e.currentTarget.elements.name.value);itemId=null;e.currentTarget.reset();render();});};
    dialog.querySelector('[data-collection]').onchange=e=>{selected=e.target.value;itemId=null;render();};dialog.querySelector('[data-close]').onclick=()=>dialog.close();dialog.addEventListener('close',()=>dialog.remove());render();
  }
  function init(){State.on('elements',()=>{if(syncing||!collections().length||!State.getActivePage()?.cmsTemplate||State.getActiveFrameEdit?.())return;syncing=true;try{sync();State.markDirty();}finally{syncing=false;}});}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
  return {open,collections,createCollection,removeCollection,addField,saveItem,removeItem,template,bind,detach,addList,refresh:()=>mutate(()=>{})};
})();
