'use strict';
const assert=require('node:assert/strict');

module.exports=async function checkReview({page,errors,setReply,setReview,reviewRequests,messageRequests}) {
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

  // The compact reviewer delegates generation, then checks the refined draft.
  const compactStart=reviewRequests.length,compactMessages=messageRequests.length;
  const feedback='Preserve the unrelated card and change the label to Continue.';
  const refined={...good,updates:[{id:ids.button,props:{text:'Continue'}}]};
  const compactPlan={...good,updates:[{id:ids.button,props:{text:'Intermediate draft'}}]};
  let refinementCalls=0;
  setReply(request=>{
    if(!request.revisionFeedback)return compactPlan;
    refinementCalls++;
    assert.equal(request.message,'Action fixture:compact review');
    assert.equal(request.revisionFeedback.correction,feedback);
    assert.deepEqual(request.revisionFeedback.proposal,compactPlan);
    assert.equal(request.context.scope.replace,false);
    assert.equal(request.context.elements.find(row=>row.id===ids.button).text,'Get started');
    return refinementCalls===1?{httpStatus:503,error:'Temporary refinement failure.',retryable:true}:refined;
  });
  setReview(request=>reviewRequests.length===compactStart+1?{...ready(request),verdict:'revise',requirements:[{description:'Requested label',status:'unresolved',layerIds:[ids.button]}],correction:feedback}:ready(request));
  const compactBefore=await snapshot();await start('compact review');await done();
  const retryRefinement=panel.getByRole('button',{name:'Retry draft refinement',exact:true});await retryRefinement.waitFor();
  assert.equal(await snapshot(),compactBefore);assert.equal(await apply.count(),0);
  await retryRefinement.click();await done();await apply.waitFor();
  assert.equal(refinementCalls,2);assert.equal(reviewRequests.length,compactStart+2,'retry reuses first review and checks only the refined draft');
  assert.equal(messageRequests.length,compactMessages+3,'one creation and two refinement attempts');
  assert.equal(await snapshot(),compactBefore,'reviewed refinement still requires Apply');
  await apply.click();assert.equal(JSON.parse(await snapshot()).elements[ids.button].text,'Continue');
  await page.locator('#btn-undo').click();assert.equal(JSON.parse(await snapshot()).elements[ids.button].text,'Get started');

  release=null;
  setReply(request=>request.revisionFeedback?new Promise(resolve=>{release=()=>resolve(refined);}):compactPlan);
  setReview(request=>({...ready(request),verdict:'revise',requirements:[{description:'Requested label',status:'unresolved',layerIds:[ids.button]}],correction:feedback}));
  const beforeRefinementStop=await snapshot();await start('stop during refinement');
  await new Promise(resolve=>{const poll=()=>release?resolve():setTimeout(poll,20);poll();});
  assert.equal(await apply.count(),0);await panel.locator('[data-stop]').click();await done();release();
  assert.equal(await snapshot(),beforeRefinementStop);assert.equal(await apply.count(),0,'a cancelled refinement never exposes Apply');

  setReply({...good,updates:[{id:ids.button,props:{text:'Continue'}}]});
  setReview(request=>({...ready(request),verdict:'unresolved',message:'The requested asset is unavailable.',requirements:[{description:'Requested asset','status':'unresolved',layerIds:[]}]}));
  const stable=await snapshot();await start('unresolved');await done();
  assert.equal(await apply.count(),0);assert.equal(await snapshot(),stable);assert(await panel.getByText('Unresolved: Requested asset',{exact:false}).count());

  const rounds=reviewRequests.length;setReview(request=>({...revise(request),proposal:{...good,updates:[{id:ids.button,props:{text:'Continue'}}]}}));await start('bounded correction');await done();
  assert.equal(reviewRequests.length,rounds+2);assert.equal(await apply.count(),0);assert.equal(await snapshot(),stable);
  assert(await panel.getByText('The draft still needs changes after one correction.',{exact:false}).count());

  // Exhausting automatic refinement retains a read-only draft and one explicit continuation.
  const unfinished=panel.getByRole('button',{name:'View unfinished draft',exact:true});await unfinished.waitFor();
  await unfinished.click();await page.locator('.wa-preview-toolbar').getByText('Unfinished draft',{exact:true}).waitFor();
  assert.equal(await apply.count(),0,'unfinished preview never offers Apply');assert.equal(await snapshot(),stable);
  const continueReviewCount=reviewRequests.length,continueMessageCount=messageRequests.length;
  const continueUserCount=await panel.locator('.wa-message--user').count();
  setReply(request=>{
    assert(request.revisionFeedback.correction.includes('Restore the unrelated card'));
    assert.equal(request.context.elements.find(row=>row.id===ids.button).text,'Get started','continuation retains original scene');
    return {...good,updates:[{id:ids.button,props:{text:'Continue'}}]};
  });setReview(ready);
  await panel.getByRole('button',{name:'Continue refining',exact:true}).click();await done();await apply.waitFor();
  assert.equal(messageRequests.length,continueMessageCount+1,'continuation generates only refinement');
  assert.equal(reviewRequests.length,continueReviewCount+1,'continuation checks the resulting draft once');
  assert.equal(await panel.locator('.wa-message--user').count(),continueUserCount,'continuation does not duplicate user messages');
  assert.equal(await snapshot(),stable);await panel.getByRole('button',{name:'Discard',exact:true}).click();
  assert.equal(await page.locator('.wa-preview').count(),0);

  setReply({...good,updates:[{id:ids.button,props:{text:'Continue'}}]});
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

  const unavailable={httpStatus:502,error:'Google Gemini is temporarily unavailable. (Provider HTTP 503.) Your design is unchanged.',stage:'review',retryable:true};
  const copyPlan={kind:'proposal',operation:'batch',message:'Duplicate the button and label its copy.',steps:[
    {operation:'duplicate',action:{ids:[ids.button],dx:180,dy:0},as:'retry_copy'},
    {operation:'edit',updates:[{id:'$retry_copy',props:{text:'Learn more'}}]},
  ]};
  setReply(copyPlan);setReview(()=>({...unavailable,retryAfterSeconds:1}));
  const recoveryBefore=await snapshot(),generationCount=messageRequests.length,reviewCount=reviewRequests.length;
  await start('recover the existing draft after review 503');await done();
  assert.equal(await snapshot(),recoveryBefore);assert.equal(await apply.count(),0);assert.equal(await page.locator('.wa-preview').count(),0);
  assert(await panel.getByText('The draft could not be reviewed.',{exact:false}).count());
  const retry=panel.getByRole('button',{name:/Retry draft review/}).last();
  assert(await retry.isDisabled(),'respect a reported provider cooldown before manual retry');
  setReview(ready);await retry.click();await done();await apply.waitFor();
  assert.equal(messageRequests.length,generationCount+1,'retry review must not regenerate the design or repeat the user message');
  assert.equal(reviewRequests.length,reviewCount+2);
  assert.deepEqual(reviewRequests[reviewCount+1].proposal,reviewRequests[reviewCount].proposal);
  assert.deepEqual(reviewRequests[reviewCount+1].afterContext.elements,reviewRequests[reviewCount].afterContext.elements,'generated IDs and draft remain stable across review retry');
  assert.equal(await snapshot(),recoveryBefore);await apply.click();
  assert(Object.values(JSON.parse(await snapshot()).elements).some(node=>node.text==='Learn more'));
  await page.locator('#btn-undo').click();
  const restoredRecovery=JSON.parse(await snapshot()),expectedRecovery=JSON.parse(recoveryBefore);delete restoredRecovery.history;delete expectedRecovery.history;
  assert.deepEqual(restoredRecovery,expectedRecovery,'recovered review still applies as one reversible transaction');

  setReply(copyPlan);setReview(()=>unavailable);
  await start('stale recovery');await done();
  const staleCounts=[messageRequests.length,reviewRequests.length];
  await page.evaluate(id=>{State.updateElement(id,{text:'Changed after 503'});Canvas.renderAll();},ids.button);
  const changedAfter503=await snapshot();
  await panel.getByRole('button',{name:'Retry draft review',exact:true}).last().click();
  assert.deepEqual([messageRequests.length,reviewRequests.length],staleCounts);assert.equal(await snapshot(),changedAfter503);assert.equal(await apply.count(),0);
  assert(await panel.getByText('The canvas or scope changed. Send a fresh request before reviewing another draft.',{exact:true}).count());

  await start('scope recovery');await done();
  const scopeCounts=[messageRequests.length,reviewRequests.length];
  await page.evaluate(id=>State.selectElement(id),ids.button);await panel.locator('#wa-scope-select').selectOption('selection');
  const changedScope=await snapshot();await panel.getByRole('button',{name:'Retry draft review',exact:true}).last().click();
  assert.deepEqual([messageRequests.length,reviewRequests.length],scopeCounts);assert.equal(await snapshot(),changedScope);assert.equal(await apply.count(),0);
  await page.evaluate(()=>State.selectElement(null));await panel.locator('#wa-scope-select').selectOption('page');

  const correctedRounds=reviewRequests.length,correctedGenerations=messageRequests.length;
  setReply({...copyPlan,steps:[...copyPlan.steps,{operation:'delete',deleteIds:[ids.other]}]});
  setReview(request=>reviewRequests.length===correctedRounds+1?{...revise(request),proposal:copyPlan}:unavailable);
  await start('503 after the one correction');await done();
  assert.equal(reviewRequests.length,correctedRounds+2);assert.equal(await apply.count(),0);
  setReview(request=>({...revise(request),proposal:copyPlan}));
  await panel.getByRole('button',{name:'Retry draft review',exact:true}).last().click();await done();
  assert.equal(messageRequests.length,correctedGenerations+1);assert.equal(reviewRequests.length,correctedRounds+3);
  assert.equal(await apply.count(),0,'manual recovery cannot reset the one-correction budget');

  setReply(copyPlan);setReview(()=>unavailable);await start('stop a review retry');await done();
  const stopBefore=await snapshot();release=null;setReview(request=>new Promise(resolve=>{release=()=>resolve(ready(request));}));
  await panel.getByRole('button',{name:'Retry draft review',exact:true}).last().click();
  await new Promise(resolve=>{const poll=()=>release?resolve():setTimeout(poll,20);poll();});
  await panel.locator('[data-stop]').click();await done();release();
  assert.equal(await snapshot(),stopBefore);assert.equal(await apply.count(),0);

  setReply({httpStatus:502,error:'Google Gemini is temporarily unavailable. (Provider HTTP 503.)',stage:'generation',retryable:true});
  const noDraftReviews=reviewRequests.length;await start('generation 503');await done();
  assert.equal(reviewRequests.length,noDraftReviews);assert.equal(await apply.count(),0);
  assert.equal(await panel.getByRole('button',{name:'Retry draft review',exact:true}).count(),0,'a generation failure has no existing draft to review');
  assert(await panel.getByText('The AI could not complete your request.',{exact:false}).count());

  setReply(copyPlan);setReview(request=>({...ready(request),verdict:'unresolved',message:'Draft needs changes.',requirements:[{description:'Improve label',status:'unresolved',layerIds:[ids.button]}]}));
  await start('unfinished draft stale protection');await done();
  const staleView=panel.getByRole('button',{name:'View unfinished draft',exact:true});await staleView.click();
  const staleDraftCounts=[messageRequests.length,reviewRequests.length];
  await page.evaluate(id=>{State.updateElement(id,{text:'New manual edit'});Canvas.renderAll();},ids.button);
  await page.waitForFunction(()=>!document.querySelector('.wa-preview'));
  assert(await staleView.isDisabled(),'stale unfinished draft cannot be reopened');
  const manualAfterUnfinished=await snapshot();await panel.getByRole('button',{name:'Continue refining',exact:true}).click();
  assert.deepEqual([messageRequests.length,reviewRequests.length],staleDraftCounts);assert.equal(await snapshot(),manualAfterUnfinished);assert.equal(await apply.count(),0);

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
  console.log('AI review browser: draft pixels, compact refinement/retry/cancellation, unfinished draft preview/continuation, correction, 503 review recovery without regeneration, stable IDs, cooldown/scope/stale guards, bounded corrections, Stop, one Undo/Redo and form capture passed');
};
