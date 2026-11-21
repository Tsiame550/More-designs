'use strict';
const assert=require('node:assert/strict');

module.exports=async function checkReview({page,errors,setReply,setReview,reviewRequests}) {
  const panel=page.locator('#webworks-assistant');
  await panel.waitFor();
  const snapshot=()=>page.evaluate(()=>JSON.stringify({elements:State.peekElements(),order:State.getLayerOrder(),links:State.getProtoLinks(),selection:State.getSelectedIds(),zoom:State.get('zoom'),history:State.get('history').past.length}));
  const ids=await page.evaluate(()=>{
    State.set('elements',{});State.set('layerOrder',[]);State.setProtoLinks([]);State.selectElement(null);
    const button=State.addElement({type:'rect',label:'Review button',text:'Start',x:100,y:120,width:180,height:60,fill:'#0033aa',textColor:'#ffffff'});
    const other=State.addElement({type:'rect',label:'Preserve card',x:420,y:120,width:200,height:160,fill:'#ee6600'});
    Canvas.renderAll();return {button:button.id,other:other.id};
  });
  await panel.locator('#wa-task').selectOption('edit');await panel.locator('#wa-scope-select').selectOption('page');
  const good={kind:'proposal',operation:'edit',message:'The requested button is green.',updates:[{id:ids.button,props:{text:'Get started',fill:'#007733'}}]};
  const ready=request=>({verdict:'ready',message:'The request is fulfilled.',requirements:[{description:'Button label and color updated; other layers preserved.',status:'met',layerIds:[ids.button,ids.other]}],notes:[],coverage:{visual:request.visual.status==='available'&&request.afterVisual.status==='available'?'available':'partial',scene:'complete',textMetrics:'estimated'}});
  const revise=request=>({...ready(request),verdict:'revise',message:'Restore the unrelated card.',requirements:[{description:'Preserve the unrelated card.',status:'unresolved',layerIds:[ids.other]}],proposal:good});
  async function start(label='test') {await panel.locator('#wa-prompt').fill('Action fixture:'+label);await panel.locator('[data-send]').click();}
  async function done() {await page.waitForFunction(()=>!document.querySelector('#wa-prompt').disabled);}
  const apply=panel.getByRole('button',{name:'Apply changes',exact:true});
  let release;
  setReply({...good,operation:'batch',updates:undefined,steps:[{operation:'edit',updates:good.updates},{operation:'delete',deleteIds:[ids.other]}]});
  const initialCount=reviewRequests.length;
  setReview(request=>reviewRequests.length===initialCount+1?new Promise(resolve=>{release=()=>resolve(revise(request));}):ready(request));
  const original=await snapshot();await start('rename and recolor only the button');
  await page.waitForFunction(()=>document.querySelector('[data-working]')?.textContent.includes('Checking the draft'));
  await new Promise(resolve=>{const poll=()=>release?resolve():setTimeout(poll,20);poll();});
  assert.equal(await snapshot(),original,'draft capture and review never swap the live scene');
  assert.equal(await apply.count(),0);assert.equal(await page.locator('.wa-preview').count(),0);
  await page.evaluate(()=>{const nativeNow=Date.now;window.restoreReviewTestTime=()=>{Date.now=nativeNow;};Date.now=()=>nativeNow()+11000;});
  await page.waitForFunction(()=>/Checking the draft.*\(1[1-9]s\)/.test(document.querySelector('[data-working]')?.textContent));
  await page.evaluate(()=>{window.restoreReviewTestTime();delete window.restoreReviewTestTime;});
  release();await done();await apply.waitFor();
  assert.equal(reviewRequests.length,initialCount+2);
  const first=reviewRequests[initialCount],second=reviewRequests[initialCount+1];
  assert(first.analysis.changes.some(change=>change.id===ids.other&&change.kind==='removed'));
  assert(!second.analysis.changes.some(change=>change.id===ids.other));
  assert(first.visual.images.length && first.afterVisual.images.length,'actual before and proposed images are sent');
  assert.notEqual(first.visual.images[0].data,first.afterVisual.images[0].data);
  const color=await page.evaluate(async image=>{
    const bitmap=await createImageBitmap(await (await fetch('data:'+image.mimeType+';base64,'+image.data)).blob());
    const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
    const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);
    const x=Math.floor((170-image.bounds.x)/image.bounds.width*bitmap.width),y=Math.floor((145-image.bounds.y)/image.bounds.height*bitmap.height);
    return [...ctx.getImageData(x,y,1,1).data];
  },first.afterVisual.images[0]);
  assert(color[1]>color[0]+40&&color[1]>color[2]+30,'draft image paints the proposed green fill');
  assert.equal(await snapshot(),original);await panel.locator('.wa-review-summary summary').click();
  assert(await panel.getByText('The draft was refined after review.',{exact:true}).isVisible());
  await apply.click();
  const applied=JSON.parse(await snapshot()),before=JSON.parse(original);
  assert.equal(applied.elements[ids.button].text,'Get started');assert.deepEqual(applied.elements[ids.other],before.elements[ids.other]);assert.equal(applied.history,before.history+1);
  await page.locator('#btn-undo').click();const undone=JSON.parse(await snapshot());delete undone.history;delete before.history;assert.deepEqual(undone,before);
  await page.locator('#btn-redo').click();assert.equal(JSON.parse(await snapshot()).elements[ids.button].text,'Get started');

  setReply({...good,updates:[{id:ids.button,props:{text:'Continue'}}]});
  setReview(request=>({...ready(request),verdict:'unresolved',message:'The requested asset is unavailable.',requirements:[{description:'Requested asset','status':'unresolved',layerIds:[]}]}));
  const stable=await snapshot();await start('unresolved');await done();
  assert.equal(await apply.count(),0);assert.equal(await snapshot(),stable);assert(await panel.getByText('Unresolved: Requested asset',{exact:false}).count());

  const rounds=reviewRequests.length;setReview(request=>({...revise(request),proposal:{...good,updates:[{id:ids.button,props:{text:'Continue'}}]}}));await start('bounded correction');await done();
  assert.equal(reviewRequests.length,rounds+2);assert.equal(await apply.count(),0);assert.equal(await snapshot(),stable);
  assert(await panel.getByText('The draft still needs changes after one correction.',{exact:false}).count());

  release=null;setReview(request=>new Promise(resolve=>{release=()=>resolve(ready(request));}));
  await start('stop while reviewing');
  await new Promise(resolve=>{const poll=()=>release?resolve():setTimeout(poll,20);poll();});
  await panel.locator('[data-stop]').click();await done();release();
  assert.equal(await apply.count(),0);assert.equal(await snapshot(),stable);

  release=null;await start('stale while reviewing');
  await new Promise(resolve=>{const poll=()=>release?resolve():setTimeout(poll,20);poll();});
  await page.evaluate(id=>{State.updateElement(id,{text:'Manual edit'});Canvas.renderAll();},ids.button);
  const manual=await snapshot();release();await done();
  assert.equal(await apply.count(),0);assert.equal(await snapshot(),manual);

  await page.evaluate(id=>State.selectElement(id),ids.button);
  await panel.locator('#wa-scope-select').selectOption('selection');
  const selected=await snapshot();
  setReview(request=>({...revise(request),proposal:{...good,updates:[{id:ids.other,props:{fill:'#000000'}}]}}));
  await start('scope must stay selected');await done();
  assert.equal(await apply.count(),0);assert.equal(await snapshot(),selected);
  assert.equal(await panel.locator('#wa-scope-select').inputValue(),'selection','a critic cannot widen the original edit scope');

  await page.evaluate(()=>State.selectElement(null));await panel.locator('#wa-scope-select').selectOption('page');
  setReply({kind:'proposal',operation:'move',message:'Move the button exactly 230 pixels right.',action:{ids:[ids.button],dx:230,dy:0}});
  setReview(request=>({...ready(request),notes:['The overlap follows the requested offset.']}));
  const intentional=await snapshot();await start('Move the button exactly 230 pixels right, allowing it to overlap the card.');await done();await apply.waitFor();
  assert(reviewRequests.at(-1).analysis.issues.some(issue=>issue.code==='overlap'));
  assert.equal(await snapshot(),intentional,'advisory overlap does not auto-move content');
  await panel.getByRole('button',{name:'Discard',exact:true}).click();

  const formCapture=await page.evaluate(async()=>{
    const form=State.addElement({type:'form-input',x:40,y:300,width:300,height:48,placeholder:'Your email',fill:'#ffffff'});Canvas.renderAll();
    const snap={page:State.getActivePageId(),elements:structuredClone(State.peekElements()),order:State.getLayerOrder().slice(),width:1440,height:900,html:null,breakpoint:'desktop',links:[]};
    const before=JSON.stringify(State.peekElements()),zoom=State.get('zoom');
    const context=WebworksAssistantContext.build(snap,{scope:{task:'review',ids:[],replace:false}});
    const visual=await WebworksAssistantContext.captureDraft(snap,context);
    return {status:visual.status,count:visual.images.length,unchanged:before===JSON.stringify(State.peekElements())&&zoom===State.get('zoom'),leaks:document.querySelectorAll('#wa-review-capture').length};
  });
  assert(formCapture.count>0,JSON.stringify(formCapture));assert(formCapture.unchanged);assert.equal(formCapture.leaks,0);
  assert.deepEqual(errors,[]);
  console.log('AI review browser: draft image pixels, original-based correction, no premature Apply, one Undo/Redo, unresolved results, bounded retries, Stop, stale drafts and form capture passed');
};
