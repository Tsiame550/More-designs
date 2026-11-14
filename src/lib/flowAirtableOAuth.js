'use strict';
/** Airtable OAuth v1: owner-bound PKCE grants and serialized rotating tokens. */
const crypto=require('node:crypto');
const db=require('./db');
const {encrypt,decrypt}=require('./secretBox');
const {allowedUrl}=require('./flowHttpAction');
const {readText}=require('./flowResponse');
const AUTHORIZE='https://airtable.com/oauth2/v1/authorize';
const TOKEN='https://airtable.com/oauth2/v1/token';
const SCOPES=['data.records:write','schema.bases:read'];
const KNOWN_SCOPES=[...SCOPES,'data.records:read'];
const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
const validId=value=>typeof value==='string'&&/^[A-Za-z0-9-]{1,80}$/.test(value);
function error(message,status=400){return Object.assign(Error(message),{status});}
function configuration(){
 const clientId=process.env.MORE_AIRTABLE_CLIENT_ID;
 const clientSecret=process.env.MORE_AIRTABLE_CLIENT_SECRET||'';
 const redirectUri=process.env.MORE_AIRTABLE_REDIRECT_URI;
 let url;try{url=new URL(redirectUri);}catch{}
 if(!clientId||!url||url.protocol!=='https:'||url.username||url.password||url.hash||url.search||
    url.pathname!=='/flow/airtable/callback')
  throw error('Airtable OAuth is not configured. Ask your administrator to configure its HTTPS callback.',503);
 allowedUrl('https://api.airtable.com/');
 return {clientId,clientSecret,redirectUri};
}
async function init(){
 await db.exec(`CREATE TABLE IF NOT EXISTS flow_airtable_oauth_states(
  state_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  verifier_ciphertext TEXT NOT NULL,
  name TEXT NOT NULL,
  credential_id TEXT REFERENCES flow_api_credentials(id) ON DELETE CASCADE,
  expected_generation TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
 );`);
 await db.exec("ALTER TABLE flow_airtable_oauth_states ADD COLUMN IF NOT EXISTS requested_scopes TEXT[] NOT NULL DEFAULT '{}';");
}
async function begin(userId,input={}){
 const config=configuration();
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(key=>!['name','credential_id','allow_record_reads'].includes(key))||
  input.allow_record_reads!==undefined&&typeof input.allow_record_reads!=='boolean')
  throw error('Invalid Airtable connection request');
 let target=null;
 if(input.credential_id!==undefined){
  if(!validId(input.credential_id))throw error('Invalid connection ID');
  target=await db.get(`SELECT id,name,oauth_generation,scopes FROM flow_api_credentials
    WHERE user_id=? AND id=? AND auth_kind='airtable_oauth' AND hostname='api.airtable.com'`,[userId,input.credential_id]);
  if(!target)throw error('Airtable connection not found',404);
 }
 const name=target?.name??input.name??'Airtable';
 const requested=input.allow_record_reads===true||target?.scopes?.includes('data.records:read')?KNOWN_SCOPES:SCOPES;
 if(typeof name!=='string'||!name.trim()||name.trim().length>80||/[\u0000-\u001f\u007f-\u009f]/.test(name))
  throw error('Connection name must be 1–80 characters');
 const state=crypto.randomBytes(32).toString('hex');
 const verifier=crypto.randomBytes(64).toString('base64url');
 const challenge=crypto.createHash('sha256').update(verifier).digest('base64url');
 await db.run('DELETE FROM flow_airtable_oauth_states WHERE expires_at<=NOW()');
 await db.run(`INSERT INTO flow_airtable_oauth_states
   (state_hash,user_id,verifier_ciphertext,name,credential_id,expected_generation,expires_at,requested_scopes)
   VALUES(?,?,?,?,?,?,?,?)`,[hash(state),userId,encrypt(verifier),name.trim(),target?.id||null,
   target?.oauth_generation||null,new Date(Date.now()+600000).toISOString(),requested]);
 const url=new URL(AUTHORIZE);
 for(const [key,value] of Object.entries({client_id:config.clientId,redirect_uri:config.redirectUri,
  response_type:'code',scope:requested.join(' '),state,code_challenge:challenge,code_challenge_method:'S256'}))url.searchParams.set(key,value);
 return url.href;
}
async function cancel(state){
 if(typeof state==='string'&&/^[a-f0-9]{64}$/.test(state))
  await db.run('DELETE FROM flow_airtable_oauth_states WHERE state_hash=?',[hash(state)]);
}
function tokens(data,previousScopes=[],required=SCOPES){
 const opaque=value=>typeof value==='string'&&value.length>0&&value.length<=16384&&!/[\u0000-\u0020\u007f]/.test(value);
 const duration=value=>Number.isSafeInteger(value)&&value>0&&value<=31536000;
 const scopes=typeof data.scope==='string'?data.scope.trim().split(/\s+/):previousScopes;
 if(!opaque(data.access_token)||!opaque(data.refresh_token)||
    typeof data.token_type!=='string'||data.token_type.trim().toLowerCase()!=='bearer'||
    !duration(data.expires_in)||!duration(data.refresh_expires_in)||
    !required.every(scope=>scopes.includes(scope)))throw error('Airtable did not return the required access and refresh permissions');
 return {access:encrypt(data.access_token),refresh:encrypt(data.refresh_token),accessHash:hash(data.access_token),
  expires:new Date(Date.now()+data.expires_in*1000).toISOString(),
  refreshExpires:new Date(Date.now()+data.refresh_expires_in*1000).toISOString(),
  scopes:KNOWN_SCOPES.filter(scope=>scopes.includes(scope))};
}
async function exchange(config,values,deps={}){
 const body=new URLSearchParams(values);
 const headers={'content-type':'application/x-www-form-urlencoded','accept':'application/json'};
 if(config.clientSecret)headers.authorization='Basic '+Buffer.from(config.clientId+':'+config.clientSecret).toString('base64url');
 else body.set('client_id',config.clientId);
 const response=await (deps.fetch||fetch)(TOKEN,{method:'POST',headers,body,redirect:'error',signal:AbortSignal.timeout(10000)});
 const text=await readText(response,64*1024,'Airtable authorization response exceeds the size limit');
 let data;try{data=JSON.parse(text);}catch{data={};}
 return {response,data};
}
async function finish({code,state},deps={}){
 const config=configuration();
 if(typeof state!=='string'||!/^[a-f0-9]{64}$/.test(state)||typeof code!=='string'||!code||code.length>4096)
  throw error('Invalid Airtable OAuth callback');
 const grant=await db.get(`DELETE FROM flow_airtable_oauth_states
  WHERE state_hash=? AND expires_at>NOW() RETURNING *`,[hash(state)]);
 if(!grant)throw error('Airtable authorization expired or already used');
 const exchangeGrant=async()=>{
  const {response,data}=await exchange(config,{grant_type:'authorization_code',code,
   redirect_uri:config.redirectUri,code_verifier:decrypt(grant.verifier_ciphertext)},deps);
  if(!response.ok)throw error('Airtable authorization failed. Start the connection again.');
  return tokens(data,[],grant.requested_scopes?.length?grant.requested_scopes:SCOPES);
 };
 const id=grant.credential_id||crypto.randomUUID(),generation=crypto.randomUUID();
 if(grant.credential_id){
  return db.transaction(async tx=>{
   // Serialize reconnect before exchanging the code as well as before saving.
   // Losing callbacks must not mint a new provider grant after a newer reconnect.
   const target=await tx.get(`SELECT id FROM flow_api_credentials WHERE user_id=? AND id=?
    AND auth_kind='airtable_oauth' AND oauth_generation=? FOR UPDATE`,[grant.user_id,id,grant.expected_generation]);
   if(!target)throw error('This Airtable connection changed or was removed. Start again.',409);
   const next=await exchangeGrant();
   const updated=await tx.get(`UPDATE flow_api_credentials SET token_ciphertext=?,refresh_token_ciphertext=?,
   token_expires_at=?,refresh_expires_at=?,scopes=?,connection_health='healthy',health_error_code=NULL,
   health_checked_at=NOW(),next_refresh_attempt_at=NULL,oauth_generation=?,oauth_access_hash=?,updated_at=NOW()
   WHERE user_id=? AND id=? AND auth_kind='airtable_oauth' AND oauth_generation=? RETURNING id`,
   [next.access,next.refresh,next.expires,next.refreshExpires,next.scopes,generation,next.accessHash,
    grant.user_id,id,grant.expected_generation]);
   if(!updated)throw error('This Airtable connection changed or was removed. Start again.',409);
   return {id};
  });
 }else{
  const next=await exchangeGrant();
  await db.run(`INSERT INTO flow_api_credentials(id,user_id,name,hostname,token_ciphertext,auth_kind,
   refresh_token_ciphertext,token_expires_at,refresh_expires_at,scopes,connection_health,health_checked_at,oauth_generation,oauth_access_hash)
   VALUES(?,?,?,'api.airtable.com',?,'airtable_oauth',?,?,?,?,'healthy',NOW(),?,?)`,
   [id,grant.user_id,grant.name,next.access,next.refresh,next.expires,next.refreshExpires,next.scopes,generation,next.accessHash]);
 }
 return {id};
}
const reconnect=()=>error('Connection authorization failed. Reconnect Airtable.',401);
const unavailable=()=>error('Airtable access refresh is temporarily unavailable. Try again later.',503);
async function mark(tx,row,health,code){
 await tx.run(`UPDATE flow_api_credentials SET connection_health=?,health_error_code=?,health_checked_at=NOW()
  WHERE user_id=? AND id=? AND oauth_generation=?`,[health,code,row.user_id,row.id,row.oauth_generation]);
}
async function authorization(userId,id,deps={}){
 const select=`SELECT * FROM flow_api_credentials WHERE user_id=? AND id=? AND auth_kind='airtable_oauth' AND hostname='api.airtable.com'`;
 let row=await db.get(select,[userId,id]);
 if(!row)throw error('Airtable connection not found',404);
 if(row.connection_health==='reconnect_required')throw reconnect();
 const due=value=>!value||new Date(value).getTime()<=Date.now()+120000;
 if(!due(row.token_expires_at))return 'Bearer '+decrypt(row.token_ciphertext);
 const outcome=await db.transaction(async tx=>{
  row=await tx.get(select+' FOR UPDATE',[userId,id]);
  if(!row)return {missing:true};
  if(row.connection_health==='reconnect_required')return {reconnect:true};
  if(!due(row.token_expires_at))return {row};
  if(!row.refresh_token_ciphertext||!row.refresh_expires_at||new Date(row.refresh_expires_at).getTime()<=Date.now()){
   await mark(tx,row,'reconnect_required','authorization_required');return {reconnect:true};
  }
  const stillValid=()=>new Date(row.token_expires_at).getTime()>Date.now()+10000;
  if(new Date(row.next_refresh_attempt_at||0).getTime()>Date.now())return stillValid()?{row}:{unavailable:true};
  let next=null,needsReconnect=false,code='refresh_unavailable',delay=60;
  try{
   const {response,data}=await exchange(configuration(),{grant_type:'refresh_token',refresh_token:decrypt(row.refresh_token_ciphertext)},deps);
   if(response.ok)next=tokens(data,row.scopes);
   else if(response.status===409){code='refresh_unavailable';}
   else if(data.error==='invalid_grant')needsReconnect=true;
   else if(data.error==='invalid_client'){code='configuration_error';delay=300;}
   else if(response.status===429){code='rate_limited';delay=Math.max(60,Math.min(3600,Number(response.headers.get('retry-after'))||60));}
   // A 409 conflict and uncertain network outcomes back off; never loop refresh requests.
  }catch(err){if(err.status===503){code='configuration_error';delay=300;}}
  if(needsReconnect){await mark(tx,row,'reconnect_required','authorization_required');return {reconnect:true};}
  if(next){
   await tx.run(`UPDATE flow_api_credentials SET token_ciphertext=?,refresh_token_ciphertext=?,token_expires_at=?,
    refresh_expires_at=?,scopes=?,oauth_access_hash=?,connection_health='healthy',health_error_code=NULL,
    health_checked_at=NOW(),next_refresh_attempt_at=NULL,updated_at=NOW() WHERE user_id=? AND id=?`,
    [next.access,next.refresh,next.expires,next.refreshExpires,next.scopes,next.accessHash,userId,id]);
   return {row:{...row,token_ciphertext:next.access}};
  }
  await mark(tx,row,'degraded',code);
  await tx.run('UPDATE flow_api_credentials SET next_refresh_attempt_at=? WHERE user_id=? AND id=?',
   [new Date(Date.now()+delay*1000).toISOString(),userId,id]);
  return stillValid()?{row}:{unavailable:true};
 });
 if(outcome.missing)throw error('Airtable connection not found',404);
 if(outcome.reconnect)throw reconnect();
 if(outcome.unavailable)throw unavailable();
 return 'Bearer '+decrypt(outcome.row.token_ciphertext);
}
module.exports={init,begin,finish,cancel,authorization};
