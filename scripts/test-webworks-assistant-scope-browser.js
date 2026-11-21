'use strict';
const assert = require('node:assert/strict');

module.exports = async function checkScopeRecovery({page,errors,setReply}) {
  const panel=page.locator('#webworks-assistant');
  await panel.waitFor();
  async function setup() {
    const ids=await page.evaluate(()=>{
      State.set('elements',{}); State.set('layerOrder',[]); State.setProtoLinks([]); State.selectElement(null);
      const shape=State.addElement({type:'rect',label:'CTA Button Copy',x:500,y:500,width:200,height:60,text:'',fill:'#0000ff'});
      const label=State.addElement({type:'text',label:'CTA text label',x:520,y:510,width:160,height:40,text:'Enroll Now',textColor:'#ffffff'});
      const heading=State.addElement({type:'text',label:'Unrelated heading',x:50,y:50,width:600,height:80,text:'Page heading'});
      State.selectElement(shape.id); Canvas.renderAll();
      return {shape:shape.id,label:label.id,heading:heading.id};
    });
    await panel.locator('#wa-task').selectOption('edit');
    await panel.locator('#wa-scope-select').selectOption('selection');
    return ids;
  }
  const snapshot=()=>page.evaluate(()=>JSON.stringify({elements:State.peekElements(),order:State.getLayerOrder(),links:State.getProtoLinks(),selection:State.getSelectedIds(),history:State.get('history').past.length}));
  const prompt='Action fixture:change this CTA button and text, duplicate both 180 pixels right, and label the copy Learn more.';
  async function send() {
    await panel.locator('#wa-prompt').fill(prompt); await panel.locator('[data-send]').click();
    await page.waitForFunction(()=>!document.querySelector('#wa-prompt').disabled);
  }
  const scopedReply={kind:'reply',operation:'reply',message:'The text label is a separate layer outside your selection. Choose Whole page or select both layers.',scopeSuggestion:'page'};
  const ids=await setup(), before=await snapshot(), requests=[];
  setReply(request=>{
    requests.push(request);
    if (request.context.scope.ids.length) return scopedReply;
    return {kind:'proposal',operation:'batch',message:'Preview the button and its separate label together.',steps:[
      {operation:'edit',updates:[{id:ids.shape,props:{fill:'#2563eb'}},{id:ids.label,props:{text:'Get started',textColor:'#ffffff'}}]},
      {operation:'duplicate',action:{ids:[ids.shape,ids.label],dx:180,dy:0},as:'copies'},
      {operation:'edit',updates:[{id:'$copies:1',props:{text:'Learn more'}}]},
    ]};
  });
  await send();
  assert.equal(requests.length,1);
  assert.deepEqual(requests[0].context.scope.ids,[ids.shape]);
  assert.equal(requests[0].context.elements.find(row=>row.id===ids.label).editable,false);
  assert(requests[0].context.editScope.contextOnlyIds.includes(ids.label));
  assert.equal(await panel.locator('#wa-scope-select').inputValue(),'selection','a clarification cannot automatically widen scope');
  assert.equal(await snapshot(),before);
  assert.equal(await panel.getByRole('button',{name:'Apply changes',exact:true}).count(),0);
  await panel.getByRole('button',{name:'Use Whole page and retry',exact:true}).click();
  await page.waitForFunction(()=>!document.querySelector('#wa-prompt').disabled);
  await panel.getByRole('button',{name:'Apply changes',exact:true}).waitFor();
  assert.equal(requests.length,2,'the user click authorizes exactly one new request');
  assert.deepEqual(requests[1].context.scope.ids,[]);
  assert.equal(requests[1].context.scope.replace,false,'broader editing scope never grants page replacement');
  assert.equal(await panel.locator('#wa-scope-select').inputValue(),'page');
  assert.equal(requests[1].context.elements.find(row=>row.id===ids.label).editable,true);
  assert.equal(await snapshot(),before,'a broader-scope retry is still a disposable preview');
  await panel.getByRole('button',{name:'Apply changes',exact:true}).click();
  const after=JSON.parse(await snapshot()), original=JSON.parse(before);
  assert.equal(after.elements[ids.label].text,'Get started');
  assert.equal(after.elements[ids.shape].fill,'#2563eb');
  assert(Object.values(after.elements).some(node=>node.text==='Learn more'));
  assert.deepEqual(after.elements[ids.heading],original.elements[ids.heading]);
  assert.equal(after.history,original.history+1);
  await page.locator('#btn-undo').click();
  const restored=JSON.parse(await snapshot()); delete restored.history; delete original.history;
  assert.deepEqual(restored,original,'Undo restores both separate visual layers and selection');

  // A later canvas change invalidates the one-click retry instead of sending
  // the old request against an unexpected new scene or selection.
  const stale=await setup(); let staleCalls=0;
  setReply(()=>{staleCalls++;return scopedReply;});
  await send();
  await page.evaluate(id=>State.updateElement(id,{text:'Manual label'}),stale.label);
  await panel.getByRole('button',{name:'Use Whole page and retry',exact:true}).last().click();
  assert.equal(staleCalls,1);
  assert.equal(await panel.locator('#wa-scope-select').inputValue(),'selection');
  assert.equal(await panel.locator('#wa-prompt').inputValue(),prompt);
  assert.equal(await page.evaluate(id=>State.getElement(id).text,stale.label),'Manual label');

  // Keep the snapshot guard even if an older/mocked server returns an invalid
  // proposal directly. Do not print a misleading promise before the error.
  const invalid=await setup();
  setReply({kind:'proposal',operation:'edit',message:'Misleading promise to update both layers.',updates:[{id:invalid.shape,props:{fill:'#2563eb'}},{id:invalid.label,props:{text:'Unsafe'}}]});
  const beforeInvalid=await snapshot(); await send();
  assert.equal(await snapshot(),beforeInvalid);
  assert(!await panel.textContent().then(text=>text.includes('Misleading promise')));
  assert(await panel.getByRole('button',{name:'Use Whole page and retry',exact:true}).last().isVisible());
  let retried;
  setReply(request=>{retried=request;return {kind:'reply',message:'The original request was retained.'};});
  await panel.getByRole('button',{name:'Use Whole page and retry',exact:true}).last().click();
  await page.waitForFunction(()=>!document.querySelector('#wa-prompt').disabled);
  assert.equal(retried.message,prompt,'client validation retries preserve the user request, not the error text');
  assert.deepEqual(errors,[]);
  console.log('AI scope browser: separate label clarification, explicit Whole page retry, no replacement permission, immutable preview/Undo, stale retry and client target guard passed');
};
