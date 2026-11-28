'use strict';
const assert=require('node:assert/strict');
module.exports=async(page,errors)=>{
  async function point(id,text){await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));return page.evaluate(({id,text})=>{
    const root=FrameEdit.layoutTree(CanvasFeatures.resolveElement(State.getElement(id))),geometry=LayerActions.describe({elements:{[id]:root},order:[id]});
    let target;function visit(n){if(n.type==='text'&&n.text===text&&n.visible!==false)target=n;(n.children||[]).forEach(visit);}visit(root);
    if(!target)throw Error('Missing visible label '+text);
    const box=geometry.get(target.id).bounds,surface=document.getElementById('canvas-surface').getBoundingClientRect(),scale=Canvas.getZoom()/100;
    return {x:surface.left+(box.x+Math.min(box.width/2,30))*scale,y:surface.top+(box.y+Math.min(box.height/2,12))*scale,id:target.id};
  },{id,text});}
  for(const name of ['Tabs','Accordion'])for(const bp of ['desktop','tablet','mobile']){
    console.log('Direct editing:',name,bp);
    const id=await page.evaluate(({name,bp})=>{
      if(State.getActiveGroupId())State.exitGroupEdit();CanvasFeatures.setActiveBreakpoint('desktop',{silent:true});State.clearCanvasSilent();State.setProtoLinks([]);CanvasFeatures.setAutoFit(false);
      const id=ComponentPresets.insert(name);Components.makeComponent(id);
      if(name==='Accordion')InteractiveComponents.setState(id,-1);
      CanvasFeatures.setActiveBreakpoint(bp,{silent:true});Canvas.renderAll();Canvas.selectElement(id);Canvas.zoomToSelection();return id;
    },{name,bp});
    const label=name==='Tabs'?'Features':'Can I customize the design?';
    const header=await point(id,label);await page.mouse.click(header.x,header.y);
    assert.equal(await page.evaluate(()=>State.getSelectedElement()?._origChildId),header.id,'Single click selects the painted label');
    assert.equal(await page.evaluate(id=>State.captureDocument().elements[id].interactive.initial,id),1,'Header click reveals the requested state');
    assert.equal(await page.locator('#content-text-input').inputValue(),label);
    await page.keyboard.down('Alt');await page.mouse.click(header.x,header.y);await page.keyboard.up('Alt');
    assert.equal(await page.evaluate(()=>State.getSelectedIds()[0]),id,'Alt-click exits content selection to select the component');
    const heading=name==='Tabs'?'Built for your workflow':'Make it your own';
    const body=await point(id,heading);await page.mouse.click(body.x,body.y);
    assert.equal(await page.evaluate(()=>State.getSelectedElement()?._origChildId),body.id,'Clicking another part switches editing scope automatically');
    if(name==='Tabs'&&bp==='desktop'){
      await page.locator('[data-rail-tab=layers]').click();await page.locator('.layer-item[data-layer-id="'+id+'"]').click();
      assert.equal(await page.evaluate(()=>State.getActiveFrameEdit()),null,'Layers selects the whole component and commits the content scope');
      const again=await point(id,heading);await page.mouse.click(again.x,again.y);
    }
    const changed=name+' custom '+bp;
    await page.locator('#content-text-input').fill(changed);await page.locator('#content-text-input').dispatchEvent('change');
    await page.keyboard.press('Escape');await page.locator('#btn-undo').click();
    assert.equal(await page.evaluate(({id,child})=>FrameEdit.find(CanvasFeatures.resolveElement(State.getElement(id)),child).node.text,{id,child:body.id}),heading,'Direct editing can be undone');
    await page.locator('#btn-redo').click();
    const title=await point(id,changed);await page.mouse.dblclick(title.x,title.y);
    const inline=page.locator('.canvas-element [contenteditable=true]');await inline.waitFor();
    await inline.fill(changed+' inline');await inline.press('Tab');
    await page.keyboard.press('Escape');
    const saved=await page.evaluate(()=>State.captureDocument());
    assert.equal(await page.evaluate(({id,child})=>FrameEdit.find(CanvasFeatures.resolveElement(State.getElement(id)),child).node.text,{id,child:body.id}),changed+' inline');
    await page.evaluate(data=>{State.loadSnapshot(data);Canvas.renderAll();},saved);
    const whole=await point(id,changed+' inline');await page.keyboard.down('Alt');await page.mouse.click(whole.x,whole.y);await page.keyboard.up('Alt');
    assert.equal(await page.evaluate(()=>State.getSelectedIds()[0]),id,'Alt-click selects the whole component');
    assert.equal(await page.evaluate(()=>State.getActiveFrameEdit()),null);
  }
  for(const [name,label] of [['Button','Get started'],['Table','Alex Morgan'],['Navbar','Studio'],['Toggle','Email notifications']])for(const bp of ['desktop','mobile']){
    const id=await page.evaluate(({name,bp})=>{
      if(State.getActiveGroupId())State.exitGroupEdit();CanvasFeatures.setActiveBreakpoint('desktop',{silent:true});State.clearCanvasSilent();
      const id=ComponentPresets.insert(name);CanvasFeatures.setActiveBreakpoint(bp,{silent:true});Canvas.selectElement(id);Canvas.zoomToSelection();return id;
    },{name,bp});
    console.log('Native preset editing:',name,bp);
    const target=await point(id,label);await page.mouse.click(target.x,target.y);
    assert.equal(await page.evaluate(()=>State.getSelectedElement()?._origChildId),target.id,name+' native preset supports direct selection at '+bp);
    if(name==='Table')assert(await page.locator('#preset-edit-table').isVisible(),'Table data editing stays available from a selected cell');
    const currentPoint=await point(id,label);await page.mouse.dblclick(currentPoint.x,currentPoint.y);
    const inline=page.locator('.canvas-element [contenteditable=true]');await inline.waitFor();await inline.fill(name+' custom');await inline.press('Tab');await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(({id,child})=>FrameEdit.find(CanvasFeatures.resolveElement(State.getElement(id)),child).node.text,{id,child:target.id}),name+' custom');
    await page.locator('#btn-undo').click();
    assert.equal(await page.evaluate(({id,child})=>FrameEdit.find(CanvasFeatures.resolveElement(State.getElement(id)),child).node.text,{id,child:target.id}),label,'Native preset inline edit has a working Undo');
    const saved=await page.evaluate(()=>State.captureDocument());assert(!Object.values(saved.elements).some(n=>n._groupChild),'Temporary editing proxies are not saved');
  }
  assert.deepEqual(errors,[]);console.log('Direct editing: real clicks reveal states and select nested text, double-click edits inline, scope switching, Undo/Redo, save/reload and whole-component selection passed at three devices');
};
