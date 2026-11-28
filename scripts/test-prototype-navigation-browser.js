'use strict';
const assert=require('node:assert/strict');
module.exports=async(page,errors)=>{
  const fixture=await page.evaluate(()=>{
    State.getLayerOrder().slice().forEach(id=>State.deleteElement(id));State.setProtoLinks([]);
    const home=State.getActivePageId();State.renamePage(home,'Home');
    const next=State.addPage('Details');State.switchPage(next.id);
    State.addElement({type:'text',text:'Details screen',label:'Details screen',x:40,y:40,width:250,height:60,fontSize:28});
    State.switchPage(home);
    const open={id:'prototype-open',type:'rect',label:'Open dialog',text:'Open dialog',x:24,y:24,width:180,height:50,fill:'#234fdd',textColor:'#ffffff'};
    const nav={id:'prototype-next',type:'rect',label:'Next screen',text:'Next screen',x:24,y:100,width:180,height:50,fill:'#234fdd',textColor:'#ffffff'};
    const root=State.addElement({type:'frame',label:'Home screen',x:0,y:0,width:360,height:300,fill:'#ffffff',children:[open,nav]});
    const dialog=State.addElement({type:'frame',label:'Confirmation',x:400,y:0,width:300,height:200,fill:'#eef2ff',autoLayout:{enabled:true,direction:'column',gap:16,padding:{top:24,right:24,bottom:24,left:24}},children:[{id:'prototype-close',type:'rect',label:'Close dialog',text:'Close dialog',x:24,y:80,width:180,height:50,fill:'#234fdd',textColor:'#ffffff'}]});
    State.addProtoLink({sourceId:open.id,trigger:'click',action:'overlay',targetFrameId:dialog.id,overlayPosition:'bottom',overlayBackground:'rgba(20,30,60,0.5)'});
    State.addProtoLink({sourceId:'prototype-close',trigger:'click',action:'close_overlay'});
    State.addProtoLink({sourceId:nav.id,trigger:'click',action:'navigate_page',targetPageId:next.id});
    State.loadSnapshot(State.captureDocument());Canvas.renderAll();return {home,next:next.id,root:root.id,dialog:dialog.id};
  });
  await page.evaluate(()=>Panel.renderInteractions('prototype-close'));
  assert.equal(await page.locator('#interactions-list [aria-label="Interaction action"]').inputValue(),'close_overlay');
  await page.locator('#btn-preview').click();
  const preview=page.frameLocator('#lcr-iframe');
  await preview.locator('[data-more-id="prototype-open"]').click();
  await preview.getByRole('dialog').waitFor();
  await preview.getByRole('dialog').locator('[data-more-id="prototype-close"]').click();
  await preview.getByRole('dialog').waitFor({state:'detached'});
  await preview.locator('[data-more-id="prototype-open"]').click();await page.keyboard.press('Escape');
  await preview.getByRole('dialog').waitFor({state:'detached'});
  await preview.locator('[data-more-id="prototype-next"]').click();await preview.getByText('Details screen',{exact:true}).waitFor();
  console.log('Prototype preview flow passed');
  await page.locator('#lcr-close-btn').click();
  await page.evaluate(id=>State.switchPage(id),fixture.home);
  const bytes=await page.evaluate(async()=>Array.from(new Uint8Array(await (await ExportZip.buildZipBlob('html',{scope:'full',flatRoot:true})).arrayBuffer())));
  const zip=new(require('adm-zip'))(Buffer.from(bytes));const origin=new URL(page.url()).origin;
  await page.context().route(origin+'/prototype-export/**',route=>{
    const name=new URL(route.request().url()).pathname.split('/prototype-export/')[1],entry=zip.getEntry(name);
    return route.fulfill(entry?{body:zip.readFile(entry),contentType:name.endsWith('.js')?'application/javascript':name.endsWith('.css')?'text/css':'text/html'}:{status:404,body:name});
  });
  const exported=await page.context().newPage();exported.on('pageerror',e=>errors.push(e.message)); 
  for(const width of [1440,768,390]){
    console.log('Checking prototype export at '+width+'px');
    await exported.setViewportSize({width,height:900});await exported.goto(origin+'/prototype-export/index.html');
    const open=exported.locator('[data-more-id="prototype-open"]');await open.focus();await exported.keyboard.press('Enter');
    const dialog=exported.getByRole('dialog');await dialog.waitFor();assert.equal(await dialog.evaluate(el=>getComputedStyle(el).display),'flex','Dialog preserves its auto layout');
    await exported.keyboard.press('Tab');assert.equal(await dialog.evaluate(el=>el.contains(document.activeElement)),true,'Tab stays inside dialog');
    const box=await dialog.boundingBox();assert(box.x>=0&&box.x+box.width<=width+1,'Dialog fits viewport');
    await dialog.locator('[data-more-id="prototype-close"]').click();await dialog.waitFor({state:'detached'});
    await open.click();await exported.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
    assert.equal(await open.evaluate(el=>el===document.activeElement),true,'Focus returns to opening button');
    await open.click();await exported.locator('#more-prototype-overlay').click({position:{x:2,y:2}});await dialog.waitFor({state:'detached'});
    assert.equal(await exported.locator('[style]').count(),0,'Export interactions use stylesheet rules');
    await exported.locator('[data-more-id="prototype-next"]').click();await exported.getByText('Details screen',{exact:true}).waitFor();
  }
  await exported.close();assert.deepEqual(errors,[]);
  console.log('Prototype navigation: nested buttons, page navigation, exported overlays at three widths, close action, Escape, backdrop and focus restoration passed');
};
