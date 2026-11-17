'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const plans = require('../js/webworks-assistant-plan');
const service = require('../src/lib/webworksAssistant');
const clone = value => JSON.parse(JSON.stringify(value));
const layer = (id, props = {}) => ({id,type:'rect',x:10,y:20,width:100,height:40,rotation:0,...props});
const source = {
  page:'home',width:1440,height:900,breakpoint:'desktop',html:null,
  order:['nav','a','b','unused','heading'],
  elements:{
    nav:layer('nav',{type:'frame',x:0,y:0,width:1440,height:80,children:[layer('brand',{type:'text',text:'Brand',x:20})]}),
    a:layer('a',{text:'Sign in',textColor:'#ffffff'}),
    b:layer('b',{x:400}),
    unused:layer('unused',{type:'text',text:'Unused'}),
    heading:layer('heading',{type:'text',text:'Page heading',y:200}),
  },
  links:[{id:'remove',sourceId:'unused',targetFrameId:'nav'},{id:'keep',sourceId:'brand',targetFrameId:'nav'},{id:'external-page',sourceId:'a',targetPageId:'other'}],
};
const scope = {task:'edit',ids:[],replace:false};
const edit = (id, props) => ({operation:'edit',updates:[{id,props}]});
const action = (operation, ids, options = {}) => ({operation,action:{ids,...options}});
function prepare(steps, snap = source, currentScope = scope) {
  const before = JSON.stringify(snap), proposal = {kind:'proposal',operation:'batch',steps};
  try { return plans.prepare(proposal,snap,currentScope,'batch-test'); }
  finally { assert.equal(JSON.stringify(snap),before,'success and failure both preserve the entire source snapshot'); }
}

const steps = [
  edit('a',{text:'Login'}),
  {operation:'delete',deleteIds:['unused']},
  {...action('duplicate',['nav'],{dx:0,dy:120}),as:'copy'},
  edit('$copy:0/0',{text:'Copied brand'}),
  {operation:'insert',as:'panel',elements:[{type:'frame',props:{x:0,y:300,width:400,height:200,label:'New panel'},children:[{type:'text',props:{x:20,y:20,width:200,height:50,text:'Initial copy'}}]}]},
  action('reparent',['a'],{parentId:'nav'}),
  action('reparent',['b'],{parentId:'$panel'}),
  edit('$panel:0/0',{text:'Welcome'}),
];
const result = prepare(steps), draft = result.draft;
assert.equal(result.stepCount,8); assert.equal(result.requestedStepCount,8);
assert(!draft.elements.unused && !draft.elements.a && !draft.elements.b);
assert(draft.elements.heading);
assert.deepEqual(result.removedIds,['unused']);
assert.equal(draft.elements.nav.children.at(-1).text,'Login');
assert.equal(draft.elements.nav.children.at(-1).textColor,'#ffffff');
const copiedNav = draft.elements['batch-test-step-3-action-1'];
assert.equal(copiedNav.children[0].text,'Copied brand');
assert.equal(draft.elements.nav.children[0].text,'Brand');
const panel = draft.elements['batch-test-step-5-1'];
assert.equal(panel.children[0].text,'Welcome'); assert.equal(panel.children[1].id,'b');
assert.equal(panel.children[1].x,400); assert.equal(panel.children[1].y,-280);
assert(!draft.links.some(link=>link.id==='remove'));
const copiedLink = draft.links.find(link=>link.sourceId===copiedNav.children[0].id);
assert.equal(copiedLink.targetFrameId,copiedNav.id);
assert(draft.links.some(link=>link.id==='external-page' && link.targetPageId==='other'));
assert.deepEqual(result.selectionIds,['b']);

// New groups, promoted children and copied nodes retain the original scope's authority.
const selected = { ...scope,ids:['a','b'] };
const regrouped = prepare([
  {...action('group',['a','b']),as:'joined'},
  edit('$joined',{label:'Cards'}),
  {...action('ungroup',['$joined']),as:'released'},
  action('move',['$released'],{dx:30}),
],source,selected);
assert.equal(regrouped.draft.elements.a.x,40); assert.equal(regrouped.draft.elements.b.x,430);
const removedSelection = prepare([{operation:'delete',deleteIds:['a']},edit('b',{text:'Kept'})],source,selected);
assert(!removedSelection.draft.elements.a); assert.equal(removedSelection.draft.elements.b.text,'Kept');
const derived = prepare([{...action('duplicate',['a']),as:'copied'},{operation:'delete',deleteIds:['a']},edit('$copied',{text:'New copy'})],source,{...scope,ids:['a']});
assert.equal(derived.draft.elements['batch-test-step-1-action-1'].text,'New copy');
assert.throws(()=>prepare([{operation:'delete',deleteIds:['a']},edit('b',{text:'Escaped'})],source,{...scope,ids:['a']}),/Step 2:.*cannot expand to Whole page/);
assert.throws(()=>prepare([{...action('duplicate',['a']),as:'copied'},edit('b',{text:'Escaped'})],source,{...scope,ids:['a']}),/Step 2:.*scope/);
assert.throws(()=>prepare([edit('a',{text:'First'}),steps[4]],source,{...scope,ids:['a']}),/Step 2:.*Whole page/);
assert.throws(()=>prepare([edit('a',{text:'First'}),action('reparent',['a'],{parentId:'nav'})],source,{...scope,ids:['a']}),/Step 2:.*scope/);
assert.throws(()=>prepare([edit('a',{text:'First'}),edit('b',{text:'Next'})],source,{...scope,ids:['a','missing']}),/selection changed/);

// Aliases resolve only typed IDs. User text and style data remain literal.
const literal = prepare([{...action('move',['a'],{dx:10}),as:'card'},edit('$card',{text:'$card'})]);
assert.equal(literal.draft.elements.a.text,'$card');
const multiple = prepare([{...action('duplicate',['a','b']),as:'cards'},action('move',['$cards'],{dx:10})]);
assert.equal(multiple.draft.elements['batch-test-step-1-action-1'].x,40);
assert.equal(multiple.draft.elements['batch-test-step-1-action-2'].x,430);
assert.throws(()=>prepare([{...action('duplicate',['a','b']),as:'cards'},edit('$cards',{text:'Ambiguous'})]),/Step 2:.*indexed result/);
assert.throws(()=>prepare([{...action('duplicate',['nav']),as:'copy'},edit('$copy:0/999',{text:'Missing'})]),/Step 2:.*missing/);
assert.throws(()=>prepare([{...action('duplicate',['a']),as:'copy'},{operation:'delete',deleteIds:['$copy']},edit('$copy',{text:'Stale'})]),/Step 3:.*removed/);
assert.throws(()=>prepare([edit('$future',{text:'Wrong order'}),{...action('duplicate',['a']),as:'future'}]),/Step 1:.*earlier step/);
assert.throws(()=>prepare([{...action('move',['a'],{dx:10}),as:'same'},{...action('move',['b'],{dx:10}),as:'same'}]),/Step 2:.*unique/);
assert.throws(()=>prepare([{operation:'delete',deleteIds:['a'],as:'gone'},edit('b',{text:'Next'})]),/Step 1:.*produces layers/);

// Redundant steps are skipped, and final net no-ops never create a preview.
const skipped = prepare([{...action('move',['a'],{dx:0}),as:'same'},edit('$same',{text:'Changed'})]);
assert.equal(skipped.stepCount,1); assert.equal(skipped.requestedStepCount,2);
assert.throws(()=>prepare([edit('a',{text:'Sign in'}),action('move',['a'],{dx:0})]),error=>error.code==='NO_DESIGN_CHANGE');
assert.throws(()=>prepare([action('move',['a'],{dx:20}),action('move',['a'],{dx:-20})]),error=>error.code==='NO_DESIGN_CHANGE');
assert.throws(()=>prepare([{...action('group',['a','b']),as:'temporary'},action('ungroup',['$temporary'])]),error=>error.code==='NO_DESIGN_CHANGE','dictionary insertion order cannot turn an unchanged design into a preview');

// A late failure cannot leak an earlier valid edit or cleanup of links.
for (const flag of ['locked','mainId','_editing']) {
  const protectedSource = clone(source); protectedSource.elements.nav[flag] = flag==='mainId'?'component':true;
  assert.throws(()=>prepare([edit('a',{text:'Partial edit'}),edit('brand',{text:'Protected'})],protectedSource),/Step 2:.*locked|Step 2:.*linked/);
}
assert.throws(()=>prepare([edit('a',{text:'Partial edit'}),{operation:'delete',deleteIds:['missing']}]),/Step 2:.*identified/);
assert.throws(()=>prepare([edit('a',{text:'Partial edit'}),action('reparent',['nav'],{parentId:'nav'})]),/Step 2:.*itself/);
assert.throws(()=>prepare(steps,{...source,html:'<p>Imported</p>'}),/imported HTML/);
assert.throws(()=>prepare(steps,{...source,breakpoint:'mobile'}),/Desktop/);
assert.throws(()=>prepare(steps,source,{...scope,task:'review'}),/read-only/);
assert.throws(()=>prepare([{operation:'replace',elements:steps[4].elements},edit('a',{text:'Next'})],source,{...scope,replace:true}),/replacement must be a separate/);
assert.throws(()=>prepare([{operation:'batch',steps},edit('a',{text:'Next'})]),/single editing operation/);
assert.throws(()=>prepare([edit('a',{text:'Only step'})]),/2–12/);
assert.throws(()=>prepare(Array.from({length:13},()=>edit('a',{text:'Repeated'}))),/2–12/);
assert.throws(()=>plans.validateShape({kind:'proposal',operation:'batch',steps,updates:[{id:'a',props:{text:'Mixed root'}}]}),/only steps/);
assert.throws(()=>prepare([{...edit('a',{text:'First'}),kind:'proposal'},edit('b',{text:'Second'})]),/unsupported options/);
assert.throws(()=>plans.validateShape({kind:'proposal',operation:'edit',updates:steps[0].updates,steps}),/Use batch/);

const large = clone(source);
large.elements.nav.children = Array.from({length:61},(_,i)=>layer('child-'+i));
assert.throws(()=>prepare([action('duplicate',['nav']),action('duplicate',['nav'])],large),/Step 2:.*too many layers/);
const many = { ...source,elements:{},order:[],links:[] };
for (let i=0;i<120;i++) { const id='many-'+i; many.elements[id]=layer(id); many.order.push(id); }
assert.throws(()=>prepare([{...action('move',many.order,{dx:1}),as:'many'},...Array.from({length:3},()=>action('move',['$many'],{dx:1}))],many),/Step 4:.*after resolving results/);
const collision = clone(source); collision.elements.nav.children[0].id='batch-test-step-2-1';
assert.throws(()=>prepare([edit('a',{text:'First'}),steps[4]],collision),/Step 2:.*invalid layer identifier/);

const box = {};
vm.createContext(box);
for (const name of ['layer-layout','layer-actions','webworks-assistant-plan']) vm.runInContext(fs.readFileSync('js/'+name+'.js','utf8'),box);
assert.deepEqual(clone(box.WebworksAssistantPlan.prepare({kind:'proposal',operation:'batch',steps},source,scope,'batch-test')),result,'Node and browser must calculate identical transaction drafts');

(async()=>{
  const keys = ['NEON_AI_GATEWAY_BASE_URL','NEON_AI_GATEWAY_TOKEN','WEBWORKS_AI_API_KEY','GEMINI_API_KEY'];
  const saved = Object.fromEntries(keys.map(key=>[key,process.env[key]])), originalFetch=global.fetch;
  try {
    keys.forEach(key=>delete process.env[key]); process.env.GEMINI_API_KEY='offline-batch-fixture';
    let calls=0;
    global.fetch=async(_url,options)=>{
      calls++;
      const body=JSON.parse(options.body), request=JSON.parse(body.input), schema=body.response_format.schema;
      assert(schema.properties.operation.enum.includes('batch'));
      assert(!schema.properties.steps.items.properties.operation.enum.includes('batch'));
      assert(!schema.properties.steps.items.properties.operation.enum.includes('replace'));
      assert.equal(schema.properties.steps.items.properties.as.type,'string');
      assert.equal(schema.properties.steps.items.properties.elements.items.properties.props.required.length,4);
      assert.equal(request.context.capabilities.maxBatchSteps,12);
      const proposal={kind:'proposal',operation:'batch',message:'Preview the requested changes.',steps:calls===1?[edit('$future',{text:'Wrong order'}),steps[0]]:steps};
      if (calls===2) assert.match(request.validation_feedback,/earlier step/);
      return {ok:true,json:async()=>({status:'completed',steps:[{type:'model_output',content:[{type:'text',text:JSON.stringify(proposal)}]}]})};
    };
    const reply=await service.complete({message:'Clean up this design.',history:[],context:{scope}});
    assert.equal(calls,2,'one structural correction can repair an invalid result reference');
    assert.equal(reply.operation,'batch');
    assert.deepEqual(plans.prepare(reply,source,scope,'batch-test').draft,draft);
    global.fetch=async(_url,options)=>{
      const schema=JSON.parse(options.body).response_format.schema;
      assert.equal(schema.properties.steps.items.properties.elements,undefined,'selected scope cannot advertise insertion');
      assert(!schema.properties.steps.items.properties.operation.enum.includes('insert'));
      return {ok:true,json:async()=>({status:'completed',steps:[{type:'model_output',content:[{type:'text',text:JSON.stringify({kind:'proposal',operation:'batch',message:'Edit selected content.',steps:[edit('a',{text:'Login'}),action('move',['a'],{dx:20})]})}]}]})};
    };
    const scopedReply=await service.complete({message:'Rename and move this.',history:[],context:{scope:{...scope,ids:['a']}}});
    assert.equal(plans.prepare(scopedReply,source,{...scope,ids:['a']},'scoped').draft.elements.a.text,'Login');
  } finally {
    global.fetch=originalFetch;
    keys.forEach(key=>saved[key]===undefined?delete process.env[key]:process.env[key]=saved[key]);
  }
  console.log('AI combined proposals: ordered mixed edits, result references, scope lineage, atomic failures, net no-ops, budgets, parity and provider schema/correction passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
