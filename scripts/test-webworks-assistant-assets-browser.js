'use strict';
const assert=require('node:assert/strict');
module.exports=async function({page,errors,setReply,setReview,reviewRequests}) {
  const panel=page.locator('#webworks-assistant');await panel.waitFor();
  const snapshot=()=>page.evaluate(()=>JSON.stringify({elements:State.peekElements(),order:State.getLayerOrder(),links:State.getProtoLinks(),selection:State.getSelectedIds(),zoom:State.get('zoom'),history:State.get('history').past.length}));
  const local=await page.evaluate(async()=>{
    State.set('elements',{});State.set('layerOrder',[]);State.setProtoLinks([]);State.selectElement(null);State.set('rawPageHtml',null);
    State.addElement({type:'text',label:'Keep heading',text:'Keep this heading',x:20,y:20,width:400,height:60});Canvas.renderAll();
    const canvas=document.createElement('canvas');canvas.width=200;canvas.height=100;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#00aa00';ctx.fillRect(0,0,100,100);ctx.fillStyle='#0000ff';ctx.fillRect(100,0,100,100);
    const raster=await Assets.uploadAsset({name:'Our actual logo.png',src:canvas.toDataURL()});
    const vector=await Assets.uploadAsset({name:'Vector logo.svg',src:'data:image/svg+xml;base64,'+btoa('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><circle cx="12" cy="12" r="10" fill="#00aa00"/></svg>')});
    return {...raster,vectorId:vector.id};
  });
  await panel.locator('#wa-task').selectOption('edit');await panel.locator('#wa-scope-select').selectOption('page');
  const vectorPixels=await page.evaluate(async id=>{
    const controller=new AbortController(),bindings=await WebworksAssistantAssets.resolve({operation:'insert',elements:[{type:'image',props:{assetId:'local:'+id}}]},Assets.getAssets(),Object.create(null),controller.signal,location.origin,{});
    const image=new Image();image.src=bindings['local:'+id].src;await image.decode();
    const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
    return {width:image.naturalWidth,corner:[...ctx.getImageData(0,0,1,1).data],center:[...ctx.getImageData(512,512,1,1).data]};
  },local.vectorId);
  assert.equal(vectorPixels.width,1024);assert.equal(vectorPixels.corner[3],0,'vector logo retains transparency');assert(vectorPixels.center[1]>140,'small vectors rasterize at a useful logo resolution');
  const record={id:'media:photos:assistant-photo',name:'Photo fixture',src:'/media/file/photos/assistant-photo',width:256,height:160,kind:'photo',credit:'Test photographer',sourceUrl:'https://example.org/original-photo',license:'cc-by',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',attribution:'Photo by Test photographer',issuedAt:Date.now(),proof:'f'.repeat(64)};
  const plan={kind:'proposal',operation:'batch',message:'Add the photograph and your logo.',assetCatalog:[record],steps:[
    {operation:'insert',elements:[{type:'image',props:{assetId:record.id,label:'Hero photograph',x:40,y:140,width:600,height:400,alt:'A photograph for the hero',imageFit:'cover'}}]},
    {operation:'insert',elements:[{type:'image',props:{assetId:'local:'+local.id,label:'Our logo',x:1000,y:160,width:200,height:100,alt:'Our logo',imageFit:'contain'}}]},
  ]};
  const ready=()=>({verdict:'ready',message:'Images match the request.',requirements:[{description:'Photo and uploaded logo added; heading preserved.',status:'met',layerIds:[]}],notes:[],coverage:{visual:'available',scene:'complete',textMetrics:'estimated'}});
  async function start(text){await panel.locator('#wa-prompt').fill('Action fixture:'+text);await panel.locator('[data-send]').click();}
  async function done(){await page.waitForFunction(()=>!document.querySelector('#wa-prompt').disabled);}
  const apply=panel.getByRole('button',{name:'Apply changes',exact:true});
  setReply(plan);let release;setReview(()=>new Promise(resolve=>{release=()=>resolve(ready());}));
  const before=await snapshot();await start('use a photo and our uploaded logo');
  await new Promise(resolve=>{const poll=()=>release?resolve():setTimeout(poll,20);poll();});
  assert.equal(await snapshot(),before);assert.equal(await apply.count(),0);
  const request=reviewRequests.at(-1);assert.equal(request.afterContext.elements.filter(row=>row.type==='image').length,2);
  assert.equal(request.afterVisual.status,'available');assert(!JSON.stringify(request.afterContext).includes('data:image/'));
  const pixels=await page.evaluate(async image=>{
    const bitmap=await createImageBitmap(await (await fetch('data:'+image.mimeType+';base64,'+image.data)).blob());
    const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);
    const pixel=(x,y)=>[...ctx.getImageData(Math.floor(x/1440*bitmap.width),Math.floor(y/900*bitmap.height),1,1).data];
    return {photo:pixel(340,340),logoGreen:pixel(1050,210),logoBlue:pixel(1150,210)};
  },request.afterVisual.images[0]);
  assert(pixels.photo[0]>180&&pixels.photo[1]<90,'review image contains actual photo pixels');
  assert(pixels.logoGreen[1]>120&&pixels.logoGreen[0]<80);assert(pixels.logoBlue[2]>180&&pixels.logoBlue[0]<80);
  release();await done();await apply.waitFor();
  await panel.getByText('Images and sources (2)',{exact:true}).click();
  assert.equal(await panel.locator('.wa-asset-thumb').count(),2);assert.equal(await panel.getByRole('link',{name:'View source'}).getAttribute('href'),record.sourceUrl);
  await apply.click();const applied=JSON.parse(await snapshot()),original=JSON.parse(before);
  assert.equal(applied.history,original.history+1);assert.deepEqual(applied.elements[Object.keys(original.elements)[0]],Object.values(original.elements)[0]);
  const photo=Object.values(applied.elements).find(row=>row.assetId===record.id);
  assert(/^data:image\/(png|jpeg);base64,/.test(photo.src));assert.equal(photo.assetSource.license,'cc-by');
  const exported=await page.evaluate(async()=>{const blob=await ExportZip.buildZipBlob('html',{scope:'current',flatRoot:true});return Array.from(new Uint8Array(await blob.arrayBuffer()));});
  const zip=new(require('adm-zip'))(Buffer.from(exported));
  assert(zip.readAsText('IMAGE-SOURCES.txt').includes(record.sourceUrl));assert(zip.readAsText('IMAGE-SOURCES.txt').includes('cc-by'));
  assert(zip.getEntries().some(entry=>/^assets\/.+\.png$/.test(entry.entryName)),'export contains standalone image files');
  for(const entry of zip.getEntries().filter(row=>row.entryName.endsWith('.html'))) {
    const html=zip.readAsText(entry);assert(!/\sstyle\s*=|<style\b|\son[a-z]+\s*=/i.test(html),'image exports retain separate clean HTML/CSS/JS');assert(!/src=["']data:image/.test(html));
  }
  await page.context().route('**/asset-export/**',route=>{
    const name=new URL(route.request().url()).pathname.split('/asset-export/')[1],entry=zip.getEntry(name);
    return entry?route.fulfill({body:zip.readFile(entry),contentType:name.endsWith('.css')?'text/css':name.endsWith('.js')?'application/javascript':name.endsWith('.png')?'image/png':name.endsWith('.jpg')?'image/jpeg':'text/html'}):route.fulfill({status:404,body:''});
  });
  const exportedPage=await page.context().newPage();await exportedPage.setViewportSize({width:1440,height:900});
  await exportedPage.goto(new URL('/asset-export/index.html',page.url()).href);
  const exportedPhoto=exportedPage.getByRole('img',{name:'A photograph for the hero',exact:true});await exportedPhoto.waitFor();
  await exportedPhoto.evaluate(image=>image.decode());const box=await exportedPhoto.boundingBox();
  assert(Math.abs(box.x-40)<1&&Math.abs(box.y-140)<1&&Math.abs(box.width-600)<1&&Math.abs(box.height-400)<1,'exported image preserves its canvas position and size');
  const exportedPixels=await exportedPhoto.evaluate(image=>{const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);return [...ctx.getImageData(Math.floor(canvas.width/2),Math.floor(canvas.height/2),1,1).data];});
  assert(exportedPixels[0]>180&&exportedPixels[1]<90,'exported asset preserves source pixels');
  assert.equal(await exportedPage.locator('[style]').count(),0);await exportedPage.close();
  await page.locator('#btn-undo').click();const undone=JSON.parse(await snapshot());delete undone.history;delete original.history;assert.deepEqual(undone,original);
  await page.locator('#btn-redo').click();
  await page.evaluate(id=>Canvas.selectElement(id),photo.id);await panel.locator('#wa-scope-select').selectOption('selection');
  setReply({kind:'proposal',operation:'edit',message:'Replace the selected image with your logo.',updates:[{id:photo.id,props:{assetId:'local:'+local.id,imageFit:'contain',imageOffsetX:80}}]});setReview(ready);
  const beforeReplacement=await snapshot();await start('replace selected image');await done();await apply.waitFor();assert.equal(await snapshot(),beforeReplacement);await apply.click();
  const replaced=await page.evaluate(id=>State.getElement(id),photo.id);assert.equal(replaced.width,photo.width);assert.equal(replaced.assetId,'local:'+local.id);assert.equal(replaced.imageOffsetX,80);
  await page.locator('#btn-undo').click();assert.equal(await page.evaluate(id=>State.getElement(id).assetId,photo.id),record.id);
  await page.evaluate(()=>State.selectElement(null));await panel.locator('#wa-scope-select').selectOption('page');
  await panel.locator('#wa-task').selectOption('ask');
  const missing={...record,id:'media:photos:missing-choice',name:'Missing choice',src:'/media/file/photos/assistant-missing'};
  setReply({kind:'reply',message:'Here are matching images.',assetCatalog:[missing,record],assetGallery:[missing.id,record.id]});
  const galleryBefore=await snapshot();await start('find a photo for me');await done();
  assert.equal(await snapshot(),galleryBefore);assert.equal(await apply.count(),0);
  assert(await panel.getByText('Image search results',{exact:true}).isVisible());
  const choices=panel.locator('details').filter({has:page.locator('summary', {hasText:'Image search results'})}).last();
  assert.equal(await choices.locator('.wa-asset-thumb').count(),1,'one broken result does not discard readable choices');
  assert.equal(await choices.getByRole('button',{name:'Use image',exact:true}).count(),1);
  assert(await choices.getByText('1 image preview could not load.',{exact:false}).isVisible());
  let chosen;
  setReply(request=>{chosen=request;return {...plan,operation:'insert',steps:undefined,elements:plan.steps[0].elements};});
  await panel.getByRole('button',{name:'Use image',exact:true}).last().click();await done();await apply.waitFor();
  assert.equal(chosen.context.selectedAssetId,record.id);assert(chosen.assetCatalog.some(row=>row.id===record.id));assert.equal(await panel.locator('#wa-task').inputValue(),'edit');
  assert.deepEqual(chosen.context.assetSearchResults,[record.id],'first/second references follow the displayed choices, not failed image slots');
  assert.equal(await snapshot(),galleryBefore,'choosing a search result only creates a preview');
  await panel.getByRole('button',{name:'Discard',exact:true}).click();
  const noChoicesBefore=await snapshot(),noChoicesReviews=reviewRequests.length;
  setReply({kind:'reply',message:'Found images.',assetCatalog:[missing],assetGallery:[missing.id]});
  await start('unreadable choices');await done();assert(await panel.getByText('No image previews could load.',{exact:false}).isVisible());
  assert.equal(await snapshot(),noChoicesBefore);assert.equal(await apply.count(),0);assert.equal(reviewRequests.length,noChoicesReviews);
  const slowChoice={...record,id:'media:photos:slow-choice',src:'/media/file/photos/assistant-slow'};
  setReply({kind:'reply',message:'Found images.',assetCatalog:[record,slowChoice],assetGallery:[record.id,slowChoice.id]});
  const priorGalleries=await panel.getByText('Image search results',{exact:true}).count();
  await start('stop choice loading');await page.waitForFunction(()=>document.querySelector('[data-working]')?.textContent.includes('Loading image search results'));
  await panel.locator('[data-stop]').click();await done();
  assert.equal(await snapshot(),noChoicesBefore);assert.equal(await panel.getByText('Image search results',{exact:true}).count(),priorGalleries,'Stop does not reveal partial results after cancellation');
  setReply({...plan,assetCatalog:[{...record,src:'/media/file/photos/assistant-missing'}]});
  const failedBefore=await snapshot(),reviews=reviewRequests.length;await start('missing image');await done();
  assert.equal(await snapshot(),failedBefore);assert.equal(await apply.count(),0);assert.equal(reviewRequests.length,reviews,'broken imagery never reaches ready preview');
  setReply({...plan,assetCatalog:[{...record,src:'/media/file/photos/assistant-slow'}]});
  await start('stop image loading');await page.waitForFunction(()=>document.querySelector('[data-working]')?.textContent.includes('Loading images'));
  await panel.locator('[data-stop]').click();await done();assert.equal(await snapshot(),failedBefore);assert.equal(await apply.count(),0);
  assert.deepEqual(errors,[]);
  // An image inserted as a separate root must reflow alongside a frame's copy.
  const responsiveSource=await page.evaluate(src=>{
    CanvasFeatures.setActiveBreakpoint('desktop');CanvasFeatures.setAutoFit(true);
    const text={id:'responsive-copy',type:'text',x:80,y:80,width:560,height:160,text:'Empowering tomorrow through education',fontSize:48,fontWeight:700,lineHeight:1.4};
    const elements={
      hero:{id:'hero',type:'frame',x:0,y:0,width:1440,height:540,children:[text]},
      following:{id:'following',type:'frame',x:0,y:540,width:1440,height:320,children:[{...text,id:'following-copy',x:80,y:40,text:'Explore our programmes',fontSize:32}]},
      photograph:{id:'photograph',type:'image',x:800,y:80,width:560,height:360,src,alt:'Responsive hero photograph',imageFit:'cover'}
    };
    State.set('elements',elements);State.set('layerOrder',['hero','following','photograph']);State.set('frameWidth',1440);State.set('frameHeight',900);State.selectElement(null);State.notifyElements();Canvas.renderAll();
    return JSON.stringify(State.peekElements());
  },local.src);
  for(const width of [390,768]) {
    const layout=await page.evaluate(bp=>{
      CanvasFeatures.setActiveBreakpoint(bp);
      return {hero:CanvasFeatures.resolveElement(State.getElement('hero')),photo:CanvasFeatures.resolveElement(State.getElement('photograph')),following:CanvasFeatures.resolveElement(State.getElement('following')),html:CodeGen.generatePage('html'),source:JSON.stringify(State.peekElements())};
    },width===390?'mobile':'tablet');
    assert.equal(layout.source,responsiveSource);
    const copy=layout.hero.children[0];
    assert(layout.photo.x>=layout.hero.x+copy.x+copy.width-1 || layout.photo.y>=layout.hero.y+copy.y+copy.height-1);
    assert(layout.following.y>=layout.hero.y+layout.hero.height-1);
    const exported=await page.context().newPage();
    try {
      await exported.setViewportSize({width,height:1500});await exported.setContent(layout.html);
      const image=exported.getByRole('img',{name:'Responsive hero photograph',exact:true}),copyNode=exported.getByText('Empowering tomorrow through education',{exact:true});
      const imageBox=await image.boundingBox(),copyBox=await copyNode.boundingBox();
      assert(imageBox.x>=copyBox.x+copyBox.width-1 || imageBox.y>=copyBox.y+copyBox.height-1,'exported image clears copy at '+width);
      assert(imageBox.x>=-1&&imageBox.x+imageBox.width<=width+1);
    } finally {await exported.close();}
  }
  for(const bp of ['tablet','mobile']) {
    await page.evaluate(bp=>{
      CanvasFeatures.setActiveBreakpoint('desktop');State.set('elements',{});State.set('layerOrder',[]);State.selectElement(null);State.set('frameWidth',1440);State.set('frameHeight',900);State.notifyElements();
      CanvasFeatures.setActiveBreakpoint(bp);Canvas.renderAll();
    },bp);
    await panel.locator('#wa-task').selectOption('create');await panel.locator('#wa-scope-select').selectOption('page');
    const width=bp==='mobile'?390:768;
    setReply({kind:'proposal',operation:'insert',message:'Create a hospital login design for this device.',height:1400,elements:[{type:'frame',props:{x:0,y:0,width,height:1200,label:'Hospital login'},children:[{type:'text',props:{x:24,y:40,width:width-48,height:64,text:'Hospital portal',fontSize:32}},{type:'rect',props:{x:24,y:300,width:width-48,height:48,text:'Sign in',fill:'#1652f0',textColor:'#ffffff'}}]}]});
    setReview(ready);
    const beforeCreation=await snapshot();await start('create a hospital login page');await done();await apply.waitFor();assert.equal(await snapshot(),beforeCreation);
    assert.equal(reviewRequests.at(-1).afterContext.page.breakpoint,bp);
    await apply.click();
    const created=await page.evaluate(()=>({root:State.getLayerOrder()[0],elements:structuredClone(State.peekElements())}));
    const frame=created.elements[created.root],button=frame.children[1];
    assert.equal(frame.responsive[bp].width,width);
    assert(await page.evaluate(bp=>CanvasFeatures.getAutoLayoutHeight(bp)>=1200,bp),'authored device height survives artboard resolution');
    await panel.locator('#wa-task').selectOption('edit');
    setReply({kind:'proposal',operation:'edit',message:'Update the current device sign-in button.',updates:[{id:button.id,props:{text:'Log in',fill:'#14532d'}}]});
    await start('change the sign-in button to Log in and green');await done();await apply.waitFor();await apply.click();
    const edited=await page.evaluate(id=>({raw:structuredClone(State.getElement(id)),resolved:CanvasFeatures.resolveElement(State.getElement(id)),html:CodeGen.generatePage('html')}),created.root);
    assert.equal(edited.raw.children[1].text,'Sign in','base copy is preserved');
    assert.equal(edited.resolved.children[1].text,'Log in');assert.equal(edited.resolved.children[1].fill,'#14532d');
    const exported=await page.context().newPage();
    try {await exported.setViewportSize({width,height:1000});await exported.setContent(edited.html);assert(await exported.getByText('Log in',{exact:true}).isVisible());}
    finally {await exported.close();}
    await page.locator('#btn-undo').click();assert.equal(await page.evaluate(id=>CanvasFeatures.resolveElement(State.getElement(id)).children[1].text,created.root),'Sign in');
    await page.locator('#btn-undo').click();assert.equal(await page.evaluate(()=>State.getLayerOrder().length),0);
    await page.locator('#btn-redo').click();assert.equal(await page.evaluate(()=>State.getLayerOrder().length),1);
  }
  await panel.locator('[data-close]').click();
  const editRoot=await page.evaluate(()=>State.getLayerOrder()[0]);
  await page.locator('.canvas-element[data-element-id="'+editRoot+'"]').dblclick({force:true});
  assert(await page.evaluate(()=>!!State.getActiveFrameEdit()),'double-click enters generated frame contents');
  const proxy=await page.evaluate(()=>State.getSelectedIds()[0]);
  assert(await page.evaluate(id=>!!State.getElement(id)?._groupChild,proxy));
  assert.equal(await page.locator('#typo-textwrap').isDisabled(),false,'generated text retains manual wrapping controls');
  const content=page.locator('#content-text-input');await content.waitFor({state:'visible'});await content.fill('Manually edited hospital portal');await content.dispatchEvent('change');
  const savedWhileOpen=await page.evaluate(()=>State.captureDocument());
  assert(!Object.values(savedWhileOpen.elements).some(node=>node._groupChild),'saving an open edit session contains no temporary layers');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(id=>CanvasFeatures.resolveElement(State.getElement(id)).children[0].text,editRoot),'Manually edited hospital portal');
  await page.locator('#btn-undo').click();
  assert.equal(await page.evaluate(id=>CanvasFeatures.resolveElement(State.getElement(id)).children[0].text,editRoot),'Hospital portal');
  await page.locator('#btn-redo').click();
  assert.equal(await page.evaluate(id=>CanvasFeatures.resolveElement(State.getElement(id)).children[0].text,editRoot),'Manually edited hospital portal');
  await page.evaluate(()=>Panel.setSidebarTab('layers'));
  await page.locator('#layers-list [data-layer-id="'+editRoot+'"] [data-layer-action="edit-contents"]').click({force:true});
  assert(await page.evaluate(()=>!!State.getActiveFrameEdit()),'Layers panel opens frame contents');
  await page.keyboard.press('Escape');
  await page.evaluate(()=>{
    CanvasFeatures.setActiveBreakpoint('desktop');State.set('elements',{outer:{id:'outer',type:'frame',x:20,y:20,width:600,height:500,children:[{id:'inner',type:'frame',x:30,y:40,width:400,height:250,children:[{id:'deep',type:'text',x:20,y:20,width:260,height:50,text:'Nested original',fontSize:24}]}]}});State.set('layerOrder',['outer']);State.selectElement(null);State.notifyElements();Canvas.renderAll();
  });
  await page.locator('.canvas-element[data-element-id="outer"]').dblclick({force:true});
  const innerProxy=await page.evaluate(()=>State.getSelectedIds()[0]);
  await page.locator('.canvas-element[data-element-id="'+innerProxy+'"]').dblclick({force:true});
  assert.equal(await page.evaluate(()=>State.getActiveFrameEdit()?.targetId),'inner','nested frames can be entered without losing ownership');
  await content.fill('Nested manual edit');await content.dispatchEvent('change');
  await page.locator('#btn-undo').click();
  assert.equal(await page.evaluate(()=>State.getElement('outer').children[0].children[0].text),'Nested original');
  assert.equal(await page.evaluate(()=>State.getActiveFrameEdit()),null);
  await page.locator('#btn-redo').click();
  assert.equal(await page.evaluate(()=>State.getElement('outer').children[0].children[0].text),'Nested manual edit');
  assert.equal(await page.evaluate(()=>State.getElement('outer').width),600,'editing children preserves frame bounds');
  const manualExport=await page.context().newPage();
  try {await manualExport.setViewportSize({width:1440,height:900});await manualExport.setContent(await page.evaluate(()=>CodeGen.generatePage('html')));assert(await manualExport.getByText('Nested manual edit',{exact:true}).isVisible());}
  finally {await manualExport.close();}
  await page.locator('.wa-header-trigger').click();
  for(const bp of ['tablet','mobile']) {
    const beforeActions=await page.evaluate(bp=>{
      CanvasFeatures.setActiveBreakpoint('desktop');
      const elements=Object.fromEntries(['a','b','c'].map((id,i)=>[id,{id,type:'rect',x:80+i*200,y:100,width:100,height:60,text:id,responsive:{tablet:{x:20+i*140},mobile:{x:20+i*110,width:90}}}]));
      State.set('elements',elements);State.set('layerOrder',['a','b','c']);State.setProtoLinks([{id:'remove-link',sourceId:'c',targetFrameId:'a'}]);State.selectElement(null);State.notifyElements();CanvasFeatures.setActiveBreakpoint(bp);Canvas.renderAll();
      return {elements:structuredClone(State.peekElements()),history:State.get('history').past.length};
    },bp);
    await panel.locator('#wa-task').selectOption('edit');await panel.locator('#wa-scope-select').selectOption('page');
    setReply({kind:'proposal',operation:'batch',message:'Delete one shared layer, duplicate a card, group the originals and align for this device.',steps:[
      {operation:'delete',deleteIds:['c']},{operation:'duplicate',action:{ids:['a'],dx:120,dy:120},as:'copy'},
      {operation:'group',action:{ids:['a','b']},as:'joined'},
      {operation:'align',action:{ids:['$joined','$copy'],direction:'left',reference:'selection'}}
    ]});
    await start('delete, duplicate, group and align these cards');await done();await apply.waitFor();
    assert.deepEqual(await page.evaluate(()=>State.peekElements()),beforeActions.elements,'shared layer actions remain unapplied during review');
    await apply.click();
    const result=await page.evaluate(()=>({elements:State.peekElements(),order:State.getLayerOrder(),links:State.getProtoLinks(),history:State.get('history').past.length}));
    assert.equal(result.order.length,2);assert(!result.elements.c);assert.equal(result.links.length,0);assert.equal(result.history,beforeActions.history+1);
    const group=Object.values(result.elements).find(node=>node.type==='group');assert.equal(group.children[1].x,200,'shared grouping preserves desktop child positions');
    await page.locator('#btn-undo').click();assert.deepEqual(await page.evaluate(()=>State.peekElements()),beforeActions.elements);
    await page.locator('#btn-redo').click();assert.equal(await page.evaluate(()=>State.getLayerOrder().length),2);
  }
  await require('./test-frame-edit-visibility')(page);
  assert.deepEqual(errors,[]);
  console.log('AI assets/device browser: image workflows, device creation/editing, generated-frame double-click and Layers selection, manual properties, safe save and Undo/Redo passed');
};
