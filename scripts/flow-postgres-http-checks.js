'use strict';
/** Real Flow router and JWT/session checks on loopback, using only the disposable test database. */
const assert=require('node:assert/strict');
const express=require('express');
const crypto=require('node:crypto');
const {once}=require('node:events');
module.exports=async function checks({db,flow,jobs,cappedId}){
 assert.equal(process.env.MORE_FLOW_TEST_ISOLATED,'1');
 const target=new URL(process.env.DATABASE_URL);
 assert.equal(target.hostname,'127.0.0.1');assert.equal(target.pathname,'/more_flow_test');
 const credentials=require('../src/lib/flowApiCredentials');
 const jwt=require('../src/lib/jwt');
 await credentials.init();
 const slack=require('../src/lib/flowSlack');await slack.init();
 const sessions={};
 for(const owner of ['test-owner-a','test-owner-b']){
  const signed=jwt.sign(owner);sessions[owner]=signed;
  await db.run('INSERT INTO sessions(id,user_id,jwt_jti,expires_at) VALUES(?,?,?,?)',
   [crypto.randomUUID(),owner,signed.jti,signed.expiresAt]);
 }
 const app=express();app.use(require('cookie-parser')());app.use(express.json({limit:'10mb'}));app.use('/flow/slack',require('../src/routes/flowSlack'));app.use('/flow',require('../src/routes/flow'));
 const server=app.listen(0,'127.0.0.1');await once(server,'listening');
 const base='http://127.0.0.1:'+server.address().port;
 async function request(path,{owner='test-owner-a',method='GET',body,headers={}}={}){
  const response=await fetch(base+path,{method,headers:{'Content-Type':'application/json',
   ...(owner?{Authorization:'Bearer '+sessions[owner].token}:{}),...headers},
   ...(body===undefined?{}:{body:JSON.stringify(body)})});
  const data=await response.json();return {status:response.status,data,headers:response.headers};
 }
 try{
  assert.equal((await request('/flow',{owner:null})).status,401);
  assert.equal((await request('/flow/components',{owner:null})).status,401);
  const component={version:1,nodes:[{id:'message',type:'log',config:{message:'Safe'}}],
   edges:[],entry:'message',exit:'message'};
  const library=require('../src/lib/flowComponentLibrary');
  // Populate only this disposable account, then race for its final slot
  // through independent HTTP requests and PostgreSQL pool connections.
  for(let i=0;i<99;i++)await library.create('test-owner-a',{name:'Fixture '+i,component});
  const saves=await Promise.all(Array.from({length:6},(_,i)=>request('/flow/components',{
   method:'POST',body:{name:'Concurrent '+i,component}
  })));
  assert.equal(saves.filter(result=>result.status===201).length,1);
  assert.equal(saves.filter(result=>result.status===400&&/limit reached/.test(result.data.error)).length,5);
  assert.equal((await db.get('SELECT COUNT(*)::int AS total FROM flow_components WHERE user_id=?',['test-owner-a'])).total,100);
  assert.equal((await request('/flow/components')).data.components.length,100);
  assert.equal((await request('/flow/components',{owner:'test-owner-b'})).data.components.length,0);
  const otherComponent=await request('/flow/components',{owner:'test-owner-b',method:'POST',body:{name:'Other owner',component}});
  assert.equal(otherComponent.status,201);
  const componentId=saves.find(result=>result.status===201).data.component.id;
  assert.equal((await request('/flow/components/'+componentId,{owner:'test-owner-b'})).status,404);
  assert.equal((await request('/flow',{headers:{Authorization:'Bearer invalid-test-token'}})).status,401);
  assert.equal((await request('/flow/slack/connection/check',{owner:null,method:'POST'})).status,401);
  await db.run('INSERT INTO flow_slack_connections(user_id,team_id,team_name,token_ciphertext) VALUES(?,?,?,?)',
    ['test-owner-a','TEST_TEAM','Synthetic workspace',require('../src/lib/secretBox').encrypt('xoxb-synthetic-not-used')]);
  assert.equal((await request('/flow/slack/channels',{owner:null,method:'POST'})).status,401);
  const otherChannels=await request('/flow/slack/channels',{owner:'test-owner-b',method:'POST'});assert.equal(otherChannels.status,200);assert.deepEqual(otherChannels.data.items,[]);
  const slackOther=await request('/flow/slack/connection/check',{owner:'test-owner-b',method:'POST'});
  assert.equal(slackOther.status,200);assert.equal(slackOther.data.status,'not_connected');
  const slackOwn=await request('/flow/slack/connection');
  assert.equal(slackOwn.data.connected,true);assert(!JSON.stringify(slackOwn.data).includes('token_ciphertext'));assert(!JSON.stringify(slackOwn.data).includes('xoxb-synthetic-not-used'));
  const definition={nodes:[{id:'t',type:'trigger',config:{}}],edges:[]};
  const created=await request('/flow',{method:'POST',body:{name:'HTTP webhook',definition,trigger_kind:'webhook'}});
  assert.equal(created.status,201);
  const id=created.data.automation.id,secret=created.data.webhook_secret;
  assert.equal(typeof secret,'string');
  const hook='/flow/hooks/'+id+'/'+secret;
  assert.equal((await request(hook,{owner:null,method:'POST',body:{}})).status,404,'Paused webhooks must reject deliveries');
  assert.equal((await request('/flow/'+id+'/enabled',{method:'PATCH',body:{enabled:true}})).status,200);
  assert.equal((await request('/flow/hooks/'+id+'/'+'0'.repeat(64),{owner:null,method:'POST',body:{}})).status,404);
  assert.equal((await request(hook,{owner:null,method:'POST',body:[]})).status,400);
  assert.equal((await request(hook,{owner:null,method:'POST',body:{},headers:{'Idempotency-Key':'invalid key'}})).status,400);
  const accepted=await Promise.all(Array.from({length:10},()=>request(hook,{owner:null,method:'POST',body:{private:'PRIVATE_HTTP_INPUT'},headers:{'Idempotency-Key':'http-event'}})));
  assert(accepted.every(result=>result.status===202));
  assert.equal(new Set(accepted.map(result=>result.data.job_id)).size,1);
  assert.equal(accepted.filter(result=>!result.data.duplicate).length,1);
  const jobId=accepted[0].data.job_id;
  await db.run("UPDATE jobs SET status='running',attempts=1 WHERE id=?",[jobId]);
  await jobs.complete(jobId,{status:'success',events:[]});
  const redelivered=await request(hook,{owner:null,method:'POST',body:{},headers:{'Idempotency-Key':'http-event'}});
  assert.equal(redelivered.status,202);assert.equal(redelivered.data.job_id,jobId);assert.equal(redelivered.data.duplicate,true);
  const listing=await request('/flow');
  assert(listing.data.automations.some(item=>item.id===id));
  assert(!JSON.stringify(listing.data).includes(secret));
  const otherListing=await request('/flow',{owner:'test-owner-b'});
  assert(!otherListing.data.automations.some(item=>item.id===id));
  const history=await request('/flow/'+id+'/runs');
  assert.equal(history.status,200);assert(history.data.runs.some(item=>item.id===jobId));
  assert(!JSON.stringify(history.data).includes('PRIVATE_HTTP_INPUT'));
  for(const [path,method,body] of [
   ['/flow/'+id+'/runs','GET'],['/flow/'+id+'/run','POST',{}],
   ['/flow/'+id,'PUT',{name:'Foreign edit',definition}],['/flow/'+id+'/enabled','PATCH',{enabled:false}],
   ['/flow/'+id+'/runs/'+jobId+'/retry','POST',{}]
  ])assert.equal((await request(path,{owner:'test-owner-b',method,body})).status,404);
  const capped=await request('/flow/'+cappedId+'/run',{method:'POST',body:{}});
  assert.equal(capped.status,429);assert(Number(capped.headers.get('retry-after'))>0);
  const connection=await request('/flow/credentials',{method:'POST',body:{name:'Synthetic connection',hostname:'example.invalid',token:'SYNTHETIC_API_TOKEN'}});
  assert.equal(connection.status,201);
  const credentialId=connection.data.credential.id;
  const stored=await db.get('SELECT token_ciphertext FROM flow_api_credentials WHERE id=?',[credentialId]);
  assert(!stored.token_ciphertext.includes('SYNTHETIC_API_TOKEN'));
  assert.equal((await request('/flow/credentials/'+credentialId+'/check',{owner:'test-owner-b',method:'POST'})).status,404);
  const unsupported=await request('/flow/credentials/'+credentialId+'/check',{method:'POST'});
  assert.equal(unsupported.status,200);assert.equal(unsupported.data.status,'unsupported');
  assert.equal((await request('/flow/credentials/'+credentialId+'/destination-check',{owner:'test-owner-b',method:'POST',body:{type:'notion_page',parent_page_id:'12345678-1234-1234-1234-123456789012'}})).status,404);
  const wrongDestination=await request('/flow/credentials/'+credentialId+'/destination-check',{method:'POST',body:{type:'notion_page',parent_page_id:'invalid'}});
  assert.equal(wrongDestination.status,200);assert.equal(wrongDestination.data.status,'invalid_config');
  assert.equal((await request('/flow/credentials/'+credentialId+'/destinations',{owner:'test-owner-b',method:'POST',body:{kind:'notion_page'}})).status,404);
  const unavailableList=await request('/flow/credentials/'+credentialId+'/destinations',{method:'POST',body:{kind:'notion_page'}});
  assert.equal(unavailableList.status,200);assert.equal(unavailableList.data.supported,false);
  const ownCredentials=await request('/flow/credentials');
  assert(ownCredentials.data.credentials.some(item=>item.id===credentialId));
  assert(!JSON.stringify(ownCredentials.data).includes('token_ciphertext'));
  assert(!JSON.stringify(ownCredentials.data).includes('SYNTHETIC_API_TOKEN'));
  assert(!(await request('/flow/credentials',{owner:'test-owner-b'})).data.credentials.some(item=>item.id===credentialId));
  assert.equal((await request('/flow/credentials/'+credentialId,{owner:'test-owner-b',method:'DELETE'})).status,404);
  assert.equal((await request('/flow/credentials/'+credentialId,{method:'DELETE'})).status,200);
  await require('./flow-postgres-worker-checks')({db,request});
  await require('./flow-postgres-crash-checks')({db,request});
  await db.run('DELETE FROM sessions WHERE jwt_jti=?',[sessions['test-owner-b'].jti]);
  assert.equal((await request('/flow',{owner:'test-owner-b'})).status,401,'Revoked sessions must be rejected');
  await db.run('UPDATE sessions SET expires_at=? WHERE jwt_jti=?',['2000-01-01 00:00:00',sessions['test-owner-a'].jti]);
  assert.equal((await request('/flow')).status,401,'Expired database sessions must be rejected');
  await db.run('UPDATE sessions SET expires_at=? WHERE jwt_jti=?',[sessions['test-owner-a'].expiresAt,sessions['test-owner-a'].jti]);
  await db.run('UPDATE users SET suspended=1 WHERE id=?',['test-owner-a']);
  assert.equal((await request('/flow')).status,401,'Suspended accounts must be rejected');
  console.log('Real PostgreSQL HTTP: JWT sessions, webhook delivery/redelivery, paused/invalid requests, history privacy, owner isolation, credential metadata and queue responses passed');
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
};
