'use strict';
/** Slack lifecycle regression using real PostgreSQL and synthetic provider replies. */
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const express=require('express');
const {once}=require('node:events');
module.exports=async function checks({db}){
 assert.equal(process.env.MORE_FLOW_TEST_ISOLATED,'1');
 const target=new URL(process.env.DATABASE_URL);
 assert.equal(target.hostname,'127.0.0.1');assert.equal(target.pathname,'/more_flow_test');
 const slack=require('../src/lib/flowSlack');
 const {decrypt}=require('../src/lib/secretBox');
 const saved=Object.fromEntries(['MORE_SLACK_CLIENT_ID','MORE_SLACK_CLIENT_SECRET','MORE_SLACK_REDIRECT_URI'].map(key=>[key,process.env[key]]));
 Object.assign(process.env,{MORE_SLACK_CLIENT_ID:'synthetic-client',MORE_SLACK_CLIENT_SECRET:'synthetic-secret',
  MORE_SLACK_REDIRECT_URI:'https://more.example.invalid/flow/slack/callback'});
 const owner='slack-lifecycle-owner';let serial=0,server;
 const nativeFetch=global.fetch;
 const tokenReply=()=>({ok:true,access_token:'xoxe.xoxb-synthetic-'+(++serial),
  refresh_token:'xoxe-synthetic-refresh-'+serial,expires_in:43200,
  scope:'chat:write,channels:read',team:{id:'TTEST123',name:'Synthetic workspace'}});
 const response=value=>new Response(JSON.stringify(value));
 const install=async()=>{
  const state=new URL(await slack.begin(owner)).searchParams.get('state');
  await slack.finish({code:'synthetic-code',state},{fetch:async()=>response(tokenReply())});
 };
 const expire=()=>db.run('UPDATE flow_slack_connections SET token_expires_at=NOW()-INTERVAL \'1 minute\' WHERE user_id=?',[owner]);
 const row=()=>db.get('SELECT * FROM flow_slack_connections WHERE user_id=?',[owner]);
 const lookup=async()=>[{address:'8.8.8.8'}];
 try{
  await db.run('INSERT INTO users(id,email) VALUES(?,?)',[owner,'slack-lifecycle@example.invalid']);
  await slack.init();await install();
  const original=await row();
  assert.notEqual(original.token_ciphertext,decrypt(original.token_ciphertext));
  assert.notEqual(original.refresh_token_ciphertext,decrypt(original.refresh_token_ciphertext));
  const metadata=await slack.status(owner);
  assert.equal(metadata.automatic_refresh,true);assert.equal(metadata.health,'healthy');
  assert.deepEqual(metadata.scopes,['chat:write','channels:read']);
  assert(!JSON.stringify(metadata).includes('xoxe-'));assert(!JSON.stringify(metadata).includes('ciphertext'));
  assert.equal((await slack.status('test-owner-b')).installed,false);

  await expire();let exchanges=0,probes=0;
  const deps={lookup,fetch:async(endpoint,options)=>{
   if(endpoint==='https://slack.com/api/oauth.v2.access'){
    exchanges++;
    assert.equal(options.body.get('grant_type'),'refresh_token');
    assert.equal(options.body.get('refresh_token'),decrypt(original.refresh_token_ciphertext));
    assert.equal(options.redirect,'error');
    return response(tokenReply());
   }
   assert.equal(endpoint,'https://slack.com/api/auth.test');probes++;
   assert.equal(options.headers.authorization,'Bearer xoxe.xoxb-synthetic-2');
   return response({ok:true,team_id:'TTEST123',user_id:'USYNTHETIC'});
  }};
  const simultaneous=await Promise.all(Array.from({length:8},()=>slack.checkAccess(owner,deps)));
  assert(simultaneous.every(result=>result.ok));assert.equal(exchanges,1);assert.equal(probes,8);
  assert.equal(decrypt((await row()).refresh_token_ciphertext),'xoxe-synthetic-refresh-2');

  // A later rotation must use the replacement refresh token, never the original.
  await expire();
  await slack.checkAccess(owner,{lookup,fetch:async(endpoint,options)=>{
   if(endpoint.endsWith('/oauth.v2.access')){
    assert.equal(options.body.get('refresh_token'),'xoxe-synthetic-refresh-2');return response(tokenReply());
   }
   return response({ok:true,team_id:'TTEST123',user_id:'USYNTHETIC'});
  }});
  assert.equal(decrypt((await row()).refresh_token_ciphertext),'xoxe-synthetic-refresh-3');

  // Transient failures retain credentials and back off across repeated calls.
  await expire();let attempts=0;
  const limited={lookup,fetch:async()=>{attempts++;return new Response(JSON.stringify({ok:false,error:'ratelimited'}),{status:429,headers:{'retry-after':'120'}});}};
  const retained=(await row()).refresh_token_ciphertext;
  assert.equal((await slack.checkAccess(owner,limited)).ok,false);
  assert.equal((await slack.status(owner)).health,'degraded');
  assert.equal((await slack.status(owner)).reconnect_required,false);
  await slack.checkAccess(owner,limited);assert.equal(attempts,1);
  assert.equal((await row()).refresh_token_ciphertext,retained);

  // Revoked refresh credentials become a durable reconnect requirement, and
  // subsequent reads or actions do not repeatedly contact the provider.
  await db.run('UPDATE flow_slack_connections SET next_refresh_attempt_at=NULL WHERE user_id=?',[owner]);
  let rejected=0;
  const revoked={lookup,fetch:async()=>{rejected++;return response({ok:false,error:'invalid_refresh_token',detail:'PRIVATE_PROVIDER_DETAIL'});}};
  assert.equal((await slack.checkAccess(owner,revoked)).status,'unauthorized');
  await slack.checkAccess(owner,revoked);assert.equal(rejected,1);
  assert.equal((await slack.status(owner)).reconnect_required,true);
  assert.equal((await slack.status(owner)).connected,false);
  assert(!JSON.stringify(await slack.status(owner)).includes('PRIVATE_PROVIDER_DETAIL'));

  await install();assert.equal((await slack.status(owner)).reconnect_required,false);
  // A stale provider failure must not overwrite a newly authorized connection.
  let release,started;
  const waiting=new Promise(resolve=>{started=resolve;});
  const late=slack.checkAccess(owner,{lookup,fetch:async()=>{
   started();await new Promise(resolve=>{release=resolve;});return response({ok:false,error:'token_revoked'});
  }});
  await waiting;await install();release();await late;
  assert.equal((await slack.status(owner)).health,'healthy');
  assert.equal((await slack.status(owner)).connected,true);

  // A delayed successful probe must not clear a revocation observed meanwhile.
  const successWaiting=new Promise(resolve=>{started=resolve;});
  const lateSuccess=slack.checkAccess(owner,{lookup,fetch:async()=>{
   started();await new Promise(resolve=>{release=resolve;});return response({ok:true,team_id:'TTEST123',user_id:'USYNTHETIC'});
  }});
  await successWaiting;
  await slack.checkAccess(owner,{lookup,fetch:async()=>response({ok:false,error:'token_revoked'})});
  release();await lateSuccess;
  assert.equal((await slack.status(owner)).reconnect_required,true);
  await install();

  // A malformed rotation response never replaces the stored refresh token.
  await expire();const beforeMalformed=(await row()).refresh_token_ciphertext;
  await slack.checkAccess(owner,{lookup,fetch:async()=>response({ok:true,access_token:'xoxb-incomplete',scope:'chat:write'})});
  assert.equal((await row()).refresh_token_ciphertext,beforeMalformed);
  assert.equal((await slack.status(owner)).health,'degraded');
  await install();
  await expire();await db.run('UPDATE flow_slack_connections SET refresh_token_ciphertext=NULL WHERE user_id=?',[owner]);
  assert.equal((await slack.checkAccess(owner,{fetch:()=>{throw Error('No provider call expected');}})).status,'unauthorized');
  assert.equal((await slack.status(owner)).reconnect_required,true);
  await install();
  await assert.rejects(()=>slack.sendMessage(owner,{config:{channel:'C12345678',message:'Hello'}},{},x=>x,{
   fetch:async()=>response({ok:false,error:'token_expired'})
  }),/temporarily unavailable/);
  assert.equal((await slack.status(owner)).reconnect_required,false);
  await install();

  // Failed message attempts are never replayed as part of connection recovery.
  let messages=0;
  await assert.rejects(()=>slack.sendMessage(owner,{config:{channel:'C12345678',message:'Hello'}},{},x=>x,{
   fetch:async()=>{messages++;return response({ok:false,error:'token_revoked'});}
  }),/Reconnect Slack/);
  assert.equal(messages,1);assert.equal((await slack.status(owner)).reconnect_required,true);
  await install();

  // Verify the actual HTTP OAuth boundary, including browser binding, denial,
  // successful callback and state replay against real state receipts.
  const jwt=require('../src/lib/jwt');const signed=jwt.sign(owner);
  await db.run('INSERT INTO sessions(id,user_id,jwt_jti,expires_at) VALUES(?,?,?,?)',
   [crypto.randomUUID(),owner,signed.jti,signed.expiresAt]);
  const app=express();app.use(require('cookie-parser')());app.use('/flow/slack',require('../src/routes/flowSlack'));
  server=app.listen(0,'127.0.0.1');await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port;
  const authorize=async()=>{
   const result=await nativeFetch(base+'/flow/slack/authorize',{method:'POST',headers:{authorization:'Bearer '+signed.token}});
   assert.equal(result.status,200);assert.equal(result.headers.get('cache-control'),'no-store');
   const cookie=result.headers.get('set-cookie');assert.match(cookie,/HttpOnly/);assert.match(cookie,/Secure/);assert.match(cookie,/SameSite=Lax/);
   return {cookie:cookie.split(';')[0],state:new URL((await result.json()).url).searchParams.get('state')};
  };
  const denied=await authorize();
  let callback=await nativeFetch(base+'/flow/slack/callback?state='+denied.state+'&error=access_denied',{redirect:'manual'});
  assert.equal(callback.headers.get('location'),'/flow.html?slack=failed');
  callback=await nativeFetch(base+'/flow/slack/callback?state='+denied.state+'&error=access_denied',{
   redirect:'manual',headers:{cookie:denied.cookie}});
  assert.equal(callback.headers.get('location'),'/flow.html?slack=denied');
  await assert.rejects(()=>slack.finish({code:'replay',state:denied.state}),/expired or already used/);
  const allowed=await authorize();let callbackExchanges=0;
  global.fetch=async(endpoint,options)=>{
   assert.equal(endpoint,'https://slack.com/api/oauth.v2.access');callbackExchanges++;return response(tokenReply());
  };
  callback=await nativeFetch(base+'/flow/slack/callback?state='+allowed.state+'&code=synthetic-code',{
   redirect:'manual',headers:{cookie:allowed.cookie}});
  assert.equal(callback.headers.get('location'),'/flow.html?slack=connected');assert.equal(callbackExchanges,1);
  assert.match(callback.headers.get('set-cookie'),/Expires=Thu, 01 Jan 1970/);
  await assert.rejects(()=>slack.finish({code:'replay',state:allowed.state}),/expired or already used/);
  assert.equal(callbackExchanges,1);
  await slack.disconnect(owner);assert.equal((await slack.status(owner)).installed,false);
  console.log('Real PostgreSQL Slack: rotation serialization, replacement tokens, backoff, revocation, stale responses, privacy and browser-bound OAuth passed');
 }finally{
  global.fetch=nativeFetch;
  if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
  for(const [key,value] of Object.entries(saved)){if(value===undefined)delete process.env[key];else process.env[key]=value;}
 }
};
