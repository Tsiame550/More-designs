'use strict';
const assert = require('node:assert/strict');
const plans = require('../js/webworks-assistant-plan');
const scene = require('../js/webworks-assistant-context');
const service = require('../src/lib/webworksAssistant');
const clone = value => JSON.parse(JSON.stringify(value));
const source = {page:'home',width:1440,height:900,breakpoint:'desktop',html:null,order:['shape','label','nav'],elements:{
  shape:{id:'shape',type:'rect',label:'CTA Button Copy',x:900,y:650,width:200,height:60,fill:'#0000ff',text:'',textColor:'#ffffff'},
  label:{id:'label',type:'text',label:'CTA text label',x:910,y:660,width:180,height:40,text:'Enroll Now'},
  nav:{id:'nav',type:'frame',label:'Navigation',x:0,y:0,width:1440,height:80,children:[{id:'nav-label',type:'text',x:20,y:20,width:100,height:40,text:'Account'}]},
}};
const scope={task:'edit',ids:['shape'],replace:false};
const context=scene.build(source,{scope,selectedIds:['shape']});
const rows=new Map(context.elements.map(row=>[row.id,row]));
assert.equal(context.editScope.mode,'selection');
assert.deepEqual(context.editScope.editableIds,['shape']);
assert.equal(rows.get('shape').editable,true);
assert.equal(rows.get('label').inScope,false,'overlapping sibling text is context, not a child of the selected shape');
assert.equal(rows.get('label').editable,false);
assert.equal(rows.get('label').parentId,null);
assert(context.editScope.contextOnlyIds.includes('label'));
const original=JSON.stringify(source);
const bad={kind:'proposal',operation:'batch',message:'Update the button and text label.',steps:[
  {operation:'edit',updates:[{id:'shape',props:{fill:'#2563eb'}},{id:'label',props:{text:'Get started'}}]},
  {operation:'duplicate',action:{ids:['shape','label'],dx:180,dy:0}},
]};
plans.validateShape(bad);
assert.throws(()=>plans.validateTargets(bad,context),error=>error.code==='OUTSIDE_SCOPE' && /Step 1:.*CTA text label/.test(error.message));
const pageContext=scene.build(source,{scope:{...scope,ids:[]},selectedIds:['shape']});
assert.equal(pageContext.editScope.mode,'page');
assert.equal(pageContext.elements.find(row=>row.id==='label').editable,true);
assert.doesNotThrow(()=>plans.validateTargets(bad,pageContext));
const nestedContext=scene.build(source,{scope:{...scope,ids:['nav']}});
assert.equal(nestedContext.elements.find(row=>row.id==='nav-label').inScope,true);
assert.doesNotThrow(()=>plans.validateTargets({kind:'proposal',operation:'edit',updates:[{id:'nav-label',props:{text:'Sign in'}}]},nestedContext));
const forged=clone(context);
forged.editScope={mode:'page',editableIds:['label']};
forged.elements.forEach(row=>{row.editable=true;row.inScope=true;});
assert.throws(()=>plans.validateTargets(bad,forged),error=>error.code==='OUTSIDE_SCOPE','permission flags are recomputed from scope and ancestry');
const locked=clone(source); locked.elements.nav.locked=true;
const lockedContext=scene.build(locked,{scope:{...scope,ids:['nav']}});
assert.equal(lockedContext.elements.find(row=>row.id==='nav-label').editable,false);
assert.throws(()=>plans.validateTargets({kind:'proposal',operation:'edit',updates:[{id:'nav-label',props:{text:'Unsafe'}}]},lockedContext),error=>error.code==='PROTECTED_TARGET');
assert.throws(()=>plans.validateTargets({kind:'proposal',operation:'delete',deleteIds:['invented']},context),error=>error.code==='UNKNOWN_TARGET');
const readOnly=scene.build(source,{scope:{...scope,task:'review'}});
assert.deepEqual(readOnly.editScope.editableIds,[]);
assert.equal(JSON.stringify(source),original);

const large={...source,elements:{},order:[]};
for (let i=0;i<200;i++) {
  const id='large-'+i; large.order.push(id);
  large.elements[id]={id,type:'text',label:'Layer '+i,text:'x'.repeat(2000),x:i,y:0,width:100,height:40};
}
const bounded=scene.build(large,{scope:{...scope,ids:['large-0']}});
assert(JSON.stringify(bounded).length<=170000);
assert(bounded.editScope.editableIds.every(id=>bounded.elements.some(row=>row.id===id)));
assert.equal(bounded.editScope.complete,false);

const response=plan=>({ok:true,json:async()=>({status:'completed',steps:[{type:'model_output',content:[{type:'text',text:JSON.stringify(plan)}]}]})});
(async()=>{
  const keys=['NEON_AI_GATEWAY_BASE_URL','NEON_AI_GATEWAY_TOKEN','WEBWORKS_AI_API_KEY','GEMINI_API_KEY'];
  const saved=Object.fromEntries(keys.map(key=>[key,process.env[key]])), originalFetch=global.fetch;
  try {
    keys.forEach(key=>delete process.env[key]); process.env.GEMINI_API_KEY='offline-scope-fixture';
    const input={message:'Update this button and its label, then duplicate both.',history:[],context:forged};
    let calls=0;
    global.fetch=async(_url,options)=>{
      calls++;
      const body=JSON.parse(options.body), request=JSON.parse(body.input);
      assert.deepEqual(body.response_format,{type:'text',mime_type:'application/json'});
      assert.deepEqual(request.context.scope.ids,['shape'],'repair cannot widen the request');
      assert.deepEqual(request.context.editScope.editableIds,['shape']);
      assert.equal(request.context.elements.find(row=>row.id==='label').editable,false);
      if (calls===1) return response(bad);
      assert.match(request.validation_feedback,/context only/);
      return response({kind:'reply',operation:'reply',message:'The label is a separate layer. Choose Whole page or select both layers.'});
    };
    const clarified=await service.complete(input);
    assert.equal(calls,2); assert.equal(clarified.kind,'reply');
    assert.equal(clarified.scopeSuggestion,'page');
    assert.equal(clarified.steps,undefined,'an invalid preview must not accompany a scope clarification');

    calls=0; global.fetch=async()=>{calls++;return response(bad);};
    const repeated=await service.complete(input);
    assert.equal(calls,2,'scope repair is bounded');
    assert.equal(repeated.kind,'reply'); assert.equal(repeated.scopeSuggestion,'page');
    assert.match(repeated.message,/separate layer outside your selection/);

    // A mistaken target can also be repaired inside the original selection.
    const ownText=clone(source); ownText.elements.shape.text='Enroll Now'; ownText.elements.label.y=100;
    const ownContext=scene.build(ownText,{scope});
    const repaired={kind:'proposal',operation:'batch',message:'Update the selected button and a new copy.',steps:[
      {operation:'edit',updates:[{id:'shape',props:{text:'Get started',textColor:'#ffffff'}}]},
      {operation:'duplicate',action:{ids:['shape'],dx:180,dy:0},as:'copy'},
      {operation:'edit',updates:[{id:'$copy',props:{text:'Learn more'}}]},
    ]};
    calls=0; global.fetch=async()=>response(++calls===1?bad:repaired);
    const corrected=await service.complete({...input,context:ownContext});
    assert.equal(corrected.kind,'proposal'); assert.equal(corrected.scopeSuggestion,undefined);
    const prepared=plans.prepare(corrected,ownText,scope,'scoped');
    assert.equal(prepared.draft.elements.shape.text,'Get started');
    assert.equal(prepared.draft.elements['scoped-step-2-action-1'].text,'Learn more');
    assert.deepEqual(prepared.draft.elements.label,ownText.elements.label);

    calls=0; global.fetch=async()=>{calls++;return response(bad);};
    const broad=await service.complete({...input,context:pageContext});
    assert.equal(calls,1); assert.equal(broad.kind,'proposal');
    assert.doesNotThrow(()=>plans.prepare(broad,source,{...scope,ids:[]},'broad'));
    assert.equal(JSON.stringify(source),original);

    // Protected or missing targets cannot be solved by a broader scope.
    for (const invalid of [
      {kind:'proposal',operation:'edit',message:'Change locked content.',updates:[{id:'nav-label',props:{text:'Unsafe'}}]},
      {kind:'proposal',operation:'delete',message:'Delete unknown content.',deleteIds:['invented']},
    ]) {
      calls=0; global.fetch=async()=>{calls++;return response(invalid);};
      await assert.rejects(service.complete({...input,context:lockedContext}),/locked|not included/);
      assert.equal(calls,2);
    }
    global.fetch=async()=>response({kind:'reply',operation:'reply',message:'Read-only advice.',scopeSuggestion:'page'});
    const reviewReply=await service.complete({...input,context:readOnly});
    assert.equal(reviewReply.scopeSuggestion,undefined,'read-only advice never requests edit escalation');
  } finally {
    global.fetch=originalFetch;
    keys.forEach(key=>saved[key]===undefined?delete process.env[key]:process.env[key]=saved[key]);
  }
  console.log('AI scope: context-only siblings, inherited permissions, bounded target repair, honest scope clarification, explicit page suggestions and context budgets passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
