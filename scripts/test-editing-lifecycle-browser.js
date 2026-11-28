'use strict';
const assert=require('node:assert/strict');
module.exports=async(page,errors)=>{
  const templates=require('../src/lib/nativeTemplateCatalog').templates();
  for(const template of templates)for(const bp of ['desktop','tablet','mobile']){
    const input=await page.evaluate(({document,bp})=>{
      if(State.getActiveGroupId())State.exitGroupEdit();CanvasFeatures.setActiveBreakpoint('desktop',{silent:true});
      NativeLibrary.apply(document);CanvasFeatures.setAutoFit(false);
      const root=ComponentPresets.native('Card');delete root.designPreset; // Exercise ordinary frame navigation; preset direct clicks have their own suite.
      root.x=40;root.y=120;root.height=380;
      const nested={id:'lifecycle-nested',type:'frame',label:'Nested card',x:16,y:280,width:300,height:70,fill:'#edf3ef',children:[{id:'lifecycle-copy',type:'text',label:'Nested text',text:'Nested desktop',x:12,y:16,width:260,height:36,fontSize:16,textColor:'#172033'}]};
      root.children.push(nested);
      for(const device of ['tablet','mobile']){
        root.responsive[device]={...root.responsive[device],x:24,y:100,height:device==='mobile'?460:380};
        root.responsive[device].children.push({...JSON.parse(JSON.stringify(nested)),width:root.responsive[device].width-32,children:[{...nested.children[0],text:'Nested '+device}]});
      }
      root.responsive.mobile.children.push({id:'only-phone-frame',type:'frame',label:'Mobile extra',x:16,y:366,width:300,height:70,fill:'#f1eee7',children:[{id:'only-phone-copy',type:'text',text:'Mobile-only original',x:12,y:16,width:260,height:36,fontSize:16,textColor:'#172033'}]});
      const added=State.addElement(root);State.updateElementSilent(added.id,{...root,id:added.id});
      CanvasFeatures.setActiveBreakpoint(bp,{silent:true});Canvas.renderAll();Canvas.selectElement(added.id);Canvas.zoomToSelection();
      return {id:added.id,titleId:root.children.find(c=>c.type==='text').id};
    },{document:JSON.parse(template.code),bp});
    const root=page.locator('.canvas-element[data-element-id="'+input.id+'"]');
    await root.dblclick({force:true});
    assert(await page.evaluate(()=>!!State.getActiveFrameEdit()),'real frame double-click opens contents');
    const titleProxy=await page.evaluate(original=>{const proxy=Object.values(State.peekElements()).find(e=>e._origChildId===original);Canvas.selectElement(proxy.id);return proxy.id;},input.titleId);
    const edited='Edited '+template.id+' '+bp;
    await page.locator('#content-text-input').fill(edited);await page.locator('#content-text-input').dispatchEvent('change');
    const nestedProxy=await page.evaluate(()=>{document.activeElement?.blur();const proxy=Object.values(State.peekElements()).find(e=>e._origChildId==='lifecycle-nested');Canvas.selectElement(proxy.id);return proxy.id;});
    await page.locator('.canvas-element[data-element-id="'+nestedProxy+'"]').dblclick({force:true});
    const child=await page.evaluate(()=>{const proxy=Object.values(State.peekElements()).find(e=>e._origChildId==='lifecycle-copy');if(!proxy)throw Error('Nested text was not selectable');Canvas.selectElement(proxy.id);return proxy.id;});
    await page.keyboard.press('Delete');await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(id=>FrameEdit.find(CanvasFeatures.resolveElement(State.getElement(id)),'lifecycle-nested').node.children.length,input.id),0,'deleted child stays deleted after exiting frame');
    await page.locator('#btn-undo').click();
    assert.equal(await page.evaluate(id=>FrameEdit.find(CanvasFeatures.resolveElement(State.getElement(id)),'lifecycle-copy').node.text,input.id),'Nested '+bp);
    await page.locator('#btn-redo').click();assert.equal(await page.evaluate(id=>FrameEdit.find(CanvasFeatures.resolveElement(State.getElement(id)),'lifecycle-nested').node.children.length,input.id),0);
    await page.locator('#btn-undo').click();
    if(bp==='mobile'){
      await page.evaluate(id=>{Canvas.selectElement(id);Canvas.zoomToSelection();},input.id);
      await root.dblclick({force:true});
      const phoneProxy=await page.evaluate(()=>{const proxy=Object.values(State.peekElements()).find(n=>n._origChildId==='only-phone-frame');Canvas.selectElement(proxy.id);return proxy.id;});
      await page.locator('.canvas-element[data-element-id="'+phoneProxy+'"]').dblclick({force:true});
      await page.evaluate(()=>{const proxy=Object.values(State.peekElements()).find(n=>n._origChildId==='only-phone-copy');if(!proxy)throw Error('Mobile-only nested frame could not be edited');Canvas.selectElement(proxy.id);});
      await page.locator('#content-text-input').fill('Mobile-only edited');await page.locator('#content-text-input').dispatchEvent('change');await page.keyboard.press('Escape');
      assert.equal(await page.evaluate(id=>FrameEdit.find(CanvasFeatures.resolveElement(State.getElement(id)),'only-phone-copy').node.text,input.id),'Mobile-only edited');
      assert.equal(await page.evaluate(id=>!!FrameEdit.find(State.getElement(id),'only-phone-frame'),input.id),false,'mobile-only editing does not add a desktop frame');
    }
    await page.evaluate(id=>{document.activeElement?.blur();Canvas.selectElement(id);},input.id);await page.keyboard.press('Control+d');
    const copyId=await page.evaluate(()=>State.getSelectedIds()[0]);assert.notEqual(copyId,input.id);
    const targets=await page.evaluate(({id,copyId})=>{
      const extra=State.addElement({type:'rect',label:'Second delete target',x:20,y:20,width:60,height:30,fill:'#3157d5'});
      const locked=State.addElement({type:'rect',label:'Locked layer',x:20,y:60,width:60,height:30,fill:'#64748b',locked:true});
      const copied=State.getElement(copyId);State.updateElementSilent(id,{link:'#more-'+copied.children[0].id});
      State.addProtoLink({sourceId:State.getElement(id).children.find(n=>n.type==='text').id,action:'scroll',scrollTargetId:copied.children[0].id});
      if(copied.responsive.mobile.children.some(n=>n.label==='Mobile extra'))State.addProtoLink({sourceId:extra.id,action:'scroll',scrollTargetId:copied.responsive.mobile.children.find(n=>n.label==='Mobile extra').id});
      State.setSelectedIds([copyId,extra.id,locked.id]);Canvas.renderAll();
      return {extra:extra.id,locked:locked.id,before:JSON.stringify(State.peekElements()),links:JSON.stringify(State.getProtoLinks())};
    },{id:input.id,copyId});
    await page.keyboard.press('Delete');
    assert.equal(await page.evaluate(id=>!!State.getElement(id),copyId),false);assert.equal(await page.evaluate(id=>!!State.getElement(id),targets.extra),false);assert(await page.evaluate(id=>!!State.getElement(id),targets.locked));
    assert.equal(await page.evaluate(id=>State.getElement(id).link,input.id),null,'deleting a target clears surviving canvas anchors');
    await page.locator('#btn-undo').click();assert.equal(await page.evaluate(()=>JSON.stringify(State.peekElements())),targets.before,'one Undo restores a complete selection');assert.equal(await page.evaluate(()=>JSON.stringify(State.getProtoLinks())),targets.links);
    await page.locator('#btn-redo').click();assert.equal(await page.evaluate(id=>!!State.getElement(id),copyId),false);
    await page.locator('#btn-undo').click();
    const saved=await page.evaluate(()=>JSON.parse(JSON.stringify(State.captureDocument())));
    assert(!Object.values(saved.elements).some(n=>n._groupChild),'saved document has no selection proxies');
    await page.evaluate(({saved,bp,id})=>{State.loadSnapshot(saved);CanvasFeatures.setActiveBreakpoint(bp,{silent:true});Canvas.renderAll();Canvas.selectElement(id);Canvas.zoomToSelection();},{saved,bp,id:input.id});
    const html=await page.evaluate(()=>CodeGen.generatePage('html'));
    const exported=await page.context().newPage();
    try{
      await exported.setViewportSize({width:bp==='desktop'?1440:bp==='tablet'?768:390,height:900});await exported.setContent(html);
      assert.equal(await exported.getByText(edited,{exact:true}).count(),2,'edited source and copied card survive export');
      assert.equal(await exported.getByText('Nested '+bp,{exact:true}).count(),2,'restored nested children survive export');
      if(bp==='mobile')assert.equal(await exported.getByText('Mobile-only edited',{exact:true}).count(),2);
      if(template.id===templates[0].id){await exported.locator('[data-more-id="'+input.id+'"]').scrollIntoViewIfNeeded();await exported.screenshot({path:'/tmp/editing-lifecycle-'+bp+'.png'});}
    }finally{await exported.close();}
  }
  const scene=await page.evaluate(()=>{
    CanvasFeatures.setActiveBreakpoint('desktop',{silent:true});if(State.getActiveGroupId())State.exitGroupEdit();State.clearCanvasSilent();State.setProtoLinks([]);
    const current=State.getActivePage();current.assistantSiteId='lifecycle-site';
    const second=State.addPage('Keep this page');second.assistantSiteId='lifecycle-site';second.elements={'keep':{id:'keep',type:'text',text:'Another page',x:20,y:20,width:200,height:40}};second.layerOrder=['keep'];
    const first=State.addElement({type:'rect',x:20,y:20,width:100,height:60}),last=State.addElement({type:'rect',x:140,y:20,width:100,height:60});
    State.addProtoLink({sourceId:first.id,action:'scroll',scrollTargetId:last.id});
    Canvas.renderAll();State.setSelectedIds([first.id,last.id]);Canvas.zoomToSelection();document.activeElement?.blur();
    return {ids:[first.id,last.id],active:current.id,other:second.id,pages:State.getPages().length};
  });
  await page.locator('.canvas-element[data-element-id="'+scene.ids[0]+'"]').click({button:'right',force:true});
  assert.equal(await page.evaluate(()=>State.getSelectedIds().length),2,'right-click preserves the current selection');
  await page.locator('#context-menu [data-action="delete"]').click();
  assert.equal(await page.evaluate(()=>State.getLayerOrder().length),0,'context menu deletes the full selected batch');
  await page.locator('#btn-undo').click();assert.equal(await page.evaluate(()=>State.getLayerOrder().length),2);
  await page.keyboard.press('Delete');
  assert.equal(await page.evaluate(()=>State.getPages().length),scene.pages,'deleting the final layers keeps every page');
  assert.equal(await page.evaluate(()=>State.getActivePageId()),scene.active);
  assert.equal(await page.evaluate(()=>State.getLayerOrder().length),0);
  await page.locator('#btn-undo').click();assert.equal(await page.evaluate(()=>State.getLayerOrder().length),2);assert.equal(await page.evaluate(()=>State.getProtoLinks().length),1);
  // Clear canvas uses the real confirmation/menu handler and one Undo step too.
  await page.evaluate(()=>{MoreDialog.confirm=async()=>true;State.updateElementSilent(State.getLayerOrder()[0],{locked:true});document.querySelector('#context-menu [data-action="clear-canvas"]').click();});
  await page.waitForFunction(()=>State.getLayerOrder().length===0);
  assert.equal(await page.evaluate(()=>State.getPages().length),scene.pages);
  assert.equal(await page.evaluate(()=>State.getActivePageId()),scene.active);
  await page.locator('#btn-undo').click();assert.equal(await page.evaluate(()=>State.getLayerOrder().length),2);assert.equal(await page.evaluate(()=>State.getProtoLinks().length),1);
  assert.equal(await page.evaluate(id=>State.get('pages').find(p=>p.id===id).elements.keep.text,scene.other),'Another page');
  assert.deepEqual(errors,[]);console.log('Editing lifecycle browser: three native templates × three devices; actual nested selection/deletion, device-only editing, duplicate identities, atomic multi-delete, locks, Undo/Redo, persistence and HTML export passed');
};
