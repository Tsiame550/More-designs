'use strict';
/** Account-level cloud-run usage: isolated no-DB regression. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Module=require('node:module');
const queries=[];
let owner=true;
const db={
 async exec(sql){queries.push({kind:'schema',sql});},
 async get(sql,params){
  queries.push({sql,params});
  if(sql.includes('SELECT id FROM users'))return owner?{id:params[0]}:null;
  if(sql.includes('SELECT admitted FROM flow_usage_monthly'))
   return {admitted:5};
  throw Error('Unexpected usage get query');
 },
 async all(sql,params){
  queries.push({sql,params});
  if(sql.includes('GROUP BY e.automation_id'))
   return [{automation_id:'flow-a',name:'Example workflow',count:3},
    {automation_id:'deleted-flow',name:null,count:1}];
  if(sql.includes('GROUP BY source'))
   return [{source:'manual',count:3},{source:'webhook',count:1},{source:'retry',count:1}];
  if(sql.includes('GROUP BY event_day'))
   return [{day:'2026-11-11',count:5}];
  throw Error('Unexpected usage all query');
 }
};
class AdmissionError extends Error{
 constructor(msg,status=429){super(msg);this.status=status;this.retryAfter=60;}
}
const original=Module._load;
Module._load=function(request,parent,isMain){
 if((parent?.filename||'').replaceAll('\\','/').endsWith('/src/lib/flowUsage.js')){
  if(request==='./db')return db;
  if(request==='./flowAdmission')return {AdmissionError};
 }
 return original.call(this,request,parent,isMain);
};
let usage;
try{usage=require('../src/lib/flowUsage');}
finally{Module._load=original;}
async function main(){
 const prior=process.env.MORE_FLOW_MONTHLY_RUN_LIMIT;
 try{
  delete process.env.MORE_FLOW_MONTHLY_RUN_LIMIT;
  assert.equal(usage.configuredLimit(),null);
  assert.equal(usage.configuredLimit('3'),3);
  for(const value of ['0','-1','abc','1.5','10000001','Infinity'])
   assert.throws(()=>usage.configuredLimit(value));
  const now=new Date('2026-11-11T07:01:00.000Z');
  assert.equal(usage.monthOf(now),'2026-11');
  assert.equal(usage.monthArg('',now),'2026-11');
  assert.equal(usage.monthArg('2025-12',now),'2025-12');
  for(const raw of ['2025-11','2026-12','2026-1','2026-13','1','invalid'])
   assert.throws(()=>usage.monthArg(raw,now),error=>error.status===400);
  await usage.init();
  const migration=queries.find(q=>q.kind==='schema').sql;
  assert.match(migration,/PRIMARY KEY\(user_id,month\)/);
  assert.match(migration,/job_id TEXT PRIMARY KEY/);
  assert.match(migration,/event_day DATE NOT NULL/);
  // A fake transaction publishes changes only when the complete operation
  // commits. Usage quota failures must not increment the ledger.
  const events=new Map();
  const monthly=new Map();
  async function transaction(fn){
   const newEvents=new Map(events),newMonthly=new Map(monthly);
   const tx={async get(sql,params){
    queries.push({sql,params});
    if(sql.includes('INSERT INTO flow_usage_events')){
     const [id,userId,flowId,month,day,source]=params;
     if(newEvents.has(id))return null;
     newEvents.set(id,{id,userId,flowId,month,day,source});
     return {job_id:id};
    }
    if(sql.includes('INSERT INTO flow_usage_monthly')){
     const [userId,month,limit]=params,key=userId+':'+month;
     const current=newMonthly.get(key)||0;
     if(limit!==null&&current>=limit)return null;
     newMonthly.set(key,current+1);
     return {admitted:current+1};
    }
    throw Error('Unexpected transactional usage SQL');
   }};
   const result=await fn(tx);
   events.clear();for(const [id,item] of newEvents)events.set(id,item);
   monthly.clear();for(const [key,num] of newMonthly)monthly.set(key,num);
   return result;
  }
  process.env.MORE_FLOW_MONTHLY_RUN_LIMIT='2';
  const metadata=id=>({jobId:id,userId:'owner-a',automationId:'flow-a',
   source:'manual',now});
  const one=await transaction(tx=>usage.record(tx,metadata('job-1')));
  assert.equal(one.admitted,1);
  const same=await transaction(tx=>usage.record(tx,metadata('job-1')));
  assert.equal(same.counted,false,'Duplicate job id must not consume another unit');
  const two=await transaction(tx=>usage.record(tx,{...metadata('job-2'),source:'retry'}));
  assert.equal(two.admitted,2);
  await assert.rejects(()=>transaction(tx=>usage.record(tx,metadata('job-3'))),
   error=>error instanceof AdmissionError&&error.status===429&&error.retryAfter>=60);
  assert.equal(events.size,2,'Rejected quota transaction must roll back its event');
  assert.equal(monthly.get('owner-a:2026-11'),2);
  const other=await transaction(tx=>usage.record(tx,{...metadata('job-b'),userId:'owner-b'}));
  assert.equal(other.admitted,1,'A different account has its own quota');
  const nextMonth=await transaction(tx=>usage.record(tx,{
   ...metadata('job-new-month'),now:new Date('2026-12-01T00:01:00.000Z')}));
  assert.equal(nextMonth.admitted,1,'The counter resets at UTC month boundary');
  assert.equal(events.get('job-new-month').day,'2026-12-01');
  delete process.env.MORE_FLOW_MONTHLY_RUN_LIMIT;
  const report=await usage.summary('owner-a','2026-11',now);
  assert.equal(report.total,5);
  assert.equal(report.monthly_limit,null);
  assert.equal(report.measure,'cloud_runs_queued');
  assert.equal(report.sources.length,3);
  assert.equal(report.daily[0].day,'2026-11-11');
  assert.equal(report.workflows[0].count,3);
  assert.equal(report.workflows[1].deleted,true);
  assert.equal(report.workflows[1].name,'Deleted workflow');
  assert.equal(report.other_workflow_runs,1);
  const workflowQuery=queries.find(q=>q.sql.includes('GROUP BY e.automation_id'));
  assert.deepEqual(workflowQuery.params,['owner-a','2026-11']);
  assert.match(workflowQuery.sql,/a.user_id=e.user_id/);
  assert.match(workflowQuery.sql,/LIMIT 50/);
  process.env.MORE_FLOW_MONTHLY_RUN_LIMIT='8';
  const limited=await usage.summary('owner-a','2026-11',now);
  assert.equal(limited.remaining,3);
  assert.equal(limited.quota_enforced,true);
  const historical=await usage.summary('owner-a','2025-12',now);
  assert.equal(historical.monthly_limit,null,'Historical allowance not guessed');
  owner=false;
  const unavailable=await usage.summary('owner-b','2026-11',now);
  assert.equal(unavailable,null);
  owner=true;
  assert(queries.every(q=>!/(?:\bpayload\b|\bresult\b|\berror\b|\btoken\b)/i.test(q.sql)));
  const metering=fs.readFileSync(path.join(__dirname,'../src/lib/flowAutomations.js'),'utf8');
  assert.match(metering,/await usage\.record\(tx,\{jobId:id/);
  assert.match(metering,/tx\?'schedule':extra\.retryOf\?'retry':'manual'/);
  assert.match(metering,/insertJob\(connection,row,payload,'webhook'\)/);
  assert.match(metering,/SAVEPOINT flow_schedule_admission/);
  assert.match(metering,/ROLLBACK TO SAVEPOINT flow_schedule_admission/);
  const routes=fs.readFileSync(path.join(__dirname,'../src/routes/flow.js'),'utf8');
  const ui=fs.readFileSync(path.join(__dirname,'../js/flow-cloud.js'),'utf8');
  const html=fs.readFileSync(path.join(__dirname,'../flow.html'),'utf8');
  assert.match(routes,/router\.get\('\/usage'/);
  assert.match(routes,/flowUsage\.summary\(req\.user\.id,req\.query\.month\)/);
  assert.match(html,/id="flowUsageDialog"/);
  assert.match(html,/id="openFlowUsage"/);
  assert.match(ui,/async function refreshUsage\(\)/);
  assert.match(ui,/\/flow\/usage\?month=/);
  console.log('MORE Flow account usage metering, rollover, quota and privacy checks passed.');
 }finally{
  if(prior===undefined)delete process.env.MORE_FLOW_MONTHLY_RUN_LIMIT;
  else process.env.MORE_FLOW_MONTHLY_RUN_LIMIT=prior;
 }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
