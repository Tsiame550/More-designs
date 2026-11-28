'use strict';
const assert=require('node:assert/strict');
module.exports=async(page,errors)=>{
  const settle=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  async function position(id,label){await settle();return page.evaluate(({id,label})=>{
    const root=FrameEdit.layoutTree(CanvasFeatures.resolveElement(State.getElement(id))),geometry=LayerActions.describe({elements:{[id]:root},order:[id]});
    let target=root;function walk(n){if(n.text===label&&label)target=n;(n.children||[]).forEach(walk);}walk(root);
    const b=geometry.get(target.id).bounds,s=document.getElementById('canvas-surface').getBoundingClientRect(),z=Canvas.getZoom()/100;
    return {x:s.left+(b.x+(label?Math.min(30,b.width/2):5))*z,y:s.top+(b.y+(label?12:8))*z,z};
  },{id,label});}
  async function blank(){await settle();const p=await page.evaluate(()=>{const s=document.getElementById('canvas-surface').getBoundingClientRect(),z=Canvas.getZoom()/100;return {x:s.left+300*z,y:s.top+550*z};});await page.mouse.click(p.x,p.y);await settle();}
  for(const name of ['Button','Toggle','Card'])for(const bp of ['desktop','tablet','mobile'])for(const label of name==='Button'?[null,'Get started']:[null]){
    const fixture=await page.evaluate(({name,bp})=>{
      if(State.getActiveGroupId())State.exitGroupEdit();CanvasFeatures.setActiveBreakpoint('desktop',{silent:true});State.clearCanvasSilent();State.setProtoLinks([]);CanvasFeatures.setAutoFit(false);State.set('snapEnabled',false);
      const id=ComponentPresets.insert(name);CanvasFeatures.setActiveBreakpoint(bp,{silent:true});Canvas.selectElement(id);Canvas.setZoom(75);Canvas.zoomToSelection({zoomIn:false});
      return {id,before:State.captureDocument(),history:State.get('history').past.length,view:CanvasFeatures.resolveElement(State.getElement(id))};
    },{name,bp});
    const p=await position(fixture.id,label);await page.mouse.move(p.x,p.y);await page.mouse.down();await page.mouse.move(p.x+20*p.z,p.y+100*p.z,{steps:8});await page.mouse.up();await blank();
    const after=await page.evaluate(id=>({doc:State.captureDocument(),view:CanvasFeatures.resolveElement(State.getElement(id)),history:State.get('history').past.length}),fixture.id);
    assert(Math.abs(after.view.y-fixture.view.y-100)<1,name+' moves as a whole after dropping and deselecting on '+bp);
    assert.deepEqual(after.view.children,fixture.view.children,'Dragging preserves the component contents and local geometry');
    assert.equal(after.history,fixture.history+1,'A complete drag is one Undo step');
    assert(!Object.values(after.doc.elements).some(n=>n._groupChild),'Deselecting leaves no temporary proxies');
    await page.locator('#btn-undo').click();assert.deepEqual(await page.evaluate(()=>State.captureDocument().elements),fixture.before.elements);
    await page.locator('#btn-redo').click();assert.deepEqual(await page.evaluate(()=>State.captureDocument().elements),after.doc.elements);
    await page.evaluate(doc=>{State.loadSnapshot(doc);Canvas.renderAll();},after.doc);await settle();
    assert.equal(await page.evaluate(id=>CanvasFeatures.resolveElement(State.getElement(id)).y,fixture.id),after.view.y,'The moved control survives reloading');
  }
  for(const bp of ['desktop','mobile']){
    const data=await page.evaluate(bp=>{
      CanvasFeatures.setActiveBreakpoint('desktop',{silent:true});State.clearCanvasSilent();
      const id=ComponentPresets.insert('Navbar');CanvasFeatures.setActiveBreakpoint(bp,{silent:true});Canvas.setZoom(75);Canvas.zoomToSelection({zoomIn:false});
      const root=CanvasFeatures.resolveElement(State.getElement(id));let button;function walk(n){if(n.buttonType)button=n;(n.children||[]).forEach(walk);}walk(root);
      return {id,button,rootX:root.x};
    },bp);
    const p=await position(data.id,'Contact');await page.mouse.move(p.x,p.y);await page.mouse.down();await page.mouse.move(p.x-20*p.z,p.y,{steps:6});await page.mouse.up();await blank();
    const moved=await page.evaluate(({id,button})=>{const root=CanvasFeatures.resolveElement(State.getElement(id));return {rootX:root.x,button:FrameEdit.find(root,button.id).node,session:State.getActiveFrameEdit()};},data);
    assert.equal(moved.session,null,'Clicking blank canvas commits the nested button drag');
    assert.equal(moved.rootX,data.rootX,'Dragging a nested button does not move the entire navbar');
    assert(Math.abs(moved.button.x-data.button.x+20)<1,'The nested button moves as a whole');
    assert.deepEqual(moved.button.children,data.button.children,'Nested button text stays with its background');
  }
  // Explicit Edit content still allows intentional child placement inside a control.
  const manual=await page.evaluate(()=>{
    CanvasFeatures.setActiveBreakpoint('desktop',{silent:true});State.clearCanvasSilent();
    const id=ComponentPresets.insert('Button');Canvas.setZoom(100);Canvas.zoomToSelection({zoomIn:false});Canvas.editFrameContents(id);
    const root=State.captureDocument().elements[id],label=root.children.find(n=>n.type==='text');return {id,label};
  });
  const p=await position(manual.id,'Get started');await page.mouse.move(p.x,p.y);await page.mouse.down();await page.mouse.move(p.x+6*p.z,p.y+4*p.z,{steps:5});await page.mouse.up();await page.keyboard.press('Escape');
  const label=await page.evaluate(({id,label})=>FrameEdit.find(State.getElement(id),label.id).node,manual);
  assert(Math.abs(label.x-manual.label.x-6)<1&&Math.abs(label.y-manual.label.y-4)<1,'Explicit content editing still moves individual child layers');
  assert.deepEqual(errors,[]);console.log('Preset dragging: shape/label drags move whole components, deselection preserves contents, one Undo/Redo and save/reload at three devices passed');
};
