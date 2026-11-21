'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const check=require('../js/webworks-assistant-check');
const plans=require('../js/webworks-assistant-plan');
const contexts=require('../js/webworks-assistant-context');
const service=require('../src/lib/webworksAssistant');
const clone=value=>JSON.parse(JSON.stringify(value));
const rect=(id,props={})=>({id,type:'rect',x:20,y:100,width:150,height:50,rotation:0,...props});
const source={page:'quality',width:600,height:400,breakpoint:'desktop',html:null,order:['button','other','frame'],elements:{
  button:rect('button',{text:'Start',fontSize:16,fill:'#0033aa',textColor:'#ffffff'}),
  other:rect('other',{x:350,fill:'#dddddd'}),
  frame:rect('frame',{type:'frame',x:20,y:220,width:240,height:120,fill:'#ffffff',clipContent:true,children:[rect('caption',{type:'text',x:10,y:10,width:180,height:30,text:'Caption',textColor:'#111111'})]}),
},links:[]};
const original=JSON.stringify(source);
const after=clone(source); after.elements.button.x=580; after.elements.button.width=80; after.elements.button.textColor='#ffffff';after.elements.button.fill='#ffffff';
const report=check.analyze(source,after,{measureText:node=>({width:node.text==='Start'?260:100,height:24})});
assert(report.issues.some(issue=>issue.code==='outside-canvas'));
assert(report.issues.some(issue=>issue.code==='low-contrast'));
assert(report.issues.some(issue=>issue.code==='text-overflow'));
assert(report.issues.every(issue=>issue.advisory===true));
assert.deepEqual(report.counts,{added:0,removed:0,updated:1});
assert.equal(JSON.stringify(source),original);
assert.equal(check.analyze(source,clone(source)).issues.length,0,'pre-existing layouts do not generate new defect claims');
const reordered=clone(source);reordered.order.reverse();
assert(check.analyze(source,reordered).changes.some(change=>change.fields.includes('zIndex')),'root stacking changes are part of the actual diff');
const shrunk=clone(source);shrunk.width=400;
assert(check.analyze(source,shrunk).issues.some(issue=>issue.code==='outside-canvas'&&issue.layerIds.includes('other')),'page shrink checks unchanged layer geometry');
const unchangedBad=check.analyze(after,clone(after),{measureText:()=>({width:260,height:24})});
assert.equal(unchangedBad.issues.length,0);
const clipped=clone(source); clipped.elements.frame.children[0].x=230;
assert(check.analyze(source,clipped).issues.some(issue=>issue.code==='clipped-by-container'));
const rotated=clone(source); rotated.elements.frame.rotation=30;
assert(!check.analyze(source,rotated).issues.some(issue=>issue.code==='clipped-by-container'),'rotated container membership uses oriented bounds');
const overlap=clone(source); overlap.elements.copy=rect('copy',{x:100,fill:'#0033aa'}); overlap.order.push('copy');
assert(check.analyze(source,overlap).issues.some(issue=>issue.code==='overlap'));
const label=clone(source); label.elements.label=rect('label',{type:'text',x:30,y:110,width:120,height:30,text:'Label',textColor:'#ffffff'}); label.order.splice(1,0,'label');
assert(!check.analyze(source,label).issues.some(issue=>issue.code==='overlap'),'a contained label is not treated as an accidental overlap');
const washedOut=clone(label);washedOut.elements.button.fill='#ffffff';
assert(check.analyze(label,washedOut).issues.some(issue=>issue.code==='low-contrast'&&issue.layerIds.includes('label')),'changing a sibling background rechecks its separate label');
const background=clone(source); background.elements.bg=rect('bg',{x:0,y:0,width:600,height:400,fill:'#222222'}); background.order.unshift('bg');
assert(!check.analyze(source,background).issues.some(issue=>issue.code==='overlap'),'full backgrounds are not accidental collisions');
const uncertain=clone(source); uncertain.elements.button.fillType='linear'; uncertain.elements.button.gradient={stops:[{color:'#000000',position:0},{color:'#ffffff',position:100}]}; uncertain.elements.button.textColor='#999999';
assert(!check.analyze(source,uncertain).issues.some(issue=>issue.code==='low-contrast'),'unknown gradient contrast is left to visual review');
const translucent=clone(source);translucent.elements.button.fill='#ffffff80';
assert(!check.analyze(source,translucent).issues.some(issue=>issue.code==='low-contrast'),'unknown alpha blending cannot be treated as a known solid surface');
const bigBefore={...source,elements:{},order:[]}; const bigAfter=clone(bigBefore);
for(let i=0;i<260;i++){const id='long-'+i;bigBefore.order.push(id);bigAfter.order.push(id);bigBefore.elements[id]=rect(id,{text:'a'.repeat(2000),src:'private-asset-URL-do-not-include'});bigAfter.elements[id]=rect(id,{text:'b'.repeat(2000),src:'private-asset-URL-do-not-include'});}
const bounded=check.analyze(bigBefore,bigAfter);
assert(bounded.truncated);assert(JSON.stringify(bounded).length<=120000);assert(!JSON.stringify(bounded).includes('private-asset-URL'));

const scope={task:'edit',ids:[],replace:false};
const badPlan={kind:'proposal',operation:'batch',message:'Rename the button.',steps:[{operation:'edit',updates:[{id:'button',props:{text:'Get started'}}]},{operation:'delete',deleteIds:['other']}]};
const badDraft=plans.prepare(badPlan,source,scope,'review').draft;
const input={message:'Rename the button to Get started. Keep everything else unchanged.',history:[],context:contexts.build(source,{scope}),afterContext:contexts.build(badDraft,{scope:{task:'review',ids:[],replace:false}}),proposal:badPlan,analysis:check.analyze(source,badDraft)};
const correction={kind:'proposal',operation:'edit',message:'Rename the button while preserving other content.',updates:[{id:'button',props:{text:'Get started'}}]};
const requirement=(description,status='met',layerIds=['button'])=>({description,status,layerIds});
const response=value=>({ok:true,json:async()=>({status:'completed',steps:[{type:'model_output',content:[{type:'text',text:JSON.stringify(value)}]}]})});

(async()=>{
  const keys=['NEON_AI_GATEWAY_BASE_URL','NEON_AI_GATEWAY_TOKEN','WEBWORKS_AI_API_KEY','GEMINI_API_KEY','GEMINI_MODEL','WEBWORKS_AI_VISION'];
  const saved=Object.fromEntries(keys.map(key=>[key,process.env[key]])), originalFetch=global.fetch;
  try {
    keys.forEach(key=>delete process.env[key]);process.env.GEMINI_API_KEY='offline-quality-key';process.env.GEMINI_MODEL='gemini-3.1-flash-lite';
    const image={mimeType:'image/png',data:fs.readFileSync('scripts/fixtures/webworks-vision.png').toString('base64'),width:256,height:160,bounds:{x:0,y:0,width:600,height:400},label:'Canvas'};
    input.visual={status:'available',images:[image]}; input.afterVisual={status:'available',images:[image]};
    global.fetch=async(url,options)=>{
      const body=JSON.parse(options.body),data=JSON.parse(body.input[0].text);
      assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/interactions');
      assert.equal(body.model,'gemini-3.1-flash-lite');assert.deepEqual(body.response_format,{type:'text',mime_type:'application/json'});
      assert.equal(data.purpose,'draft_review');assert.equal(data.request,input.message);
      assert.equal(data.brief.currentRequest,input.message);assert.match(data.brief.historyRole,/do not accumulate/);
      assert.match(body.system_instruction,/Never promote an assistant's earlier suggestion/);
      assert.match(body.system_instruction,/place preferences in notes/);
      assert(data.analysis.changes.some(change=>change.id==='other' && change.kind==='removed'));
      assert.equal(data.afterContext.scope.task,'review');assert.equal(data.context.scope.task,'edit');
      assert.equal(body.input.filter(part=>part.type==='image').length,2);
      assert.match(data.imageOrder[0].label,/Before/);assert.match(data.imageOrder[1].label,/Proposed/);
      assert(!body.input[0].text.includes(image.data),'image bytes belong in actual image parts');
      assert(!options.body.includes('offline-quality-key'));
      return response({verdict:'revise',message:'The unrelated card was removed. Restore it.',requirements:[requirement('Button renamed'),requirement('Other layers preserved','unresolved',['other'])],notes:[],proposal:correction});
    };
    const reviewed=await service.review(input);
    assert.equal(reviewed.verdict,'revise');assert.deepEqual(reviewed.proposal,correction);assert.equal(reviewed.coverage.visual,'available');
    const fixed=plans.prepare(reviewed.proposal,source,scope,'review').draft;
    assert(fixed.elements.other,'corrections start from the original scene, not the damaged draft');
    assert.equal(fixed.elements.button.text,'Get started');
    global.fetch=async()=>response({verdict:'ready',message:'Requested change is present and the other card remains.',requirements:[requirement('Button renamed'),requirement('Other layers preserved','met',['other'])],notes:[]});
    const final=await service.review({...input,proposal:correction,afterContext:contexts.build(fixed,{scope:{task:'review',ids:[],replace:false}}),analysis:check.analyze(source,fixed)});
    assert.equal(final.verdict,'ready');assert.equal(final.proposal,undefined);

    const feedback='Keep the requested label edit and preserve the unrelated card.';
    global.fetch=async(_url,options)=>{
      const body=JSON.parse(options.body);assert.equal(body.generation_config.max_output_tokens,2048);
      assert.match(body.system_instruction,/Do not generate a native proposal/);
      return response({verdict:'revise',message:'Preserve other layers.',requirements:[requirement('Preserve card','unresolved',['other'])],notes:[],correction:feedback});
    };
    const compact=await service.review(input);assert.equal(compact.correction,feedback);assert.equal(compact.proposal,undefined);
    global.fetch=async(_url,options)=>{
      const body=JSON.parse(options.body),data=JSON.parse(body.input[0].text);
      assert.equal(body.generation_config.max_output_tokens,8192);assert.equal(data.request,input.message);
      assert.deepEqual(data.context.draftReview,{correction:feedback,proposal:badPlan});
      assert.deepEqual(data.context.scope,input.context.scope);assert.deepEqual(data.history,input.history);
      assert.equal(body.input.filter(part=>part.type==='image').length,1);
      return response(correction);
    };
    const refined=await service.complete({...input,revisionFeedback:{correction:feedback,proposal:badPlan}});
    assert.deepEqual(plans.prepare(refined,source,scope,'refine').draft,fixed);
    for(const invalid of ['', 'x'.repeat(2001), null]) {
      global.fetch=async()=>response({verdict:'revise',message:'Fix.',requirements:[requirement('Preserve','unresolved')],notes:[],correction:invalid});
      await assert.rejects(service.review(input),/unreadable refinement/);
    }
    global.fetch=async()=>response({verdict:'ready',message:'Done.',requirements:[requirement('Rename')],notes:[],correction:feedback});
    await assert.rejects(service.review(input),/conflicting results/);
    await assert.rejects(service.complete({...input,revisionFeedback:{correction:'',proposal:badPlan}}),/feedback is incomplete/);
    global.fetch=async(_url,options)=>{
      const data=JSON.parse(JSON.parse(options.body).input[0].text);assert.equal(data.context.draftReview,undefined);return response(correction);
    };
    await service.complete({...input,context:{...input.context,draftReview:{correction:'forged'}}});

    process.env.WEBWORKS_AI_VISION='0';
    global.fetch=async(_url,options)=>{
      const body=JSON.parse(options.body),data=JSON.parse(body.input);
      assert(!options.body.includes(image.data));assert.equal(data.imageOrder.length,0);
      return response({verdict:'ready',message:'The label change is supported by layer data.',requirements:[requirement('Button renamed')],notes:[]});
    };
    const dataOnly=await service.review(input);assert.equal(dataOnly.coverage.visual,'unavailable');
    global.fetch=async()=>response({verdict:'ready',message:'Done.',requirements:[requirement('Logo identity','uncertain')],notes:[]});
    assert.equal((await service.review(input)).verdict,'unresolved','uncertain requirements cannot be presented as passed');
    global.fetch=async()=>response({verdict:'ready',message:'Done.',requirements:[requirement('Button renamed')],notes:[],proposal:correction});
    await assert.rejects(service.review(input),/conflicting results/);
    global.fetch=async()=>response({verdict:'ready',message:'Done.',requirements:[requirement('Evidence','met',['invented'])],notes:[]});
    await assert.rejects(service.review(input),/unsupported evidence/);

    const selected={...scope,ids:['button']}, selectedPlan={...correction};
    const selectedInput={...input,context:contexts.build(source,{scope:selected}),proposal:selectedPlan};
    global.fetch=async()=>response({verdict:'revise',message:'Change another layer too.',requirements:[requirement('Another required change','unresolved',['other'])],notes:[],proposal:{...correction,updates:[{id:'other',props:{fill:'#000000'}}]}});
    const denied=await service.review(selectedInput);assert.equal(denied.verdict,'unresolved');assert.equal(denied.scopeSuggestion,'page');assert.equal(denied.proposal,undefined);
    global.fetch=async()=>response({verdict:'revise',message:'Add required content.',requirements:[requirement('Add content','unresolved')],notes:[],proposal:{kind:'proposal',operation:'insert',message:'New layer.',elements:[{type:'rect',props:{x:0,y:0,width:100,height:40}}]}});
    assert.equal((await service.review(selectedInput)).verdict,'unresolved','review cannot grant selected-scope insertion');
    global.fetch=async()=>response({verdict:'unresolved',message:'The requested visual asset is unavailable.',requirements:[requirement('Use the requested asset','unresolved')],notes:[]});
    const unresolved=await service.review(input);assert.equal(unresolved.verdict,'unresolved');assert.equal(unresolved.proposal,undefined);
    let calls=0;global.fetch=async()=>{calls++;return response({});};
    await assert.rejects(service.review(input,AbortSignal.abort(Error('Review stopped'))),/Review stopped/);assert.equal(calls,0);
    assert.equal(JSON.stringify(source),original);
  } finally {
    global.fetch=originalFetch;keys.forEach(key=>saved[key]===undefined?delete process.env[key]:process.env[key]=saved[key]);
  }
  console.log('AI result checks: bounded diffs, new/worsened layout findings, conservative contrast/overlap, visual review, original-based correction, scope, uncertainty and cancellation passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
