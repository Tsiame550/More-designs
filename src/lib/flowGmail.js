'use strict';
// Gmail metadata-only OAuth. Tokens and PKCE verifiers remain encrypted server-side.
const crypto=require('crypto'),db=require('./db'),box=require('./secretBox'),{readText}=require('./flowResponse');
const SCOPE='https://www.googleapis.com/auth/gmail.metadata';
const error=(message,status=400,code='connection')=>Object.assign(Error(message),{status,gmailCode:code});
const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
const opaque=value=>typeof value==='string'&&value.length>0&&value.length<=16384&&!/[\u0000-\u0020\u007f]/.test(value);
function configuration(){
 const clientId=process.env.MORE_GOOGLE_CLIENT_ID,clientSecret=process.env.MORE_GOOGLE_CLIENT_SECRET,redirectUri=process.env.MORE_GOOGLE_REDIRECT_URI;let url;try{url=new URL(redirectUri);}catch{}
 if(!clientId||!clientSecret||!url||url.protocol!=='https:'||url.pathname!=='/flow/gmail/callback'||url.username||url.password||url.search||url.hash)throw error('Gmail connection is not available yet. Ask the app administrator to finish Google setup.',503,'not_configured');
 return {clientId,clientSecret,redirectUri};
}
async function init(database=db){await database.exec(`CREATE TABLE IF NOT EXISTS flow_gmail_owners(user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,generation TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS flow_gmail_states(state_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 expected_generation TEXT NOT NULL,verifier_ciphertext TEXT NOT NULL,expires_at TIMESTAMPTZ NOT NULL);
 CREATE TABLE IF NOT EXISTS flow_gmail_connections(user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,email TEXT NOT NULL,
 generation TEXT NOT NULL,access_ciphertext TEXT NOT NULL,refresh_ciphertext TEXT NOT NULL,expires_at TIMESTAMPTZ NOT NULL,
 health TEXT NOT NULL DEFAULT 'healthy',next_attempt_at TIMESTAMPTZ,updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());`);}
async function begin(user){
 const config=configuration();await db.run('INSERT INTO flow_gmail_owners(user_id,generation) VALUES(?,?) ON CONFLICT DO NOTHING',[user,crypto.randomUUID()]);
 const owner=await db.get('SELECT generation FROM flow_gmail_owners WHERE user_id=?',[user]),state=crypto.randomBytes(32).toString('hex'),verifier=crypto.randomBytes(64).toString('base64url');
 await db.run('DELETE FROM flow_gmail_states WHERE expires_at<=NOW()');
 await db.run('INSERT INTO flow_gmail_states(state_hash,user_id,expected_generation,verifier_ciphertext,expires_at) VALUES(?,?,?,?,?)',[hash(state),user,owner.generation,box.encrypt(verifier),new Date(Date.now()+600000).toISOString()]);
 const url=new URL('https://accounts.google.com/o/oauth2/v2/auth');
 for(const [key,value] of Object.entries({client_id:config.clientId,redirect_uri:config.redirectUri,response_type:'code',scope:SCOPE,state,code_challenge:crypto.createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256',access_type:'offline',prompt:'consent',include_granted_scopes:'false'}))url.searchParams.set(key,value);
 return url.href;
}
async function exchange(config,values,deps={}){
 const response=await (deps.fetch||fetch)('https://oauth2.googleapis.com/token',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:config.clientId,client_secret:config.clientSecret,...values}),redirect:'error',signal:AbortSignal.timeout(10000)});
 let data;try{data=JSON.parse(await readText(response,65536));}catch{data={};}return {response,data};
}
function tokens(data,oldRefresh=null){
 if(!opaque(data.access_token)||!opaque(data.refresh_token||oldRefresh)||String(data.token_type).toLowerCase()!=='bearer'||!Number.isInteger(data.expires_in)||data.expires_in<1||data.expires_in>86400||(!oldRefresh||data.scope!==undefined)&&(typeof data.scope!=='string'||!data.scope.split(/\s+/).includes(SCOPE)))throw error('Google did not grant the email access needed. Connect Gmail again.',401,'reconnect');
 return {access:box.encrypt(data.access_token),refresh:box.encrypt(data.refresh_token||oldRefresh),expires:new Date(Date.now()+data.expires_in*1000).toISOString()};
}
async function fixedRequest(authorization,path,params=[],deps={}){
 if(!/^\/(?:profile|history|messages\/[A-Za-z0-9_-]{1,128})$/.test(path))throw error('Invalid Gmail request');
 const url=new URL('https://gmail.googleapis.com/gmail/v1/users/me'+path);for(const [key,value] of params)url.searchParams.append(key,value);
 const response=await (deps.fetch||fetch)(url.href,{method:'GET',headers:{authorization,accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(10000)});
 if(!response.ok){if(response.body)await response.body.cancel().catch(()=>{});const code=response.status===401||response.status===403?'reconnect':response.status===429?'rate_limited':response.status===404?'not_found':response.status===400?'invalid_request':'unavailable';const delay=require('./flowProviderLimits').retryAfter(response.headers.get('retry-after'))/1000;throw Object.assign(error('Gmail could not finish checking email. Your saved position is kept.',response.status===404?404:503,code),{delay});}
 let data;try{data=JSON.parse(await readText(response,262144));}catch{throw error('Gmail returned an unexpected response. Try again later.',503,'unavailable');}return data;
}
async function finish({state,code},deps={}){
 const config=configuration();if(typeof state!=='string'||!/^[a-f0-9]{64}$/.test(state)||typeof code!=='string'||!code||code.length>4096)throw error('Gmail authorization has expired. Start again.');
 const grant=await db.get('DELETE FROM flow_gmail_states WHERE state_hash=? AND expires_at>NOW() RETURNING *',[hash(state)]);if(!grant)throw error('Gmail authorization has expired. Start again.');
 return db.transaction(async tx=>{
  const owner=await tx.get('SELECT generation FROM flow_gmail_owners WHERE user_id=? FOR UPDATE',[grant.user_id]);if(owner?.generation!==grant.expected_generation)throw error('Gmail connection changed. Start again.',409);
  const old=await tx.get('SELECT email FROM flow_gmail_connections WHERE user_id=? FOR UPDATE',[grant.user_id]);
  const {response,data}=await exchange(config,{grant_type:'authorization_code',code,redirect_uri:config.redirectUri,code_verifier:box.decrypt(grant.verifier_ciphertext)},deps);if(!response.ok)throw error('Google did not complete the connection. Start again.');const token=tokens(data);
  const profile=await fixedRequest('Bearer '+data.access_token,'/profile',[['fields','emailAddress,historyId']],deps);
  if(typeof profile.emailAddress!=='string'||profile.emailAddress.length>254||!/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(profile.emailAddress)||!/^\d{1,30}$/.test(profile.historyId))throw error('Google did not confirm this mailbox. Start again.');
  const email=profile.emailAddress.toLowerCase(),generation=crypto.randomUUID();
  await tx.run('UPDATE flow_gmail_owners SET generation=? WHERE user_id=?',[generation,grant.user_id]);
  await tx.run(`INSERT INTO flow_gmail_connections(user_id,email,generation,access_ciphertext,refresh_ciphertext,expires_at)
   VALUES(?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET email=EXCLUDED.email,generation=EXCLUDED.generation,access_ciphertext=EXCLUDED.access_ciphertext,
   refresh_ciphertext=EXCLUDED.refresh_ciphertext,expires_at=EXCLUDED.expires_at,health='healthy',next_attempt_at=NULL,updated_at=NOW()`,[grant.user_id,email,generation,token.access,token.refresh,token.expires]);
  await tx.run(`UPDATE flow_email_task_automations SET enabled=CASE WHEN ? THEN enabled ELSE FALSE END,
   cursor_id=CASE WHEN ? THEN cursor_id ELSE NULL END,window_id=NULL,page_token=NULL,lease_token=NULL,lease_until=NULL,next_poll_at=NOW(),
   health=CASE WHEN ? THEN 'watching' ELSE 'paused' END WHERE user_id=?`,[old?.email===email,old?.email===email,old?.email===email,grant.user_id]);
  return {email};
 });
}
async function authorization(user,deps={}){
 const result=await db.transaction(async tx=>{
  const row=await tx.get('SELECT * FROM flow_gmail_connections WHERE user_id=? FOR UPDATE',[user]);if(!row)return {code:'not_connected'};
  if(row.health==='reconnect')return {code:'reconnect'};
  if(new Date(row.expires_at).getTime()>Date.now()+120000)return {authorization:'Bearer '+box.decrypt(row.access_ciphertext),generation:row.generation,email:row.email};
  if(row.next_attempt_at&&new Date(row.next_attempt_at)>new Date())return {code:'unavailable'};
  let next,code='unavailable';try{const {response,data}=await exchange(configuration(),{grant_type:'refresh_token',refresh_token:box.decrypt(row.refresh_ciphertext)},deps);if(response.ok)next=tokens(data,box.decrypt(row.refresh_ciphertext));else if(data.error==='invalid_grant')code='reconnect';}catch{}
  if(!next){await tx.run("UPDATE flow_gmail_connections SET health=?,next_attempt_at=NOW()+INTERVAL '1 minute' WHERE user_id=?",[code,user]);return {code};}
  await tx.run("UPDATE flow_gmail_connections SET access_ciphertext=?,refresh_ciphertext=?,expires_at=?,health='healthy',next_attempt_at=NULL,updated_at=NOW() WHERE user_id=?",[next.access,next.refresh,next.expires,user]);
  return {authorization:'Bearer '+box.decrypt(next.access),generation:row.generation,email:row.email};
 });
 if(!result.authorization)throw error(result.code==='unavailable'?'Gmail is temporarily unavailable. Please try again shortly.':'Reconnect Gmail to keep turning emails into tasks.',503,result.code);return result;
}
async function api(user,path,params=[],deps={},expectedGeneration=null){
 const token=await authorization(user,deps);if(expectedGeneration&&token.generation!==expectedGeneration)throw error('Gmail connection changed. Refresh and try again.',409,'changed');
 try{return {data:await fixedRequest(token.authorization,path,params,deps),generation:token.generation,email:token.email};}
 catch(err){if(err.gmailCode==='reconnect')await db.run("UPDATE flow_gmail_connections SET health='reconnect' WHERE user_id=? AND generation=?",[user,token.generation]);throw err;}
}
async function status(user){let configured=true;try{configuration();}catch{configured=false;}const row=await db.get('SELECT email,health,updated_at FROM flow_gmail_connections WHERE user_id=?',[user]);return {configured,connected:!!row,email:row?.email||null,health:row?.health||'not_connected'};}
async function disconnect(user){await db.transaction(async tx=>{
 await tx.get('SELECT generation FROM flow_gmail_owners WHERE user_id=? FOR UPDATE',[user]);await tx.run('UPDATE flow_gmail_owners SET generation=? WHERE user_id=?',[crypto.randomUUID(),user]);
 await tx.run('DELETE FROM flow_gmail_connections WHERE user_id=?',[user]);await tx.run('DELETE FROM flow_gmail_states WHERE user_id=?',[user]);
 await tx.run("UPDATE flow_email_task_automations SET enabled=FALSE,cursor_id=NULL,window_id=NULL,page_token=NULL,lease_token=NULL,lease_until=NULL,health='not_connected' WHERE user_id=?",[user]);
 });return {disconnected:true};}
async function cancel(state){if(typeof state==='string'&&/^[a-f0-9]{64}$/.test(state))await db.run('DELETE FROM flow_gmail_states WHERE state_hash=?',[hash(state)]);}
module.exports={init,begin,finish,api,status,disconnect,cancel,SCOPE,configuration};
