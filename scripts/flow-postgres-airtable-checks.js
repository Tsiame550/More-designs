'use strict';
/** Real PostgreSQL and actual OAuth/API routes; every provider response is synthetic. */
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const express=require('express');
const {once}=require('node:events');
module.exports=async function checks({db}){
 assert.equal(process.env.MORE_FLOW_TEST_ISOLATED,'1');
 const target=new URL(process.env.DATABASE_URL);assert.equal(target.hostname,'127.0.0.1');assert.equal(target.pathname,'/more_flow_test');
 const oauth=require('../src/lib/flowAirtableOAuth');
 const credentials=require('../src/lib/flowApiCredentials');
 const {decrypt}=require('../src/lib/secretBox');
 const configKeys=['MORE_AIRTABLE_CLIENT_ID','MORE_AIRTABLE_CLIENT_SECRET','MORE_AIRTABLE_REDIRECT_URI','MORE_FLOW_HTTP_ALLOWED_HOSTS'];
 const saved=Object.fromEntries(configKeys.map(key=>[key,process.env[key]]));
 Object.assign(process.env,{MORE_AIRTABLE_CLIENT_ID:'synthetic-airtable-client',MORE_AIRTABLE_CLIENT_SECRET:'synthetic-airtable-secret',
  MORE_AIRTABLE_REDIRECT_URI:'https://more.example.invalid/flow/airtable/callback',MORE_FLOW_HTTP_ALLOWED_HOSTS:'api.airtable.com,example.invalid'});
 const owner='airtable-oauth-owner',other='airtable-oauth-other';
 const nativeFetch=global.fetch;let serial=0,server;
 const reply=value=>new Response(JSON.stringify(value));
 const nextTokens=()=>({access_token:'opaque-airtable-access-'+(++serial),refresh_token:'opaque-airtable-refresh-'+serial,
  token_type:'Bearer ',scope:'data.records:write schema.bases:read',expires_in:3600,refresh_expires_in:5184000});
 const row=id=>db.get('SELECT * FROM flow_api_credentials WHERE user_id=? AND id=?',[owner,id]);
 const expire=id=>db.run("UPDATE flow_api_credentials SET token_expires_at=NOW()-INTERVAL '1 minute',next_refresh_attempt_at=NULL WHERE id=?",[id]);
 const install=async(id)=>{
  const state=new URL(await oauth.begin(owner,id?{credential_id:id}:{name:'OAuth intake'})).searchParams.get('state');
  return oauth.finish({code:'synthetic-code',state},{fetch:async()=>reply(nextTokens())});
 };
 const lookup=async()=>[{address:'8.8.8.8'}];
 try{
  await credentials.init();await oauth.init();
  for(const id of [owner,other])await db.run('INSERT INTO users(id,email) VALUES(?,?)',[id,id+'@example.invalid']);
  let {id}=await install();
  const original=await row(id);
  assert.equal(original.auth_kind,'airtable_oauth');
  assert.notEqual(original.token_ciphertext,decrypt(original.token_ciphertext));
  assert.notEqual(original.refresh_token_ciphertext,decrypt(original.refresh_token_ciphertext));
  let metadata=(await credentials.list(owner)).find(item=>item.id===id);
  assert.equal(metadata.provider,'airtable');assert.equal(metadata.auth_type,'oauth');assert.equal(metadata.health,'healthy');
  assert(!JSON.stringify(metadata).includes('opaque-airtable'));assert(!JSON.stringify(metadata).includes('ciphertext'));
  assert.deepEqual(await credentials.list(other),[]);
  await assert.rejects(()=>credentials.bearerHeader(other,id,'api.airtable.com'),/not found/);
  await assert.rejects(()=>credentials.bearerHeader(owner,id,'example.invalid'),/does not match/);
  await assert.rejects(()=>oauth.begin(other,{credential_id:id}),/not found/);
  const pat=await credentials.create(owner,{name:'Existing PAT',hostname:'api.airtable.com',token:'synthetic-existing-pat'});
  assert.equal(await credentials.bearerHeader(owner,pat.id,'api.airtable.com'),'Bearer synthetic-existing-pat');

  // Independent pool connections contend for one refresh, and all see the new access token.
  await expire(id);let exchanges=0;
  const refresh={fetch:async(endpoint,options)=>{
   exchanges++;assert.equal(endpoint,'https://airtable.com/oauth2/v1/token');
   assert.equal(options.body.get('grant_type'),'refresh_token');
   assert.equal(options.body.get('refresh_token'),decrypt(original.refresh_token_ciphertext));
   assert.equal(options.headers.authorization,'Basic '+Buffer.from('synthetic-airtable-client:synthetic-airtable-secret').toString('base64url'));
   return reply(nextTokens());
  }};
  const access=await Promise.all(Array.from({length:8},()=>credentials.bearerHeader(owner,id,'api.airtable.com',refresh)));
  assert.equal(exchanges,1);assert.equal(new Set(access).size,1);
  assert.equal(access[0],'Bearer opaque-airtable-access-'+serial);
  const replacement=decrypt((await row(id)).refresh_token_ciphertext);
  await expire(id);
  await credentials.bearerHeader(owner,id,'api.airtable.com',{fetch:async(_endpoint,options)=>{
   assert.equal(options.body.get('refresh_token'),replacement);return reply(nextTokens());
  }});

  // Reconnection preserves IDs, including a consent flow spanning a token refresh.
  const pendingState=new URL(await oauth.begin(owner,{credential_id:id})).searchParams.get('state');
  await expire(id);await credentials.bearerHeader(owner,id,'api.airtable.com',{fetch:async()=>reply(nextTokens())});
  assert.equal((await oauth.finish({code:'reconnect-after-rotation',state:pendingState},{fetch:async()=>reply(nextTokens())})).id,id);
  const first=new URL(await oauth.begin(owner,{credential_id:id})).searchParams.get('state');
  const second=new URL(await oauth.begin(owner,{credential_id:id})).searchParams.get('state');
  await oauth.finish({code:'first',state:first},{fetch:async()=>reply(nextTokens())});
  const committed=(await row(id)).token_ciphertext;
  let staleExchanges=0;
  await assert.rejects(()=>oauth.finish({code:'older-racing-consent',state:second},{fetch:async()=>{staleExchanges++;return reply(nextTokens());}}),/changed or was removed/);
  assert.equal(staleExchanges,0);
  assert.equal((await row(id)).token_ciphertext,committed);
  const racingStates=await Promise.all(Array.from({length:4},async()=>new URL(await oauth.begin(owner,{credential_id:id})).searchParams.get('state')));
  let racingExchanges=0;
  const racing=await Promise.allSettled(racingStates.map(state=>oauth.finish({code:'racing-consent',state},{fetch:async()=>{racingExchanges++;return reply(nextTokens());}})));
  assert.equal(racing.filter(result=>result.status==='fulfilled').length,1);
  assert.equal(racing.filter(result=>result.status==='rejected'&&result.reason.status===409).length,3);
  assert.equal(racingExchanges,1);

  // Unknown outcomes/conflicts and rate limits never spin or discard credentials.
  for(const status of [409,429,503]){
   await install(id);await expire(id);let attempts=0;
   const stored=(await row(id)).refresh_token_ciphertext;
   const failing={fetch:async()=>{attempts++;return new Response(status===409?JSON.stringify({error:'invalid_grant'}):'PRIVATE_PROVIDER_DETAIL',{
    status,headers:{'retry-after':'120'}});}};
   await assert.rejects(()=>credentials.bearerHeader(owner,id,'api.airtable.com',failing),/temporarily unavailable/);
   await assert.rejects(()=>credentials.bearerHeader(owner,id,'api.airtable.com',failing),/temporarily unavailable/);
   assert.equal(attempts,1);assert.equal((await row(id)).refresh_token_ciphertext,stored);
   assert.equal((await row(id)).connection_health,'degraded');
  }
  await install(id);await expire(id);
  await assert.rejects(()=>credentials.bearerHeader(owner,id,'api.airtable.com',{
   fetch:async()=>new Response(JSON.stringify({error:'invalid_client'}),{status:401})
  }),/temporarily unavailable/);
  assert.equal((await row(id)).health_error_code,'configuration_error');
  await install(id);await expire(id);let invalidGrants=0;
  const revoked={fetch:async()=>{invalidGrants++;return new Response(JSON.stringify({error:'invalid_grant',error_description:'PRIVATE_PROVIDER_DETAIL'}),{status:400});}};
  await assert.rejects(()=>credentials.bearerHeader(owner,id,'api.airtable.com',revoked),/Reconnect Airtable/);
  await assert.rejects(()=>credentials.bearerHeader(owner,id,'api.airtable.com',revoked),/Reconnect Airtable/);
  assert.equal(invalidGrants,1);assert.equal((await row(id)).connection_health,'reconnect_required');
  assert(!JSON.stringify(await credentials.list(owner)).includes('PRIVATE_PROVIDER_DETAIL'));
  await install(id);await expire(id);
  await db.run("UPDATE flow_api_credentials SET refresh_expires_at=NOW()-INTERVAL '1 minute' WHERE id=?",[id]);
  await assert.rejects(()=>credentials.bearerHeader(owner,id,'api.airtable.com',{fetch:()=>{throw Error('Must not refresh an expired grant');}}),/Reconnect Airtable/);
  await install(id);

  // Late provider responses cannot alter a newer grant or clear an active revocation.
  const oldAccess=await credentials.bearerHeader(owner,id,'api.airtable.com');
  await install(id);
  await credentials.recordAccessOutcome(owner,id,oldAccess,401);
  assert.equal((await row(id)).connection_health,'healthy');
  const currentAccess=await credentials.bearerHeader(owner,id,'api.airtable.com');
  await credentials.recordAccessOutcome(owner,id,currentAccess,401);
  await credentials.recordAccessOutcome(owner,id,currentAccess,200);
  assert.equal((await row(id)).connection_health,'reconnect_required');
  await install(id);

  // OAuth works end to end in existing discovery, probes and the record action.
  const discovery=require('../src/lib/flowDestinationList');
  const listed=await discovery.list(owner,id,{kind:'airtable_create'},{lookup,allowlist:'api.airtable.com',fetch:async(endpoint,options)=>{
   assert.equal(endpoint,'https://api.airtable.com/v0/meta/bases');assert(options.headers.authorization.startsWith('Bearer opaque-airtable'));
   return reply({bases:[{id:'app1234567890ABCD',name:'Sales',private:'PRIVATE_SCHEMA'}]});
  }});
  assert.equal(listed.items[0].base_id,'app1234567890ABCD');assert(!JSON.stringify(listed).includes('PRIVATE_SCHEMA'));
  const action=require('../src/lib/flowAirtable');let writes=0;
  const node={config:{credential_id:id,base_id:'app1234567890ABCD',table_id:'tbl1234567890ABCD',fields:'{"Name":"{{name}}"}'}};
  const actionDeps={lookup,allowlist:'api.airtable.com',fetch:async(endpoint,options)=>{
   writes++;assert.equal(endpoint,'https://api.airtable.com/v0/app1234567890ABCD/tbl1234567890ABCD');
   assert.equal(options.method,'POST');assert.deepEqual(JSON.parse(options.body),{fields:{Name:'Alex'}});
   return reply({id:'rec1234567890ABCD',fields:{Name:'PRIVATE_RECORD'}});
  }};
  assert.equal((await action.createRecord(owner,node,{name:'Alex'},require('../js/flow-engine').interpolate,actionDeps)).id,'rec1234567890ABCD');
  assert.equal(writes,1);
  await assert.rejects(()=>action.createRecord(owner,node,{},x=>x,{...actionDeps,fetch:async()=>{
   writes++;return new Response('PRIVATE_ERROR',{status:403});
  }}),/HTTP 403/);
  assert.equal(writes,2);assert.equal((await row(id)).connection_health,'degraded');
  const rejectedAction={...actionDeps,fetch:async()=>{writes++;return new Response('PRIVATE_ERROR',{status:401});}};
  await assert.rejects(()=>action.createRecord(owner,node,{},x=>x,rejectedAction),/Reconnect Airtable/);
  assert.equal(writes,3);assert.equal((await row(id)).connection_health,'reconnect_required');
  await assert.rejects(()=>action.createRecord(owner,node,{},x=>x,rejectedAction),/Reconnect Airtable/);
  assert.equal(writes,3,'Authorization failures must not replay record writes');
  await install(id);
  const checks=require('../src/lib/flowConnectionCheck');
  assert.equal((await checks.check(owner,id,{lookup,allowlist:'api.airtable.com',fetch:async()=>reply({id:'usr1234567890ABCD'})})).ok,true);
  let probes=0;
  const rejectedProbe={lookup,allowlist:'api.airtable.com',fetch:async()=>{probes++;return new Response('PRIVATE_ERROR',{status:401});}};
  assert.equal((await checks.check(owner,id,rejectedProbe)).status,'unauthorized');
  assert.equal((await checks.check(owner,id,rejectedProbe)).status,'unauthorized');assert.equal(probes,1);
  await install(id);

  // Use actual session middleware, callback cookies and owner-bound API routes.
  const jwt=require('../src/lib/jwt');const sessions={};
  for(const user of [owner,other]){
   sessions[user]=jwt.sign(user);await db.run('INSERT INTO sessions(id,user_id,jwt_jti,expires_at) VALUES(?,?,?,?)',
    [crypto.randomUUID(),user,sessions[user].jti,sessions[user].expiresAt]);
  }
  const app=express();app.use(express.json());app.use(require('cookie-parser')());
  app.use('/flow/airtable',require('../src/routes/flowAirtable'));app.use('/flow',require('../src/routes/flow'));
  server=app.listen(0,'127.0.0.1');await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port;
  const request=(path,options={})=>nativeFetch(base+path,{redirect:'manual',...options});
  const headers=user=>({'content-type':'application/json',authorization:'Bearer '+sessions[user].token});
  assert.equal((await request('/flow/airtable/authorize',{method:'POST'})).status,401);
  assert.equal((await request('/flow/airtable/authorize',{method:'POST',headers:headers(other),body:JSON.stringify({credential_id:id})})).status,404);
  const begin=async()=>{
   const response=await request('/flow/airtable/authorize',{method:'POST',headers:headers(owner),body:JSON.stringify({credential_id:id})});
   assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');
   const cookie=response.headers.get('set-cookie');assert.match(cookie,/Secure/);assert.match(cookie,/HttpOnly/);assert.match(cookie,/SameSite=Lax/);
   return {cookie:cookie.split(';')[0],state:new URL((await response.json()).url).searchParams.get('state')};
  };
  const grant=await begin();let callbackCalls=0;
  global.fetch=async(endpoint)=>{assert.equal(endpoint,'https://airtable.com/oauth2/v1/token');callbackCalls++;return reply(nextTokens());};
  let callback=await request('/flow/airtable/callback?code=synthetic-code&state='+grant.state);
  assert.equal(callback.headers.get('location'),'/flow.html?airtable=failed');assert.equal(callbackCalls,0);
  callback=await request('/flow/airtable/callback?code=synthetic-code&state='+grant.state,{headers:{cookie:grant.cookie}});
  assert.equal(callback.headers.get('location'),'/flow.html?airtable=connected');assert.equal(callbackCalls,1);
  assert.equal(callback.headers.get('referrer-policy'),'no-referrer');
  assert.match(callback.headers.get('set-cookie'),/Expires=Thu, 01 Jan 1970/);
  callback=await request('/flow/airtable/callback?code=replay&state='+grant.state,{headers:{cookie:grant.cookie}});
  assert.equal(callback.headers.get('location'),'/flow.html?airtable=failed');assert.equal(callbackCalls,1);
  const denied=await begin();
  callback=await request('/flow/airtable/callback?error=access_denied&state='+denied.state,{headers:{cookie:denied.cookie}});
  assert.equal(callback.headers.get('location'),'/flow.html?airtable=denied');
  await assert.rejects(()=>oauth.finish({code:'denied',state:denied.state}),/expired or already used/);
  assert.equal((await request('/flow/credentials/'+id,{method:'DELETE',headers:headers(other)})).status,404);
  const pending=new URL(await oauth.begin(owner,{credential_id:id})).searchParams.get('state');
  await credentials.remove(owner,id);
  await assert.rejects(()=>oauth.finish({code:'removed',state:pending}),/expired or already used/);
  assert.equal(await row(id),null);
  assert.equal(await credentials.bearerHeader(owner,pat.id,'api.airtable.com'),'Bearer synthetic-existing-pat');
  const readUrl=new URL(await oauth.begin(owner,{name:'Read-capable connection',allow_record_reads:true}));
  assert(readUrl.searchParams.get('scope').includes('data.records:read'));
  const readGrant=await oauth.finish({code:'read-consent',state:readUrl.searchParams.get('state')},
   {fetch:async()=>reply({...nextTokens(),scope:'data.records:write schema.bases:read data.records:read'})});
  assert((await row(readGrant.id)).scopes.includes('data.records:read'));
  await credentials.remove(owner,readGrant.id);
  const schemaState=new URL(await oauth.begin(owner,{name:'Schema-only setup'})).searchParams.get('state');
  const schemaGrant=await oauth.finish({code:'schema-consent',state:schemaState},{fetch:async()=>reply(nextTokens())});
  assert(!(await row(schemaGrant.id)).scopes.includes('data.records:read'));
  const schema=await require('../src/lib/flowAirtableTriggers').fields(owner,{credential_id:schemaGrant.id,
   base_id:'app1234567890ABCD',table_id:'tbl1234567890ABCD'},{lookup,fetch:async(endpoint)=>{
    assert.equal(endpoint,'https://api.airtable.com/v0/meta/bases/app1234567890ABCD/tables');
    return reply({tables:[{id:'tbl1234567890ABCD',fields:[{id:'fld1234567890ABCD',name:'Name',type:'singleLineText'}]}]});
   }});
  assert.equal(schema.fields.length,1,'Schema setup must not require record-read consent');
  await credentials.remove(owner,schemaGrant.id);
  console.log('Real PostgreSQL Airtable: OAuth callbacks, stable reconnect IDs, PKCE, rotating refresh concurrency, backoff, health, discovery, record creation and owner isolation passed');
 }finally{
  global.fetch=nativeFetch;
  if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
  for(const [key,value] of Object.entries(saved)){if(value===undefined)delete process.env[key];else process.env[key]=value;}
 }
};
