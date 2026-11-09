'use strict';
/** Variable reference preflight checks; does not call third-party services. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const checks=require('../js/flow-variable-checks');
const engine=require('../js/flow-engine');
const diagnostics=require('../js/flow-diagnostics');
const base=()=>({
 nodes:[
  {id:'start',type:'trigger',config:{}},
  {id:'set',type:'set',config:{key:'customer',value:'{{name}}'}},
  {id:'decision',type:'condition',config:{field:'customer',operator:'exists'}},
  {id:'yes',type:'log',config:{message:'{{customer}} {{order.id}}'}},
  {id:'no',type:'log',config:{message:'No order'}},
 ],
 edges:[
  {from:'start',to:'set'},{from:'set',to:'decision'},
  {from:'decision',to:'yes',branch:'true'},
  {from:'decision',to:'no',branch:'false'}
 ]
});
const clean=base();
assert.deepEqual(checks.inspect(clean,{name:'A',order:{id:3}}),[]);
const before=JSON.stringify(clean);
assert.equal(diagnostics.inspect(clean,engine,{
 input:{name:'A',order:{id:3}},variableChecks:checks
}).ready,true);
assert.equal(JSON.stringify(clean),before,'Analysis must not mutate the graph');
const nested=checks.inspect(clean,{name:'A',order:{}});
assert.ok(nested.some(i=>i.code==='example_field_missing'&&i.nodeId==='yes'));
const absent=checks.inspect(clean,{name:'A'});
assert.ok(absent.some(i=>i.code==='variable_unverified'&&i.nodeId==='yes'));
const future=base();
future.nodes[3].config.message='{{later}}';
future.nodes[4].type='set';future.nodes[4].config={key:'later',value:'done'};
const messages=checks.inspect(future,{name:'A'});
assert.ok(messages.some(i=>i.code==='variable_not_upstream'&&i.nodeId==='yes'));
const warning=diagnostics.inspect(future,engine,{
 input:{name:'A'},variableChecks:checks
});
assert.equal(warning.ready,true,'Unknown variables must warn, not prevent cloud saving');
const pathOwned=base();
pathOwned.nodes[3].config.message='{{customer}}';
assert.deepEqual(checks.inspect(pathOwned,{name:'A'}),[]);
const external=base();
external.nodes[1]={id:'set',type:'http',config:{
 url:'https://api.example.com',output:'api_response',body:'{"name":"{{name}}"}'
}};
// The original Set step produced "customer"; after replacing it with HTTP,
 // the condition must inspect an output that still exists.
external.nodes[2].config.field='api_response';
external.nodes[3].config.message='{{api_response.items}}';
assert.deepEqual(checks.inspect(external,{name:'A'}),[],
 'Provider object nested properties are not inferred without a schema');
assert.equal(checks.inspect(external,{name:'A'}).length,0);
const repeated=base();
repeated.nodes[3].config.message='{{missing}} and {{missing}}';
const unique=checks.inspect(repeated,{name:'A'});
assert.equal(unique.filter(i=>i.code==='variable_unverified').length,1);
const page=fs.readFileSync(path.join(__dirname,'..','flow.html'),'utf8');
assert.match(page,/<script src="\/js\/flow-variable-checks\.js"><\/script>/);
assert.match(page,/variableChecks:MoreFlowVariableChecks/);
for(const match of page.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g))
 if(match[1].trim())new Function(match[1]);
console.log('MORE Flow reference validation checks passed.');
