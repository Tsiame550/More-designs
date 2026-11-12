'use strict';
/* Isolated fork tests: no network, real DB or provider calls. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Module=require('node:module');
const target=require.resolve('../src/lib/flowAutomations');
const original={id:'source',user_id:'alice',name:'Production',
 definition:{name:'Production',nodes:[{id:'start',type:'trigger',config:{}}],edges:[]},
 trigger_kind:'manual',schedule_minutes:null,schedule_rule:null,
 webhook_secret_hash:'SECRET_NOT_COPYABLE',enabled:true,next_run_at:null};
const previous={name:'Old webhook',definition:original.definition,
 trigger_kind:'webhook',schedule_minutes:null,schedule_rule:null};
let inserted=null,number=0;
const written=[],snapshots=[],receipts=new Map(),lineage=[];
let sourceDeleted=false;
const tx={
 async get(sql,params=[]){
  if(sql.includes('flow_fork_requests'))return receipts.get(JSON.stringify(params))||null;
  if(sql.includes('FOR UPDATE')&&sql.includes('flow_automations'))
   return params[0]==='source'&&params[1]==='alice'?original:null;
  if(sql.includes('flow_automation_versions'))
   return params[0]==='historical'&&params[1]==='source'&&params[2]==='alice'?
    {snapshot:previous}:null;
  if(sql.includes('flow_automations')&&inserted?.id===params[0])return inserted;
  return null;
 },
 async run(sql,params=[]){
  if(sql.includes('INSERT INTO flow_fork_lineage')){
   lineage.push({fork_id:params[0],user_id:params[1],source_id:params[2],
    source_name:params[3],source_version_id:params[4],created_at:'2026-11-11T00:00:00Z'});
   return;
  }
  if(sql.includes('INSERT INTO flow_fork_requests')){
   receipts.set(JSON.stringify(params.slice(0,3)),{request_hash:params[3],
    fork_id:params[4],source_version_id:params[5]});return;
  }
  assert.match(sql,/INSERT INTO flow_automations/);
  inserted={id:params[0],user_id:params[1],name:params[2],
   definition:JSON.parse(params[3]),trigger_kind:params[4],
   schedule_minutes:params[5],schedule_rule:params[6],
   webhook_secret_hash:params[7],enabled:false,next_run_at:null};
  written.push(inserted);
 }
};
const fakeDb={
 transaction:async fn=>fn(tx),
 get:async(sql,params=[])=>{
  if(sql.includes('SELECT id FROM flow_automations')){
   if(params[1]!=='alice')return null;
   if(params[0]==='source')return sourceDeleted?null:{id:'source'};
   return written.some(row=>row.id===params[0])?{id:params[0]}:null;
  }
  if(sql.includes('FROM flow_fork_lineage l')){
   const link=lineage.find(row=>row.fork_id===params[0]&&row.user_id===params[1]);
   return link?{...link,source_id:sourceDeleted?null:link.source_id,
    current_source_name:sourceDeleted?null:original.name}:null;
  }
  return null;
 },
 all:async(sql,params=[])=>{
  if(!sql.includes('FROM flow_fork_lineage l'))throw Error('Unexpected select');
  return lineage.filter(link=>link.source_id===params[0]&&link.user_id===params[1])
   .map(link=>({link,child:written.find(row=>row.id===link.fork_id&&
    (row.user_id||'alice')===link.user_id)}))
   .filter(entry=>Boolean(entry.child)) // Match SQL's INNER JOIN before LIMIT.
   .sort((a,b)=>b.link.created_at.localeCompare(a.link.created_at)||
    b.child.id.localeCompare(a.child.id))
   .slice(0,26).map(({link,child})=>({
    id:child.id,name:child.name,enabled:child.enabled,
    source_version_id:link.source_version_id,created_at:link.created_at
   }));
 }
};
const mocks={
 './db':fakeDb,
 'uuid':{v4:()=> 'fork-'+(++number)},
 './flowVersions':{
  snapshot:row=>({name:row.name,definition:row.definition,
   trigger_kind:row.trigger_kind,schedule_minutes:row.schedule_minutes??null,
   schedule_rule:row.schedule_rule??null}),
  fingerprint:()=> 'a'.repeat(64),
  record:async(_tx,row)=>{snapshots.push(row.id);}
 },
 '../../js/flow-engine':{validate:flow=>assert(Array.isArray(flow.nodes))},
 './flowCalendar':{validate:rule=>rule}
};
const originalLoad=Module._load;
Module._load=function(request,parent,isMain){
 if(parent?.filename===target){
  if(Object.prototype.hasOwnProperty.call(mocks,request))
   return mocks[request];
  if(request.startsWith('./'))return {};
 }
 return originalLoad.call(this,request,parent,isMain);
};
let flow;
try{
 delete require.cache[target];
 flow=require(target);
}finally{Module._load=originalLoad;}
async function main(){
 assert.deepEqual(flow.validateForkInput({name:' Sandbox '}),{
  idempotency_key:null,name:'Sandbox',version_id:null,expected_fingerprint:null});
 for(const input of [null,[],{enabled:true},{name:' '},
  {name:'line\nbreak'},{name:'x'.repeat(121)},
  {version_id:7},{expected_fingerprint:'bad'},{idempotency_key:''},
  {idempotency_key:'x'.repeat(129)},{idempotency_key:{}}])
  assert(flow.validateForkInput(input).error);
 const sourceBefore=JSON.stringify(original);
 const sandbox=await flow.fork('source','alice',{
  name:'Sandbox',expected_fingerprint:'a'.repeat(64)});
 assert.equal(sandbox.status,201);
 assert.equal(sandbox.automation.name,'Sandbox');
 assert.equal(sandbox.automation.enabled,false);
 assert.equal(sandbox.automation.next_run_at,null);
 assert.equal(sandbox.automation.webhook_secret_hash,undefined);
 assert.deepEqual(sandbox.automation.definition,original.definition);
 assert.equal(sandbox.source_automation_id,'source');
 assert.equal(sandbox.source_version_id,null);
 assert.equal(JSON.stringify(original),sourceBefore);
 assert.equal((await flow.fork('source','other',{})).status,404);
 assert.equal((await flow.fork('source','alice',{version_id:'missing'})).status,404);
 assert.equal((await flow.fork('source','alice',{
  expected_fingerprint:'0'.repeat(64)})).status,409);
 assert.equal((await flow.fork('source','alice',{enabled:true})).status,400);
 const historical=await flow.fork('source','alice',{
  version_id:'historical',name:'Archived test'});
 assert.equal(historical.status,201);
 assert.equal(historical.source_version_id,'historical');
 assert.equal(historical.automation.trigger_kind,'webhook');
 assert.equal(historical.automation.enabled,false);
 assert.match(historical.webhook_secret,/^[a-f0-9]{64}$/);
 assert.notEqual(written[1].webhook_secret_hash,original.webhook_secret_hash);
 assert.equal(historical.automation.webhook_secret_hash,undefined);
 assert.equal(written.length,2);
 assert.equal(snapshots.length,2);
 assert.equal(original.enabled,true);
 assert.equal(lineage.length,2,'Every successful fork records one origin');
 const origin=await flow.forkFamily('alice',historical.automation.id);
 assert.equal(origin.origin.source_id,'source');
 assert.equal(origin.origin.source_name,original.name);
 assert.equal(origin.origin.current_source_name,original.name);
 assert.equal(origin.origin.source_version_id,'historical');
 original.name='Renamed production';
 const renamed=await flow.forkFamily('alice',historical.automation.id);
 assert.equal(renamed.origin.source_name,'Production',
  'Recorded provenance must not change when the source is renamed');
 assert.equal(renamed.origin.current_source_name,'Renamed production');
 original.name='Production';
 assert.deepEqual(origin.children,[]);
 const family=await flow.forkFamily('alice','source');
 assert.equal(family.origin,null);
 assert.equal(family.children_has_more,false,'Exactly two children are not truncated');
 assert.equal(family.children.length,2);
 assert(family.children.every(row=>row.enabled===false));
 assert.equal(await flow.forkFamily('bob','source'),null);
 assert.equal(await flow.forkFamily('alice','unknown'),null);
 // Test both sides of the 25-child boundary independently. A full page
 // alone must not imply truncation; only an actual 26th row does.
 const existingChildren=written.slice();
 const existingLineage=lineage.slice();
 for(const count of [0,1,24,25,26,31]){
  written.splice(0,written.length,...existingChildren);
  lineage.splice(0,lineage.length,...existingLineage);
  // The source already has two children. Add exactly the required number.
  for(let n=0;n<count-2;n++){
   const id='extra-'+n;
   written.push({id,name:id,enabled:false});
   lineage.push({fork_id:id,user_id:'alice',source_id:'source',
    source_version_id:null,created_at:'2026-11-11T00:00:00Z'});
  }
  if(count<2){
   written.splice(count);
   lineage.splice(count);
  }
  const paged=await flow.forkFamily('alice','source');
  assert.equal(paged.children.length,Math.min(count,25),
   'Incorrect number of children for '+count+' forks');
  assert.equal(paged.children_has_more,count>25,
   'Incorrect truncation flag for '+count+' forks');
  assert.equal(paged.children_limit,25);
  // The API returns newest forks first, and never returns a 26th child.
  const expectedIds=lineage.filter(link=>link.source_id==='source'&&link.user_id==='alice')
   .sort((a,b)=>b.created_at.localeCompare(a.created_at)||b.fork_id.localeCompare(a.fork_id))
   .slice(0,25).map(link=>link.fork_id);
  assert.deepEqual(paged.children.map(child=>child.id),expectedIds,
   'Incorrect fork history order or selected children for '+count+' forks');
 }
 written.splice(0,written.length,...existingChildren);
 lineage.splice(0,lineage.length,...existingLineage);
 // Creation time takes precedence over lexicographic workflow ID.
 // This catches regressions where the mock or query sorts only by ID.
 written.push({id:'older-z',name:'Older',enabled:false});
 lineage.push({fork_id:'older-z',user_id:'alice',source_id:'source',
  source_version_id:null,created_at:'2026-11-10T00:00:00Z'});
 written.push({id:'newer-a',name:'Newer',enabled:false});
 lineage.push({fork_id:'newer-a',user_id:'alice',source_id:'source',
  source_version_id:null,created_at:'2026-11-12T00:00:00Z'});
 const chronological=await flow.forkFamily('alice','source');
 assert.deepEqual(chronological.children.map(child=>child.id),
  ['newer-a',...existingLineage.map(link=>link.fork_id).sort().reverse(),'older-z']);
 written.splice(0,written.length,...existingChildren);
 lineage.splice(0,lineage.length,...existingLineage);
 // An unrelated account's lineage must not leak into the owner's history,
 // even if it references the same source ID. Deleted child rows are excluded.
 written.push({id:'foreign-child',name:'Private fork',enabled:false});
 lineage.push({fork_id:'foreign-child',user_id:'bob',source_id:'source',
  source_version_id:null,created_at:'2026-11-13T00:00:00Z'});
 // Missing children must not count toward the 26-row page or appear in it.
 lineage.push({fork_id:'deleted-child',user_id:'alice',source_id:'source',
  source_version_id:null,created_at:'2026-11-14T00:00:00Z'});
 const isolated=await flow.forkFamily('alice','source');
 assert.deepEqual(isolated.children.map(child=>child.id),
  existingLineage.map(link=>link.fork_id).sort().reverse());
 assert.equal(isolated.children_has_more,false);
 written.splice(0,written.length,...existingChildren);
 lineage.splice(0,lineage.length,...existingLineage);
 // A lost response cannot create a second copy or reveal its secret again.
 const options={version_id:'historical',name:'Retry test',idempotency_key:'request-1'};
 const first=await flow.fork('source','alice',options);
 const replay=await flow.fork('source','alice',options);
 assert.equal(first.status,201);
 assert.equal(replay.status,200);
 assert.equal(replay.replayed,true);
 assert.equal(replay.automation.id,first.automation.id);
 assert.equal(replay.webhook_secret,undefined);
 assert.equal(written.length,3);
 assert.equal(lineage.length,3,'Idempotent retry never duplicates origin link');
 assert.equal((await flow.fork('source','alice',{...options,name:'Different'})).status,409);
 assert.equal((await flow.fork('source','other',options)).status,404);
 inserted=null;
 assert.equal((await flow.fork('source','alice',options)).status,409);
 sourceDeleted=true;
 const orphan=await flow.forkFamily('alice',historical.automation.id);
 assert.equal(orphan.origin.source_id,null);
 assert.equal(orphan.origin.source_available,false);
 assert.equal(orphan.origin.source_name,'Production');
 assert.equal(orphan.origin.current_source_name,null);
 assert.equal(await flow.forkFamily('alice','source'),null);
 const ui=fs.readFileSync(path.join(__dirname,'../js/flow-cloud.js'),'utf8');
 const html=fs.readFileSync(path.join(__dirname,'../flow.html'),'utf8');
 const routes=fs.readFileSync(path.join(__dirname,'../src/routes/flow.js'),'utf8');
 assert(routes.includes("router.post('/:id/forks'"));
 assert(routes.includes("router.get('/:id/forks'"));
 assert(ui.includes('async function refreshForkHistory()'));
 assert(ui.includes('await refresh(fork.automation.id,{preserveTriggerSettings:false})'));
 assert(html.includes('id="flowForkHistory"'));
 assert(ui.includes('expected_fingerprint:versions.current_fingerprint'));
 assert(ui.includes('await load(fork.automation)'));
 assert(html.includes('id="forkPublishedFlow"'));
 assert(html.includes('id="flowVersionsFork"'));
 console.log('MORE Flow fork isolation, new secrets and editor wiring passed.');
}
main().catch(err=>{console.error(err);process.exitCode=1;});
