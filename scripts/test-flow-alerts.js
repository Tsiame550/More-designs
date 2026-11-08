'use strict';

/**
 * MORE Flow alert regression checks. All network and database dependencies
 * are mocked. Assertions cover ownership, alert thresholds, and quiet states.
 */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Module=require('node:module');

let owned=true, enabled=true, states=[], health={};
const calls=[];
const database={
  async get(sql,params){
    calls.push({sql,params});
    return owned?{id:'flow-a',enabled}:null;
  },
  async all(sql,params){
    calls.push({sql,params});
    return states.map(status=>({status}));
  }
};
const worker={health:async()=>health};
const original=Module._load;
Module._load=function(request,parent,isMain){
  if((parent?.filename||'').replaceAll('\\','/').endsWith('/src/lib/flowAlerts.js')){
    if(request==='./db')return database;
    if(request==='./flowWorkerHealth')return worker;
  }
  return original.call(this,request,parent,isMain);
};
let alerts;
try{alerts=require('../src/lib/flowAlerts');}
finally{Module._load=original;}
async function main(){
  health={worker:{status:'online'},queue:{queued:0,stalled:0},limits:{saturated:false}};
  states=['failed','failed','failed'];
  let response=await alerts.alerts('owner','flow-a');
  assert.deepEqual(response.alerts.map(a=>a.code),['repeated_failures']);
  assert.ok(!JSON.stringify(response).includes('token'));
  assert.deepEqual(calls[0].params,['flow-a','owner']);
  assert.deepEqual(calls[1].params,['owner','flow-a']);
  assert.match(calls[1].sql,/LIMIT 3/);
  states=['failed','succeeded','failed'];
  response=await alerts.alerts('owner','flow-a');
  assert.equal(response.alerts.length,0);
  states=[];health={worker:{status:'offline'},queue:{queued:3,stalled:1},limits:{saturated:true}};
  response=await alerts.alerts('owner','flow-a');
  assert.deepEqual(response.alerts.map(a=>a.code),
    ['worker_offline','queue_full','stalled_executions']);
  enabled=false;
  response=await alerts.alerts('owner','flow-a');
  assert.ok(!response.alerts.some(a=>a.code==='worker_offline'));
  owned=false;calls.length=0;
  assert.equal(await alerts.alerts('outsider','flow-a'),null);
  assert.equal(calls.length,1,'No extra job query on unauthorized workflow');

  const route=fs.readFileSync(path.join(__dirname,'..','src/routes/flow.js'),'utf8');
  const page=fs.readFileSync(path.join(__dirname,'..','flow.html'),'utf8');
  const client=fs.readFileSync(path.join(__dirname,'..','js/flow-cloud.js'),'utf8');
  assert.match(route,/router\.get\('\/:id\/alerts'/);
  assert.match(page,/id="operationsAlerts"/);
  assert.match(page,/id="openOperations"/);
  assert.match(client,/openOperationsDashboard/);
  assert.match(client,/refreshAlerts/);
  console.log('MORE Flow operations alert checks passed.');
}
main().catch(e=>{console.error(e);process.exitCode=1});
