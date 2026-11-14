'use strict';
const assert=require('node:assert/strict');
const iteration=require('../js/flow-iteration'),engine=require('../js/flow-engine'),mappings=require('../js/flow-mappings');
const {createRecord}=require('../src/lib/flowAirtable');
const path={paths:[['orders'],['lines']],group_size:1};
const input={customer:'PRIVATE_CUSTOMER',orders:[{id:'order-a',lines:[{Name:'A',Score:0},{Name:'B',Enabled:false}]},{id:'order-b',lines:[]},{id:'order-c',lines:[{Name:'C'}]}]};
const expanded=iteration.expand([input],path);
assert.equal(expanded.items.length,3);assert.equal(expanded.skipped,1);assert.equal(expanded.leaves,3);
assert.deepEqual(expanded.lineage,[[[0,0,0]],[[0,0,1]],[[0,2,0]]]);
assert.equal(expanded.items[1].loop.item.Enabled,false);assert.equal(expanded.items[1].loop.parents[0].id,'order-a');
assert.equal(expanded.items[2].customer,'PRIVATE_CUSTOMER');assert.equal(input.loop,undefined);
assert.deepEqual(iteration.preview([input],{...path,group_size:2}),{roots:1,leaves:3,jobs:2,skipped:1});
const groups=iteration.expand([input],{...path,group_size:2});assert.deepEqual(groups.items[0].loop.items,[{Name:'A',Score:0},{Name:'B',Enabled:false}]);assert.equal(groups.items[0].loop.item,undefined);assert.equal(groups.items[1].loop.contexts[0].parents[0].id,'order-c');
assert.deepEqual(iteration.expand([{x:[[{Name:'nested'}]]}],{paths:[['x'],[]]}).items[0].loop.item,{Name:'nested'});
assert.deepEqual(iteration.expand([{zero:0,enabled:false}],undefined).items,[{zero:0,enabled:false}]);
for(const config of [{paths:'orders'},{paths:[['__proto__']]},{paths:[['constructor']]},{paths:[['bad\nkey']]},{paths:[[],[],[],[]]},{paths:[[]],group_size:11},{paths:[],group_size:2},{paths:[],code:'eval'}])assert.throws(()=>iteration.config(config));
for(const root of [{orders:'bad'},{orders:[{}]},{orders:null},{loop:{},orders:[]}])assert.throws(()=>iteration.expand([root],path));
assert.throws(()=>iteration.expand([{orders:Array.from({length:1001},()=>({lines:[{}]}))}],path),/1000|visits|32 KB|2 MB/);
assert.throws(()=>iteration.expand([{orders:[{lines:[{Name:'x'.repeat(33000)}]}]}],path),/32 KB/);
const largeRoot={context:'x'.repeat(20000),orders:[{lines:Array.from({length:110},()=>({n:1}))}]};assert.throws(()=>iteration.expand([largeRoot],path),/2 MB|32 KB/);
assert(!JSON.stringify(iteration.preview([input],path)).includes('PRIVATE'));
(async()=>{
 let calls=0,payload;
 const rule={target:{field:'records',path:[],expected_type:'array'},source:{node_id:'t',path:['loop','items']},transform:'identity',required:true};
 const node={id:'batch',type:'airtable_create',config:{credential_id:'credential',base_id:'app1234567890ABCD',table_id:'tbl1234567890ABCD',write_mode:'batch',records:'[]',fields:'ignored invalid JSON',field_mappings:[rule]}};
 const flow={nodes:[{id:'t',type:'trigger',config:{}},node],edges:[{from:'t',to:'batch'}]};
 const deps={allowlist:'api.airtable.com',lookup:async()=>[{address:'8.8.8.8'}],bearerHeader:async()=>'Bearer synthetic',rateLimiter:{acquire:async()=>{},cooldown:async()=>{}},fetch:async(_url,options)=>{
  calls++;payload=JSON.parse(options.body);return new Response(JSON.stringify({records:payload.records.map((_,index)=>({id:'rec'+String(index+1).padStart(14,'0'),fields:{PRIVATE:'omitted'}}))}));
 }};
 const runInput={loop:{items:[{Name:'{{literal}}',Score:0},{Name:'B',Enabled:false}]}};
 const result=await engine.run(flow,runInput,{airtableCreate:(n,d,render)=>createRecord('owner',n,d,render,deps)});
 assert.equal(result.status,'success');assert.equal(calls,1);assert.deepEqual(payload,{records:[{fields:{Name:'{{literal}}',Score:0}},{fields:{Name:'B',Enabled:false}}]});
 assert.equal(result.data.airtable_record.count,2);assert.equal(result.data.airtable_record.records[1].index,1);assert(!JSON.stringify(result.data.airtable_record).includes('PRIVATE'));
 assert(mappings.catalog(flow,'batch').some(field=>field.path[0]==='count'));assert(!mappings.catalog(flow,'batch').some(field=>field.path[0]==='id'));
 const diagnostics=require('../js/flow-diagnostics');
 assert.equal(diagnostics.inspect(flow,engine,{input:runInput}).issues.some(issue=>issue.code==='airtable_batch'),false);
 const empty=JSON.parse(JSON.stringify(flow));empty.nodes[1].config.field_mappings=[];assert(diagnostics.inspect(empty,engine).issues.some(issue=>issue.code==='airtable_batch'));
 const variableChecks=require('../js/flow-variable-checks');
 empty.nodes[1].config.fields='{"Unused":"{{unknown_unused}}"}';assert(!JSON.stringify(variableChecks.inspect(empty,{})).includes('unknown_unused'));
 const mock=await engine.run(flow,runInput,{dryRun:true,airtableCreate:()=>{throw Error('No network in simulation');},mockOutputs:{batch:{count:2,records:[{id:'rec00000000000001',index:0}]}}});assert.equal(mock.status,'success');assert.equal(calls,1);
 for(const records of [[],Array.from({length:11},()=>({Name:'x'})),[{}],[null],[[1]],[{x:JSON.parse('{"__proto__":{}}')}],[{Name:'x'.repeat(13000)}]]){
  const bad=await engine.run(flow,{loop:{items:records}},{airtableCreate:(n,d,render)=>createRecord('owner',n,d,render,deps)});assert.equal(bad.status,'failed');assert.equal(calls,1);
 }
 const failed=await engine.run(flow,runInput,{airtableCreate:(n,d,render)=>createRecord('owner',n,d,render,{...deps,fetch:async()=>{calls++;return new Response(JSON.stringify({records:[{id:'rec00000000000001'}]}));}})});
 assert.equal(failed.status,'failed');assert.equal(calls,2);assert.match(failed.error,/may already/);
 const invalid=JSON.parse(JSON.stringify(flow));invalid.nodes[1].config.write_mode='single';assert.throws(()=>engine.validate(invalid),/inactive/);
 assert.equal(mappings.preview(rule,{loop:{items:{Name:'object'}}},node).ok,false);
 console.log('Collection iteration and Airtable batching: nested paths, grouping, context, empty/missing arrays, bounds, typed payloads, literal templates, safe mocks and uncertain responses passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
