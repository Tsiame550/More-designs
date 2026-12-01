'use strict';
const assert=require('node:assert/strict'),engine=require('../js/flow-engine'),config=require('../js/flow-pause-config');
const definition={nodes:[{id:'t',type:'trigger',config:{}},{id:'before',type:'http',config:{url:'https://example.invalid/before',output:'first'}},
 {id:'approve',type:'approval',config:{approver:'owner',prompt:'Review this request',deadline_seconds:3600,reminder_seconds:60}},
 {id:'delay',type:'wait',config:{duration_seconds:60}},{id:'after',type:'http',config:{url:'https://example.invalid/after',body:'{}',field_mappings:[{target:{field:'body',path:['id']},source:{node_id:'before',path:['id']},transform:'identity'}]}}],
 edges:[{from:'t',to:'before'},{from:'before',to:'approve'},{from:'approve',to:'delay'},{from:'delay',to:'after'}]};
(async()=>{
 const checkpoints=[];let before=0,after=0;
 const options={snapshots:false,httpAction:async(node,data,render)=>{if(node.id==='before'){before++;return {id:'PRIVATE_PROVIDER_VALUE'};}after++;assert.deepEqual(JSON.parse(render(node.config.body,data)),{id:'PRIVATE_PROVIDER_VALUE'});return {ok:true};},suspend:async(node,state)=>checkpoints.push({node:node.id,state})};
 const first=await engine.run(definition,{private:'PRIVATE_INPUT'},options);assert.equal(first.status,'waiting');assert.equal(before,1);assert.equal(after,0);assert.equal(checkpoints[0].node,'approve');assert(!JSON.stringify(first).includes('PRIVATE'));
 const second=await engine.run(definition,{}, {...options,continuation:checkpoints[0].state});assert.equal(second.status,'waiting');assert.equal(before,1);assert.equal(checkpoints[1].node,'delay');
 const final=await engine.run(definition,{}, {...options,continuation:checkpoints[1].state});assert.equal(final.status,'success');assert.equal(before,1);assert.equal(after,1);assert.deepEqual(final.events.map(event=>event.nodeId),['t','before','approve','delay','after']);
 const local=await engine.run(definition,{}, {...options,suspend:undefined,httpAction:async()=>({id:'mock'})});assert.equal(local.status,'failed');assert.match(local.error,/cloud execution/);
 const safe=await engine.run(definition,{},{dryRun:true,httpAction:()=>{throw Error('No provider writes');},suspend:()=>{throw Error('No saved pauses');},mockOutputs:{before:{id:'synthetic'},after:{ok:true}}});assert.equal(safe.status,'success');
 const last={nodes:[{id:'t',type:'trigger',config:{}},{id:'end',type:'wait',config:{duration_seconds:1}}],edges:[{from:'t',to:'end'}]};let state;
 assert.equal((await engine.run(last,{}, {suspend:async(_node,value)=>{state=value;}})).status,'waiting');assert.equal(state.current,null);assert.equal((await engine.run(last,{}, {continuation:state})).status,'success');
 for(const node of [{type:'wait',config:{duration_seconds:0}},{type:'wait',config:{duration_seconds:604801}},{type:'approval',config:{approver:'other-user'}},{type:'approval',config:{prompt:'{{private}}'}},{type:'approval',config:{reminder_seconds:1}},{type:'wait',config:{duration_seconds:true}},{type:'approval',config:{review_fields:[['api_token']]}},{type:'approval',config:{review_fields:[['constructor']]}}])assert.throws(()=>config.config(node));
 const invalid=JSON.parse(JSON.stringify(definition));invalid.nodes[2].config.deadline_seconds=-1;assert.throws(()=>engine.validate(invalid));
 console.log('Flow pauses: checkpoint continuation preserves source outputs and order, skips prior actions, supports sequential/end waits, validates owner/static deadlines and bypasses pauses safely in simulation');
})().catch(error=>{console.error(error);process.exitCode=1;});
