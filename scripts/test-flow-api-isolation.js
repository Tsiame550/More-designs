'use strict';
/**
 * HTTP-level owner isolation test for MORE Flow. Uses a loopback-only,
 * ephemeral Express app, synthetic users, and mocked DB/provider services.
 * Real requireAuth is exercised with fake JWT verification and sessions.
 * Never contacts the production server, database or providers.
 */
const assert=require('node:assert/strict');
const Module=require('node:module');
const express=require('express');

const A='synthetic-user-a',B='synthetic-user-b';
const flowA='synthetic-flow-a',flowB='synthetic-flow-b';
const runB='synthetic-failed-run-b',credentialB='synthetic-credential-b';
const versionB='synthetic-version-b',versionHash='a'.repeat(64);
const secret='SECRET_TEST_ONLY_NEVER_EXPOSE';
const users=new Map([[A,{id:A,suspended:false}],[B,{id:B,suspended:false}]]);
const definitions={nodes:[{id:'start',type:'trigger',config:{}}],edges:[]};
const flows=new Map([
 [flowA,{id:flowA,user_id:A,name:'A',definition:definitions,enabled:false,trigger_kind:'manual'}],
 [flowB,{id:flowB,user_id:B,name:'B',definition:definitions,enabled:false,trigger_kind:'manual'}]
]);
const reads=[];
const db={
 async get(sql,params=[]){
  reads.push({sql,params});
  if(sql.includes('FROM sessions')) {
   return ['session-a','session-b'].includes(params[0])?{session_kind:'user',user_id:params[0]==='session-a'?A:B}:null;
  }
  if(sql.includes('FROM users WHERE id'))return users.get(params[0])||null;
  if(sql.includes('FROM flow_automations')) {
   const row=flows.get(params[0]);
   return row?.user_id===params[1]?row:null;
  }
  if(sql.includes('FROM jobs')&&sql.includes('status,finished_at'))return null;
  return null;
 },
 async all(sql,params=[]){
  reads.push({sql,params});
  if(sql.includes('FROM flow_automations'))return [...flows.values()].filter(x=>x.user_id===params[0]);
  if(sql.includes('FROM jobs')) {
   return params[0]===B&&params[1]===flowB?
    [{id:runB,status:'failed',error:'safe error',result:null,created_at:'2026-01-01',finished_at:'2026-01-01',retry_of:null}]:[];
  }
  return [];
 }
};
const versionHistory={
 list:async(userId,id)=>userId===B&&id===flowB?
  {current_fingerprint:versionHash,versions:[{id:versionB,reason:'created'}]}:null,
 get:async(userId,id,versionId)=>userId===B&&id===flowB&&versionId===versionB?
  {id:versionB,reason:'created',snapshot:{name:'Private B',
   definition:definitions,trigger_kind:'manual',schedule_rule:null,schedule_minutes:null}}:null,
 setCheckpoint:async(userId,id,versionId,input)=>
  userId===B&&id===flowB&&versionId===versionB?
   (typeof input?.pinned==='boolean'?
    {status:200,version:{id:versionB,pinned:input.pinned,checkpoint_label:input.label||null}}:
    {status:400,error:'Invalid checkpoint input'}):
   {status:404,error:'Workflow version not found'}
};
const credentials={
 list:async userId=>userId===B?[{id:credentialB,name:'B token',hostname:'example.invalid'}]:[],
 create:async()=>{throw Error('Credential creation deliberately disabled in isolation test');},
 remove:async(userId,id)=>userId===B&&id===credentialB
};
const flow={
 safe:row=>({...row}),
 webhookMatches:()=>false,
 update:async(id,userId)=>{const row=flows.get(id);return row?.user_id===userId?row:null;},
 forkFamily:async(userId,id)=>userId===B&&id===flowB?
  {origin:null,children:[{id:'fork-b',name:'Private fork',enabled:false}]}:null,
 fork:async(id,userId,input)=>{
  const row=flows.get(id);
  if(!row||row.user_id!==userId)return {status:404,error:'Workflow not found'};
  if(input?.version_id&&(input.version_id!==versionB||id!==flowB))
   return {status:404,error:'Published version not found'};
  if(input?.name&&input.name.length>120)return {status:400,error:'Bad fork name'};
  return {status:201,automation:{...row,id:'synthetic-fork',enabled:false},
   source_automation_id:id,source_version_id:input?.version_id||null};
 },
 setEnabled:async(id,userId)=>{const row=flows.get(id);return row?.user_id===userId?row:null;},
 restoreVersion:async(id,userId,versionId,expected)=>userId===B&&id===flowB&&versionId===versionB
  ?(expected===versionHash
    ?{status:200,automation:{...flows.get(flowB),enabled:false},restored_version_id:versionId}
    :{status:409,error:'Workflow changed'})
  :{status:404,error:'Automation not found'},
 retryFailed:async(id,userId,runId)=>{
  return userId===B&&id===flowB&&runId===runB?
   {status:409,error:'Synthetic run not retryable'}:
   {status:404,error:'Execution not found'};
 },
 enqueueRun:async()=>{throw Error('No jobs may be scheduled by isolation test');}
};
const fakeModules={
 '../lib/db':db,
 '../lib/flowAutomations':flow,
 '../lib/flowVersions':versionHistory,
 '../lib/flowReadiness':{inspect:async(userId,id)=>flows.get(id)?.user_id===userId?{checks:[],blocked:false,stale:false}:null},
 '../lib/flowUsage':{summary:async(userId,month)=>({
  month:month||'2026-11',timezone:'UTC',measure:'cloud_runs_queued',
  total:userId===A?2:7,monthly_limit:null,remaining:null,
  sources:[],daily:[],quota_enforced:false
 })},
 '../lib/flowSafeErrors':{safeRunResult:()=>null,genericError:()=> 'Execution failed'},
 '../lib/flowWorkerHealth':{health:async()=>null},
 '../lib/flowMetrics':{metrics:async()=>null},
 '../lib/flowAlerts':{alerts:async()=>null},
 '../lib/flowAlertNotifications':{
  preferences:async()=>null,setPreferences:async()=>null,
  history:async()=>null
 },
 '../lib/flowApiCredentials':credentials,
 '../lib/jwt':{verify:token=>{
  if(token==='test-a')return {sub:A,jti:'session-a'};
  if(token==='test-b')return {sub:B,jti:'session-b'};
  throw Error('Invalid test token');
 }},
 '../lib/authBypass':{
  isAuthDisabled:()=>false,
  ensureLocalDevUser:async()=>{throw Error('Test cannot bypass authentication')}
 }
};
const realLoad=Module._load;
Module._load=function(request,parent,isMain){
 const origin=(parent?.filename||'').replaceAll('\\','/');
 if((origin.endsWith('/src/routes/flow.js')||
     origin.endsWith('/src/middleware/auth.js')) &&
     Object.prototype.hasOwnProperty.call(fakeModules,request))
   return fakeModules[request];
 return realLoad.call(this,request,parent,isMain);
};
let router;
try{
 // Clear these only in this independent test process to ensure mocks load.
 for(const file of ['../src/routes/flow','../src/middleware/auth']){
  const id=require.resolve(file);delete require.cache[id];
 }
 router=require('../src/routes/flow');
} finally {Module._load=realLoad;}
const app=express();
app.use(express.json());
app.use('/flow',router);
async function main(){
 const server=app.listen(0,'127.0.0.1');
 try{
  await new Promise((resolve,reject)=>{
   if(server.listening)return resolve();
   server.once('listening',resolve);server.once('error',reject);
  });
  const base='http://127.0.0.1:'+server.address().port;
  const call=async(path,token,method='GET',body)=>{
   const result=await fetch(base+path,{method,
    headers:{...(token?{authorization:'Bearer '+token}:{}),
     ...(body?{'content-type':'application/json'}:{})},
    ...(body?{body:JSON.stringify(body)}:{})});
   const data=await result.json();
   assert.ok(!JSON.stringify(data).includes(secret),'Response leaked test secret');
   return {status:result.status,data};
  };
  // Exercise the REAL requireAuth flow, including fake live JWT session lookup.
  for(const path of ['/flow','/flow/'+flowB+'/runs','/flow/credentials']){
   assert.equal((await call(path)).status,401,'Anonymous access accepted: '+path);
   assert.equal((await call(path,'invalid')).status,401,'Invalid token accepted: '+path);
  }
  assert.equal((await call('/flow/usage')).status,401);
  assert.equal((await call('/flow/usage','invalid')).status,401);
  const usageA=await call('/flow/usage?month=2026-11','test-a');
  const usageB=await call('/flow/usage?month=2026-11','test-b');
  assert.equal(usageA.status,200);
  assert.equal(usageB.status,200);
  assert.equal(usageA.data.usage.total,2);
  assert.equal(usageB.data.usage.total,7);
  const a=await call('/flow','test-a');
  assert.equal(a.status,200);
  assert.deepEqual(a.data.automations.map(x=>x.id),[flowA]);
  const b=await call('/flow','test-b');
  assert.equal(b.status,200);
  assert.deepEqual(b.data.automations.map(x=>x.id),[flowB]);
  const readinessPath='/flow/'+flowB+'/readiness';
  assert.equal((await call(readinessPath,null,'POST',{})).status,401);
  assert.equal((await call(readinessPath,'test-a','POST',{})).status,404);
  assert.equal((await call(readinessPath,'test-b','POST',{})).status,200);
  // Real authenticated routes must scope version listing and restore.
  for(const suffix of ['/versions','/versions/'+versionB]){
   const path='/flow/'+flowB+suffix;
   assert.equal((await call(path)).status,401);
   assert.equal((await call(path,'test-a')).status,404);
   assert.equal((await call(path,'test-b')).status,200);
  }
  const checkpointPath='/flow/'+flowB+'/versions/'+versionB+'/checkpoint';
  assert.equal((await call(checkpointPath,null,'PATCH',{pinned:true,label:'Private'})).status,401);
  assert.equal((await call(checkpointPath,'test-a','PATCH',{pinned:true,label:'Private'})).status,404);
  assert.equal((await call(checkpointPath,'test-b','PATCH',{pinned:true,label:'Private'})).status,200);
  assert.equal((await call(checkpointPath,'test-b','PATCH',{invalid:true})).status,400);
  const forkPath='/flow/'+flowB+'/forks';
   assert.equal((await call(forkPath)).status,401);
   assert.equal((await call(forkPath,'test-a')).status,404);
   const family=await call(forkPath,'test-b');
   assert.equal(family.status,200);
   assert.deepEqual(family.data.children.map(row=>row.name),['Private fork']);
  assert.equal((await call(forkPath,null,'POST',{name:'Draft'})).status,401);
  assert.equal((await call(forkPath,'test-a','POST',{name:'Intrusion'})).status,404);
  assert.equal((await call(forkPath,'test-b','POST',{version_id:'invalid'})).status,404);
  assert.equal((await call(forkPath,'test-b','POST',{name:'x'.repeat(121)})).status,400);
  const forked=await call(forkPath,'test-b','POST',{name:'Sandbox',version_id:versionB});
  assert.equal(forked.status,201);
  assert.equal(forked.data.automation.enabled,false);
  assert.equal(forked.data.source_automation_id,flowB);
  assert.equal(forked.data.source_version_id,versionB);
  const restorePath='/flow/'+flowB+'/versions/'+versionB+'/restore';
  assert.equal((await call(restorePath,null,'POST',{expected_fingerprint:versionHash})).status,401);
  assert.equal((await call(restorePath,'test-a','POST',{expected_fingerprint:versionHash})).status,404);
  assert.equal((await call(restorePath,'test-b','POST',{expected_fingerprint:'0'.repeat(64)})).status,409);
  const restoredVersion=await call(restorePath,'test-b','POST',{expected_fingerprint:versionHash});
  assert.equal(restoredVersion.status,200);
  assert.equal(restoredVersion.data.automation.enabled,false);
  assert.equal((await call('/flow/'+flowB+'/runs','test-a')).status,404);
  assert.equal((await call('/flow/'+flowB+'/runs','test-b')).status,200);
  assert.equal((await call('/flow/'+flowB+'/run','test-a','POST',{})).status,404);
  assert.equal((await call('/flow/'+flowB,'test-a','PUT',{
   name:'intrusion',definition:definitions,trigger_kind:'manual'
  })).status,404);
  assert.equal((await call('/flow/'+flowB+'/enabled','test-a','PATCH',{enabled:true})).status,404);
  assert.equal((await call('/flow/'+flowB+'/runs/'+runB+'/retry','test-a','POST')).status,404);
  assert.equal((await call('/flow/'+flowB+'/runs/'+runB+'/retry','test-b','POST')).status,409);
  assert.deepEqual((await call('/flow/credentials','test-a')).data.credentials,[]);
  assert.deepEqual((await call('/flow/credentials','test-b')).data.credentials.map(x=>x.id),[credentialB]);
  assert.equal((await call('/flow/credentials/'+credentialB,'test-a','DELETE')).status,404);
  assert.equal((await call('/flow/credentials/'+credentialB,'test-b','DELETE')).status,200);
  assert.ok(reads.some(x=>x.sql.includes('FROM sessions')),
   'Actual auth middleware never checked a session');
  console.log('MORE Flow authenticated HTTP isolation checks passed.');
 }finally{await new Promise((resolve,reject)=>server.close(err=>err?reject(err):resolve()));}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
