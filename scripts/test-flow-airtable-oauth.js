'use strict';
/** No external accounts: exercise PKCE and private grant storage with deterministic fakes. */
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
process.env.JWT_SECRET||='airtable-oauth-unit-test-secret-at-least-32-characters';
Object.assign(process.env,{MORE_AIRTABLE_CLIENT_ID:'unit-client',MORE_AIRTABLE_CLIENT_SECRET:'unit-secret',
 MORE_AIRTABLE_REDIRECT_URI:'https://more.example.invalid/flow/airtable/callback',MORE_FLOW_HTTP_ALLOWED_HOSTS:'api.airtable.com'});
const {decrypt}=require('../src/lib/secretBox');
const grants=new Map(),rows=new Map();
const dbPath=require.resolve('../src/lib/db');
const original=require.cache[dbPath];
const fake={
 async exec(sql){assert.match(sql,/flow_airtable_oauth_states/);},
 async run(sql,p=[]){
  if(sql.includes('INSERT INTO flow_airtable_oauth_states')){
   grants.set(p[0],{state_hash:p[0],user_id:p[1],verifier_ciphertext:p[2],name:p[3],credential_id:p[4],expected_generation:p[5],expires_at:p[6],requested_scopes:p[7]});return;
  }
  if(sql.includes('DELETE FROM flow_airtable_oauth_states')){
   if(p.length)grants.delete(p[0]);
   else for(const [key,value] of grants)if(new Date(value.expires_at)<=new Date())grants.delete(key);
   return;
  }
  if(sql.includes('INSERT INTO flow_api_credentials')){
   rows.set(p[0],{id:p[0],user_id:p[1],name:p[2],hostname:'api.airtable.com',auth_kind:'airtable_oauth',
    token_ciphertext:p[3],refresh_token_ciphertext:p[4],token_expires_at:p[5],refresh_expires_at:p[6],scopes:p[7],oauth_generation:p[8],oauth_access_hash:p[9]});return;
  }
  throw Error('Unexpected write');
 },
 async get(sql,p){
  if(sql.includes('DELETE FROM flow_airtable_oauth_states')){
   const grant=grants.get(p[0]);if(!grant||new Date(grant.expires_at)<=new Date())return null;
   grants.delete(p[0]);return grant;
  }
  if(sql.includes('FROM flow_api_credentials')){
   const row=rows.get(p[1]);return row?.user_id===p[0]?row:null;
  }
  throw Error('Unexpected read');
 }
};
require.cache[dbPath]={id:dbPath,filename:dbPath,loaded:true,exports:fake};
const oauth=require('../src/lib/flowAirtableOAuth');
const sha=value=>crypto.createHash('sha256').update(value).digest('hex');
(async()=>{
 await oauth.init();
 const url=new URL(await oauth.begin('alice',{name:'Sales intake'}));
 assert.equal(url.origin+url.pathname,'https://airtable.com/oauth2/v1/authorize');
 assert.equal(url.searchParams.get('scope'),'data.records:write schema.bases:read');
 assert.equal(url.searchParams.get('response_type'),'code');assert.equal(url.searchParams.get('code_challenge_method'),'S256');
 const state=url.searchParams.get('state'),stored=grants.get(sha(state));
 assert.match(state,/^[a-f0-9]{64}$/);
 assert.equal(stored.user_id,'alice');assert(!url.href.includes('unit-secret'));
 const verifier=decrypt(stored.verifier_ciphertext);
 assert.match(verifier,/^[A-Za-z0-9_-]{43,128}$/);assert.notEqual(stored.verifier_ciphertext,verifier);
 assert.equal(url.searchParams.get('code_challenge'),crypto.createHash('sha256').update(verifier).digest('base64url'));
 let calls=0;
 const tokens={access_token:'opaque-unit-access',refresh_token:'opaque-unit-refresh',token_type:'Bearer ',
  expires_in:3600,refresh_expires_in:5184000,scope:'data.records:write schema.bases:read'};
 const result=await oauth.finish({code:'unit-grant-code',state},{fetch:async(endpoint,options)=>{
  calls++;assert.equal(endpoint,'https://airtable.com/oauth2/v1/token');assert.equal(options.redirect,'error');
  assert.equal(options.headers.authorization,'Basic '+Buffer.from('unit-client:unit-secret').toString('base64url'));
  assert.equal(options.body.get('code_verifier'),verifier);assert.equal(options.body.get('grant_type'),'authorization_code');
  assert.equal(options.body.get('redirect_uri'),process.env.MORE_AIRTABLE_REDIRECT_URI);
  return new Response(JSON.stringify(tokens));
 }});
 const row=rows.get(result.id);
 assert.equal(decrypt(row.token_ciphertext),tokens.access_token);assert.equal(decrypt(row.refresh_token_ciphertext),tokens.refresh_token);
 assert(!JSON.stringify(result).includes('opaque-unit'));assert.equal(row.name,'Sales intake');
 assert.equal(await oauth.authorization('alice',row.id),'Bearer '+tokens.access_token);
 await assert.rejects(()=>oauth.authorization('bob',row.id),/not found/);
 await assert.rejects(()=>oauth.begin('bob',{credential_id:row.id}),/not found/);
 await assert.rejects(()=>oauth.finish({code:'replayed',state}),/expired or already used/);assert.equal(calls,1);
 const denied=new URL(await oauth.begin('alice')).searchParams.get('state');await oauth.cancel(denied);
 await assert.rejects(()=>oauth.finish({code:'denied',state:denied}),/expired or already used/);
 const expired=new URL(await oauth.begin('alice')).searchParams.get('state');grants.get(sha(expired)).expires_at='2000-01-01';
 await assert.rejects(()=>oauth.finish({code:'late',state:expired}),/expired or already used/);
 for(const invalid of [{...tokens,refresh_token:''},{...tokens,scope:'schema.bases:read'},{...tokens,token_type:'wrong'}]){
  const state=new URL(await oauth.begin('alice')).searchParams.get('state');
  await assert.rejects(()=>oauth.finish({code:'invalid',state},{fetch:async()=>new Response(JSON.stringify(invalid))}),/required access/);
 }
 assert.equal(rows.size,1);
 const readRequest=new URL(await oauth.begin('alice',{allow_record_reads:true}));
 assert(readRequest.searchParams.get('scope').includes('data.records:read'));
 await assert.rejects(()=>oauth.finish({code:'missing-read-consent',state:readRequest.searchParams.get('state')},
  {fetch:async()=>new Response(JSON.stringify(tokens))}),/required access/);
 const readState=new URL(await oauth.begin('alice',{allow_record_reads:true})).searchParams.get('state');
 const readGrant=await oauth.finish({code:'read-consent',state:readState},{fetch:async()=>new Response(JSON.stringify({...tokens,scope:tokens.scope+' data.records:read'}))});
 assert(rows.get(readGrant.id).scopes.includes('data.records:read'));
 const reconnect=new URL(await oauth.begin('alice',{credential_id:readGrant.id}));
 assert(reconnect.searchParams.get('scope').includes('data.records:read'),'Reconnect preserves previously approved read access');
 await assert.rejects(()=>oauth.begin('alice',{name:'  '}),/name/);
 await assert.rejects(()=>oauth.begin('alice',{redirect_uri:'https://untrusted.invalid'}),/Invalid/);
 delete process.env.MORE_AIRTABLE_CLIENT_SECRET;
 const publicState=new URL(await oauth.begin('alice')).searchParams.get('state');
 await oauth.finish({code:'public-client',state:publicState},{fetch:async(_endpoint,options)=>{
  assert.equal(options.headers.authorization,undefined);assert.equal(options.body.get('client_id'),'unit-client');
  return new Response(JSON.stringify(tokens));
 }});
 console.log('Airtable OAuth: PKCE, single-use state, encrypted opaque tokens, public/confidential clients and isolation passed');
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>{
 if(original)require.cache[dbPath]=original;else delete require.cache[dbPath];
});
