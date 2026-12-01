'use strict';
const assert=require('node:assert/strict');
module.exports=async(page,errors)=>{
  for(const name of ['Accordion','Tabs'])for(const bp of ['desktop','tablet','mobile']){
    const fixture=await page.evaluate(({name,bp})=>{
      if(State.getActiveGroupId())State.exitGroupEdit();CanvasFeatures.setActiveBreakpoint('desktop',{silent:true});State.clearCanvasSilent();State.setProtoLinks([]);CanvasFeatures.setAutoFit(false);
      const id=ComponentPresets.insert(name);Components.makeComponent(id);
      const instance=Components.createInstance(id,{x:24,y:1000});State.updateElement(instance.id,{responsive:{tablet:{x:24,y:1000},mobile:{x:24,y:1000}}});
      CanvasFeatures.setActiveBreakpoint(bp,{silent:true});Canvas.renderAll();Canvas.selectElement(id);Canvas.zoomToSelection();
      return {id,instance:instance.id};
    },{name,bp});
    const root=page.locator('.canvas-element[data-element-id="'+fixture.id+'"]');
    if(name==='Accordion')await page.locator('#component-editing-state').selectOption('-1');
    await root.dblclick({modifiers:['Alt']});
    assert.equal(await page.evaluate(()=>State.getActiveFrameEdit()?.rootId),fixture.id,'Real double-click opens a main '+name+' on '+bp);
    await page.keyboard.press('Escape');
    await page.locator('#component-editing-state').selectOption('0');
    await page.locator('#component-edit-content').click();
    assert.equal(await page.evaluate(id=>JSON.stringify(Components.resolve(State.getElement(id))).includes('\"_editing\":true'),fixture.instance),false,'Linked instances do not inherit temporary editing markers');
    const selected=await page.evaluate(()=>{const n=State.getSelectedElement();return {id:n._origChildId,text:n.text,proxy:!!n._groupChild};});
    assert(selected.proxy,'Edit content selects a native content layer');
    const changed='Edited main '+name+' on '+bp;
    await page.locator('#content-text-input').fill(changed);await page.locator('#content-text-input').dispatchEvent('change');
    await page.keyboard.press('Escape');
    const read=()=>page.evaluate(({fixture,id})=>{
      const main=State.getElement(fixture.id),instance=State.getElement(fixture.instance);
      const text=n=>FrameEdit.find(CanvasFeatures.resolveElement(n),id)?.node.text;
      return {main:text(main),instance:text(Components.resolve(instance)),isMain:main._isMain,type:main.type};
    },{fixture,id:selected.id});
    assert.deepEqual(await read(),{main:changed,instance:changed,isMain:true,type:'component'});
    await page.locator('#btn-undo').click();assert.equal((await read()).main,selected.text);assert.equal((await read()).instance,selected.text);
    await page.locator('#btn-redo').click();assert.equal((await read()).instance,changed);
    await page.evaluate(()=>{State.loadSnapshot(State.captureDocument());Canvas.renderAll();});assert.equal((await read()).instance,changed,'Main edits survive save/reload');
    await page.evaluate(id=>{Canvas.selectElement(id);Canvas.zoomToSelection();},fixture.instance);
    await page.locator('.canvas-element[data-element-id="'+fixture.instance+'"]').dblclick();
    assert.equal(await page.evaluate(()=>State.getActiveFrameEdit()),null,'Linked instances remain protected');
    await page.getByRole('button',{name:'Edit main component',exact:true}).click();
    assert.equal(await page.evaluate(()=>State.getSelectedIds()[0]),fixture.id);
    await page.evaluate(id=>State.updateElement(id,{locked:true}),fixture.id);
    assert.equal(await page.evaluate(id=>State.enterFrameEdit(id),fixture.id),false,'Locked main remains protected');
  }
  assert.deepEqual(errors,[]);console.log('Main components: actual double-click, direct content editing, linked-instance inheritance, Undo/Redo, save/reload and lock protection passed for tabs/accordions at three breakpoints');
};
