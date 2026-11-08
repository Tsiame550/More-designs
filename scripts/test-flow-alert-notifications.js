'use strict';

/**
 * Durable Flow notification checks without SMTP or a live database.
 * Validates the lock, unique-incident logic and opt-in behavior.
 */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Module=require('node:module');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');

const incidents=[];
const stored=new Map();
let optedIn=false, activeCodes=['worker_offline'];
const queries=[];
const db={
  async exec(sql){queries.push(sql);},
  async transaction(fn){return fn(db);},
  async get(sql,args=[]){
    queries.push(sql);
    if(sql.includes('SELECT id FROM flow_automations'))return {id:args[0]};
    if(sql.includes('SELECT email_enabled FROM flow_alert_preferences'))return {email_enabled:optedIn};
    if(sql.includes('INSERT INTO flow_alert_history')){
      const [id,automationId,userId,code,severity,title,detail,emailStatus]=args;
      if(incidents.some(x=>x.code===code&&x.active))return null;
      incidents.push({id,code,active:true,email_status:emailStatus,title,detail});
      return {id};
    }
    if(sql.includes('UPDATE flow_alert_history SET email_status=\'sending\''))return null;
    return null;
  },
  async all(sql){
    queries.push(sql);
    if(sql.includes('FROM flow_alert_history')&&sql.includes('active=TRUE'))
      return incidents.filter(x=>x.active).map(x=>({code:x.code}));
    if(sql.includes('SELECT id,code,severity,title,detail,active'))
      return incidents;
    if(sql.includes('SELECT id,user_id FROM flow_automations'))
      return [{id:'automation',user_id:'owner'}];
    return [];
  },
  async run(sql,args=[]){
    queries.push(sql);
    if(sql.includes('SET active=FALSE')){
      for(const x of incidents.filter(x=>x.code===args[1]))x.active=false;
    }
    if(sql.includes('INSERT INTO flow_alert_preferences'))optedIn=args[2];
    if(sql.includes("email_status='disabled'"))
      for(const x of incidents)if(x.email_status==='pending')x.email_status='disabled';
  }
};
let counter=0;
const detector={alerts:async()=>({
  alerts:activeCodes.map(code=>({code,severity:'warning',title:code,detail:'Inspect MORE Flow'}))
})};
const mailer={sendFlowAlertEmail:async()=>{throw Error('mail should not be called')}};
const original=Module._load;
Module._load=function(request,parent,isMain){
  if((parent?.filename||'').replaceAll('\\','/').endsWith('/src/lib/flowAlertNotifications.js')){
    if(request==='./db')return db;
    if(request==='./flowAlerts')return detector;
    if(request==='./mailer')return mailer;
    if(request==='uuid')return {v4:()=>String(++counter)};
  }
  return original.call(this,request,parent,isMain);
};
let notification;
try{notification=require('../src/lib/flowAlertNotifications');}
finally{Module._load=original;}

(async()=>{
  await notification.init();
  assert.ok(queries.join('\n').includes('idx_flow_one_active_alert'));
  const automation={id:'automation',user_id:'owner'};
  await notification.reconcile(automation);
  await notification.reconcile(automation);
  assert.equal(incidents.length,1,'Ongoing alerts must not create duplicate history');
  assert.equal(incidents[0].email_status,'disabled','Email disabled by default');
  activeCodes=[];
  await notification.reconcile(automation);
  assert.equal(incidents[0].active,false,'Resolved incidents are retained in history');
  activeCodes=['worker_offline'];
  await notification.reconcile(automation);
  assert.equal(incidents.length,2,'New incident after recovery must be recorded');

  const originalSmtp=process.env.SMTP_HOST;
  delete process.env.SMTP_HOST;
  try {
    await assert.rejects(notification.setPreferences('owner','automation',true),/SMTP configuration/);
    assert.equal((await notification.preferences('owner','automation')).email_enabled,false);
    assert.equal(await notification.sendPending(),0);
  }finally{
    if(originalSmtp===undefined)delete process.env.SMTP_HOST;
    else process.env.SMTP_HOST=originalSmtp;
  }
  const history=await notification.history('owner','automation');
  assert.equal(history.events.length,2);
  const api=read('src/routes/flow.js'),server=read('server.js'),ui=read('js/flow-cloud.js'),page=read('flow.html');
  assert.match(api,/\/:id\/alert-history/);
  assert.match(api,/\/:id\/alert-preferences/);
  assert.match(server,/flowAlertNotifications\.checkAndDeliver/);
  assert.match(ui,/operationsEmailEnabled/);
  assert.match(page,/id="operationsAlertHistory"/);
  console.log('MORE Flow durable notification tests passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
