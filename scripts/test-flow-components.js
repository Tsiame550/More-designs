'use strict';
const assert=require('node:assert/strict');
const {extract,insert}=require('../src/lib/flowComponents');
const engine=require('../js/flow-engine');
const flow={nodes:[
 {id:'start',type:'trigger',config:{}},
 {id:'first',type:'set',config:{key:'name',value:'{{customer}}'}},
 {id:'second',type:'log',config:{message:'Hi {{name}}'}}],
 edges:[{from:'start',to:'first'},{from:'first',to:'second'}]};
async function main(){
 const component=extract(flow,['first','second']);
 assert.equal(component.entry,'first');
 assert.equal(component.exit,'second');
 assert.equal(component.nodes.length,2);
 const target={nodes:[{id:'start',type:'trigger',config:{}}],edges:[]};
 const inserted=insert(target,component,'saved');
 assert.equal(inserted.entry,'saved_first');
 assert.equal(inserted.exit,'saved_second');
 assert.equal(target.nodes.length,1,'Insertion must not mutate original workflow');
 inserted.flow.edges.push({from:'start',to:inserted.entry});
 engine.validate(inserted.flow);
 const result=await engine.run(inserted.flow,{customer:'Alex'});
 assert.equal(result.status,'success');
 assert.deepEqual(result.logs,['Hi Alex']);
 const reserved=extract({nodes:[
  {id:'start',type:'trigger',config:{}},
  {id:'component_start',type:'log',config:{message:'reserved'}}],
  edges:[{from:'start',to:'component_start'}]},['component_start']);
 const reservedResult=insert(target,reserved,'part');
 assert.equal(reservedResult.entry,'part_component_start');
 assert.equal(reservedResult.flow.nodes.length,2);
 assert.throws(()=>insert(target,component,'saved!'),/prefix/);
 assert.throws(()=>insert(inserted.flow,component,'saved'),/collision/);
 assert.throws(()=>extract(flow,['start','first']),/Trigger/);
 assert.throws(()=>extract(flow,['first','missing']),/missing/);
 const bad={...component,edges:[]};
 assert.throws(()=>insert(target,bad,'broken'),/linear chain/);
 console.log('MORE Flow reusable components: all checks passed');
}
main().catch(error=>{console.error(error);process.exitCode=1});
