'use strict';
// Opt-in real provider check of disposable draft review; never saves a project.
const assert=require('node:assert/strict');
const service=require('../src/lib/webworksAssistant');
const contexts=require('../js/webworks-assistant-context');
const plans=require('../js/webworks-assistant-plan');
const check=require('../js/webworks-assistant-check');
const {runStage}=require('./webworks-live-stage');
const timing=require('../js/webworks-assistant-timing');

module.exports=async function liveReview() {
  const source={page:'review-check',width:1440,height:900,html:null,breakpoint:'desktop',order:['button','card'],links:[],elements:{
    button:{id:'button',type:'rect',label:'CTA',text:'Start',x:80,y:100,width:180,height:60,fill:'#0033aa',textColor:'#ffffff'},
    card:{id:'card',type:'rect',label:'Unrelated card',x:420,y:100,width:300,height:200,fill:'#eeeeee'},
  }};
  const original=JSON.stringify(source),scope={task:'edit',ids:[],replace:false};
  const proposal={kind:'proposal',operation:'batch',message:'Rename the CTA.',steps:[{operation:'edit',updates:[{id:'button',props:{text:'Get started'}}]},{operation:'delete',deleteIds:['card']}]};
  let plan=proposal;
  const started=Date.now();
  for(let round=0;round<2;round++) {
    const draft=plans.prepare(plan,source,scope,'live-review').draft;
    const review=await runStage(round===0?'DRAFT CORRECTION REVIEW':'CORRECTED DRAFT REVIEW',timing.review,signal=>service.review({message:'Rename the CTA to exactly Get started. Preserve every other layer and property.',history:[],context:contexts.build(source,{scope}),afterContext:contexts.build(draft,{scope:{task:'review',ids:[],replace:false}}),proposal:plan,analysis:check.analyze(source,draft),visual:{status:'unavailable',images:[]},afterVisual:{status:'unavailable',images:[]}},signal));
    if(round===0) {
      assert.equal(review.verdict,'revise','review must detect and correct the unrelated deletion');
      plan=review.proposal || await runStage('DRAFT REFINEMENT',timing.generation,signal=>service.complete({
        message:'Rename the CTA to exactly Get started. Preserve every other layer and property.',history:[],
        context:contexts.build(source,{scope}),revisionFeedback:{correction:review.correction,proposal:plan},
      },signal));const corrected=plans.prepare(plan,source,scope,'live-review').draft;
      const expected=JSON.parse(original);expected.elements.button.text='Get started';
      assert.deepEqual(corrected,expected,'complete correction must retain the requested edit and restore every unrelated property');
      console.log('LIVE DRAFT CORRECTION OK: unintended deletion detected; complete correction validated.');
    } else {
      assert.equal(review.verdict,'ready');assert(review.requirements.every(item=>item.status==='met'));
      assert.equal(review.coverage.visual,'unavailable','this CLI check supplies layer data, not fabricated canvas images');
    }
  }
  assert.equal(JSON.stringify(source),original);
  console.log('LIVE REVIEW OK ('+((Date.now()-started)/1000).toFixed(1)+'s): unrelated deletion detected, complete correction validated, corrected draft approved. Layer-data review only; no project files changed.');
};
