'use strict';
/* Shared manual connection planner and disconnected-cycle regression checks. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const engine=require('../js/flow-engine');
const connections=require('../js/flow-connections');
const flow=()=>({
  nodes:[
    {id:'start',type:'trigger',config:{}},
    {id:'a',type:'set',config:{key:'x',value:'one'}},
    {id:'b',type:'condition',config:{field:'x',operator:'exists'}},
    {id:'yes',type:'log',config:{message:'yes'}},
    {id:'no',type:'log',config:{message:'no'}},
    {id:'unused',type:'log',config:{message:'unused'}}
  ],
  edges:[{from:'start',to:'a'},{from:'a',to:'b'},
    {from:'b',to:'yes',branch:'true'},{from:'b',to:'no',branch:'false'}]
});
function test(){
  let graph=flow();
  const original=JSON.stringify(graph.edges);
  let updated=connections.connect(graph,'b','unused','true',engine);
  assert.equal(graph.edges[2].to,'yes','Planner must not mutate original graph');
  assert.ok(updated.some(e=>e.from==='b'&&e.branch==='true'&&e.to==='unused'));
  assert.ok(updated.some(e=>e.from==='b'&&e.branch==='false'&&e.to==='no'));
  assert.ok(!updated.some(e=>e.to==='yes'));
  graph.edges=updated;
  assert.throws(()=>connections.connect(graph,'a','no',undefined,engine),/incoming connection/);
  assert.throws(()=>connections.connect(graph,'a','start',undefined,engine),/trigger/);
  assert.throws(()=>connections.connect(graph,'a','a',undefined,engine),/itself/);
  assert.throws(()=>connections.connect(graph,'b','yes',undefined,engine),/True or False/);
  assert.throws(()=>connections.connect(graph,'a','yes','true',engine),/Only condition/);
  assert.throws(()=>connections.connect(graph,'unused','start',undefined,engine),/trigger/);
  const same=connections.connect(graph,'b','no','false',engine);
  assert.deepEqual(same,graph.edges);
  assert.notEqual(same,graph.edges);
  const invalid=flow();
  invalid.edges=[{from:'start',to:'a'},{from:'b',to:'yes',branch:'true'},
    {from:'yes',to:'b'}];
  assert.throws(()=>engine.validate(invalid,{allowDisconnected:true}),/cycle/);
  assert.equal(JSON.stringify(flow().edges),original);

  const html=fs.readFileSync(path.join(__dirname,'..','flow.html'),'utf8');
  assert.match(html,/<script src="\/js\/flow-connections\.js"><\/script>/);
  assert.match(html,/beginCanvasConnection/);
  assert.match(html,/finishCanvasConnection/);
  assert.match(html,/data-branch="true"/);
  assert.match(html,/data-branch="false"/);
  assert.match(html,/MoreFlowConnections\.connect/);
  for(const block of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)){
    if(block[1].trim())new Function(block[1]);
  }
  console.log('MORE Flow manual connection checks passed.');
}
test();
