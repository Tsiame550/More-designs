'use strict';
const assert=require('node:assert/strict');
module.exports=async(page,errors)=>{
  const origin=new URL(page.url()).origin;
  for(const bp of ['desktop','tablet','mobile']){
    const before=await page.evaluate(bp=>{
      if(State.getActiveGroupId())State.exitGroupEdit();CanvasFeatures.setActiveBreakpoint('desktop',{silent:true});CanvasFeatures.setAutoFit(false);State.clearCanvasSilent();State.setProtoLinks([]);
      let clipboard='';Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{clipboard=text;},read:async()=>[{types:['text/plain'],getType:async()=>new Blob([clipboard],{type:'text/plain'})}]}});
      const label={id:'card-label',type:'text',x:20,y:24,width:240,height:50,fontSize:22,textColor:'#151729',text:'Desktop original',link:'#more-card-body'};
      const body={id:'card-body',type:'frame',x:20,y:100,width:220,height:80,fill:'#c8ddf6',children:[{id:'deep-copy',type:'text',text:'Depth desktop',x:12,y:12,width:196,height:35,fontSize:16}]};
      const desktopNote={id:'desktop-note',type:'text',text:'Desktop note',x:20,y:210,width:230,height:40,fontSize:14};
      const source=State.addElement({type:'frame',label:'Responsive card',x:80,y:80,width:420,height:280,fill:'#f7f3ed',children:[label,body,desktopNote],responsive:{tablet:{x:30,y:90,width:340,children:[{...label,text:'Tablet original'},{...body,children:[{...body.children[0],text:'Depth tablet'}]}]},mobile:{x:24,y:70,width:300,children:[{...label,text:'Mobile original'},{...body,children:[{...body.children[0],text:'Depth mobile'}]},{id:'mobile-caption',type:'text',text:'Mobile note',x:20,y:210,width:230,height:40,fontSize:14}]}}});
      State.addProtoLink({sourceId:'mobile-caption',action:'scroll',scrollTargetId:'card-body'});
      CanvasFeatures.setActiveBreakpoint(bp,{silent:true});Canvas.renderAll();Canvas.selectElement(source.id);State.get('history').past.length=0;State.get('history').future.length=0;
      return {id:source.id,elements:JSON.stringify(State.peekElements()),links:JSON.stringify(State.getProtoLinks()),view:CanvasFeatures.resolveElement(source)};
    },bp);
    await page.keyboard.press('Control+d');
    const copied=await page.evaluate(id=>({copy:State.getElement(State.getSelectedIds()[0]),count:State.getLayerOrder().length,source:State.getElement(id)}),before.id);
    assert.equal(copied.count,2);assert.notEqual(copied.copy.id,before.id);const copyId=copied.copy.id;
    assert.notEqual(copied.copy.children[0].id,'card-label');assert.equal(copied.copy.responsive.mobile.children[0].id,copied.copy.children[0].id);
    const pose=await page.evaluate(id=>CanvasFeatures.resolveElement(State.getElement(id)),copyId);assert.equal(pose.x,before.view.x+20);assert.equal(pose.y,before.view.y+20);
    await page.locator('#btn-undo').click();assert.equal(await page.evaluate(()=>JSON.stringify(State.peekElements())),before.elements);assert.equal(await page.evaluate(()=>JSON.stringify(State.getProtoLinks())),before.links);
    await page.locator('#btn-redo').click();assert.equal(await page.evaluate(()=>State.getLayerOrder().length),2);
    // Edit a real copied child using the native inspector while the frame is open.
    await page.evaluate(id=>{Canvas.selectElement(id);if(!State.enterFrameEdit(id))throw Error('Copy frame cannot be entered');Canvas.renderAll();const child=Object.values(State.peekElements()).find(n=>n._groupChild&&n.type==='text');Canvas.selectElement(child.id);},copyId);
    await page.locator('#content-text-input').fill('Edited copy on '+bp);await page.locator('#content-text-input').dispatchEvent('change');
    const saved=await page.evaluate(()=>JSON.parse(JSON.stringify(State.captureDocument())));assert(!Object.values(saved.elements).some(n=>n._groupChild));
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(id=>CanvasFeatures.resolveElement(State.getElement(id)).children[0].text,copyId),'Edited copy on '+bp);
    assert.equal(await page.evaluate(id=>CanvasFeatures.resolveElement(State.getElement(id)).children[0].text,before.id),before.view.children[0].text,'editing a copied frame never edits its source');
    if(bp==='desktop')assert.equal(await page.evaluate(id=>State.getElement(id).responsive.mobile.children[0].text,copyId),'Mobile original','desktop edit preserves copied mobile text');
    await page.locator('#btn-undo').click();assert.equal(await page.evaluate(id=>CanvasFeatures.resolveElement(State.getElement(id)).children[0].text,copyId),before.view.children[0].text);
    await page.locator('#btn-redo').click();assert.equal(await page.evaluate(id=>CanvasFeatures.resolveElement(State.getElement(id)).children[0].text,copyId),'Edited copy on '+bp);
    // Reload a saved document and compare the generated browser output at the same width.
    await page.evaluate(saved=>State.loadSnapshot(saved),saved);await page.evaluate(bp=>{CanvasFeatures.setActiveBreakpoint(bp,{silent:true});Canvas.renderAll();},bp);
    const html=await page.evaluate(()=>CodeGen.generatePage('html'));const preview=await page.context().newPage();
    try{await preview.setViewportSize({width:bp==='desktop'?1440:bp==='tablet'?768:390,height:900});await preview.setContent(html);assert(await preview.getByText('Edited copy on '+bp,{exact:true}).isVisible());assert.equal(await preview.locator('[data-more-id=mobile-caption]').isVisible(),bp==='mobile','device-only content matches the canvas');assert.equal(await preview.locator('[data-more-id=desktop-note]').isVisible(),bp==='desktop','omitted device children remain hidden');assert.equal(await preview.getByText('Depth '+bp,{exact:true}).count(),2,'nested device content matches for original and copy');assert(await preview.getByText(before.view.children[0].text,{exact:true}).isVisible(),bp+': original exported copy missing; body='+await preview.locator('body').innerText());}finally{await preview.close();}
    const output=await page.evaluate(async()=>Array.from(new Uint8Array(await(await ExportZip.buildZipBlob('html',{scope:'current',flatRoot:true,includeJS:true})).arrayBuffer())));
    const zip=new(require('adm-zip'))(Buffer.from(output)),files=new Map(zip.getEntries().filter(entry=>!entry.isDirectory).map(entry=>[entry.entryName,zip.readFile(entry)]));
    const prefix='/__editing-export/'+bp+'/';await page.context().route(origin+prefix+'**',route=>{const key=decodeURIComponent(new URL(route.request().url()).pathname.slice(prefix.length)),body=files.get(key);return body?route.fulfill({contentType:({html:'text/html',css:'text/css',js:'application/javascript'})[key.split('.').at(-1)]||'application/octet-stream',body}):route.fulfill({status:404,body:'Missing export asset'});});
    const exported=await page.context().newPage();try{
      await exported.setViewportSize({width:bp==='desktop'?1440:bp==='tablet'?768:390,height:900});await exported.goto(origin+prefix+'index.html');
      assert(await exported.getByText('Edited copy on '+bp,{exact:true}).isVisible());assert(await exported.getByText(before.view.children[0].text,{exact:true}).isVisible());assert.equal(await exported.getByText('Depth '+bp,{exact:true}).count(),2);
      const positions=await exported.evaluate(({source,copy})=>{const a=document.querySelector('[data-more-id="'+source+'"]')?.getBoundingClientRect(),b=document.querySelector('[data-more-id="'+copy+'"]')?.getBoundingClientRect();return {dx:b.x-a.x,dy:b.y-a.y};},{source:before.id,copy:copyId});assert(Math.abs(positions.dx-20)<1);assert(Math.abs(positions.dy-20)<1);
    }finally{await exported.close();}
    // Paste in place retains the device pose and remaps device-only interactions.
    await page.evaluate(id=>Canvas.selectElement(id),before.id);await page.keyboard.press('Control+c');await page.keyboard.press('Control+Shift+V');await page.waitForFunction(()=>State.getLayerOrder().length===3);
    const pasted=await page.evaluate(()=>{const n=State.getElement(State.getSelectedIds()[0]);return {node:n,view:CanvasFeatures.resolveElement(n),links:State.getProtoLinks()};});
    assert.equal(pasted.view.x,before.view.x);assert.equal(pasted.view.y,before.view.y);const mobileId=pasted.node.responsive.mobile.children[2].id;assert(pasted.links.some(link=>link.sourceId===mobileId&&link.scrollTargetId===pasted.node.children[1].id));
    await page.locator('#btn-undo').click();assert.equal(await page.evaluate(()=>State.getLayerOrder().length),2);await page.locator('#btn-redo').click();assert.equal(await page.evaluate(()=>State.getLayerOrder().length),3);
  }
  await require('./test-frame-edit-visibility')(page);
  assert.deepEqual(errors,[]);console.log('Editing stability: real duplicate/paste, device poses and identities, copied-child inspector edits, exact Undo/Redo, save/reload, rendered output and frame visibility passed at three breakpoints.');
};
