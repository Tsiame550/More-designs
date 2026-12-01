'use strict';
// Encrypted, owner-scoped bearer credentials for MORE Flow HTTP actions.
// Tokens are never returned by metadata endpoints or embedded in workflow JSON.
const {v4:uuid}=require('uuid');
const {encrypt,decrypt}=require('./secretBox');
const db=require('./db');
const {allowedUrl}=require('./flowHttpAction');

async function init(){
  await db.exec(`
    CREATE TABLE IF NOT EXISTS flow_api_credentials(
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      hostname TEXT NOT NULL,
      token_ciphertext TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_flow_api_credentials_owner
      ON flow_api_credentials(user_id,created_at DESC);
    ALTER TABLE flow_api_credentials ADD COLUMN IF NOT EXISTS auth_kind TEXT NOT NULL DEFAULT 'bearer';
    ALTER TABLE flow_api_credentials ADD COLUMN IF NOT EXISTS refresh_token_ciphertext TEXT;
    ALTER TABLE flow_api_credentials ADD COLUMN IF NOT EXISTS token_expires_at TIMESTAMPTZ;
    ALTER TABLE flow_api_credentials ADD COLUMN IF NOT EXISTS refresh_expires_at TIMESTAMPTZ;
    ALTER TABLE flow_api_credentials ADD COLUMN IF NOT EXISTS scopes TEXT[] NOT NULL DEFAULT '{}';
    ALTER TABLE flow_api_credentials ADD COLUMN IF NOT EXISTS connection_health TEXT NOT NULL DEFAULT 'unverified';
    ALTER TABLE flow_api_credentials ADD COLUMN IF NOT EXISTS health_checked_at TIMESTAMPTZ;
    ALTER TABLE flow_api_credentials ADD COLUMN IF NOT EXISTS health_error_code TEXT;
    ALTER TABLE flow_api_credentials ADD COLUMN IF NOT EXISTS next_refresh_attempt_at TIMESTAMPTZ;
    ALTER TABLE flow_api_credentials ADD COLUMN IF NOT EXISTS oauth_generation TEXT;
    ALTER TABLE flow_api_credentials ADD COLUMN IF NOT EXISTS oauth_access_hash TEXT;
  `);
}
function validate(hostname,token,name){
  if(typeof hostname!=='string'||hostname.length>253)throw Error('Invalid credential hostname');
  // The host must be explicitly allowed at deployment, even before saving a token.
  if(!/^(?=.{1,253}$)[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/i.test(hostname)||hostname.includes('..'))
    throw Error('Enter a hostname, not a URL or path');
  const host=allowedUrl('https://'+hostname).hostname.toLowerCase();
  if(!name||typeof name!=='string'||name.trim().length>80)throw Error('Credential name must be 1–80 characters');
  if(typeof token!=='string'||token.length<6||token.length>4096||/[\r\n]/.test(token))
    throw Error('Invalid credential value');
  return host;
}
const metadata=r=>({id:r.id,name:r.name,hostname:r.hostname,
  auth_type:r.auth_kind==='airtable_oauth'?'oauth':'bearer',
  provider:r.auth_kind==='airtable_oauth'?'airtable':null,
  health:r.connection_health||'unverified',reconnect_required:r.connection_health==='reconnect_required',
  checked_at:r.health_checked_at||null,scopes:r.scopes||[],
  token_expires_at:r.token_expires_at||null,refresh_expires_at:r.refresh_expires_at||null,
  last_error:['authorization_required','permissions_required','refresh_unavailable','rate_limited','configuration_error'].includes(r.health_error_code)?r.health_error_code:null,
  created_at:r.created_at,updated_at:r.updated_at});
async function list(userId){
  const rows=await db.all(`SELECT id,name,hostname,created_at,updated_at,auth_kind,connection_health,
    health_checked_at,health_error_code,scopes,token_expires_at,refresh_expires_at
    FROM flow_api_credentials WHERE user_id=? ORDER BY created_at DESC`,[userId]);
  return rows.map(metadata);
}
async function create(userId,input){
  const host=validate(input.hostname,input.token,input.name);
  const id=uuid();
  await db.run(`INSERT INTO flow_api_credentials(id,user_id,name,hostname,token_ciphertext)
    VALUES(?,?,?,?,?)`,[id,userId,input.name.trim(),host,encrypt(input.token)]);
  return metadata(await db.get(`SELECT id,name,hostname,created_at,updated_at
    FROM flow_api_credentials WHERE id=? AND user_id=?`,[id,userId]));
}
async function remove(userId,id){
  const result=await db.get(`DELETE FROM flow_api_credentials
    WHERE id=? AND user_id=? RETURNING id`,[id,userId]);
  return !!result;
}
async function bearerHeader(userId,id,targetHostname,deps={}){
  if(!id)return null;
  if(typeof id!=='string'||!(/^[a-zA-Z0-9-]{1,80}$/.test(id)))throw Error('Invalid API credential');
  const row=await db.get(`SELECT hostname,token_ciphertext,auth_kind FROM flow_api_credentials
    WHERE user_id=? AND id=?`,[userId,id]);
  if(!row)throw Error('API connection not found. Connect it again.');
  if(row.hostname!==String(targetHostname).toLowerCase())
    throw Error('API connection hostname does not match request destination');
  if(row.auth_kind==='airtable_oauth')return require('./flowAirtableOAuth').authorization(userId,id,deps);
  return 'Bearer '+decrypt(row.token_ciphertext);
}
async function recordAccessOutcome(userId,id,authorization,status){
  if(typeof authorization!=='string'||!authorization.startsWith('Bearer '))return;
  if(![200,201,202,204,401,403].includes(status))return;
  const hash=require('node:crypto').createHash('sha256').update(authorization.slice(7)).digest('hex');
  // A resource-specific 403 does not revoke a connection to other bases.
  const health=status===401?'reconnect_required':status===403?'degraded':'healthy';
  const code=status===401?'authorization_required':status===403?'permissions_required':null;
  await db.run(`UPDATE flow_api_credentials SET
    connection_health=CASE WHEN ?='reconnect_required' AND token_expires_at<=NOW() THEN 'degraded' ELSE ? END,
    health_error_code=CASE WHEN ?='reconnect_required' AND token_expires_at<=NOW() THEN 'refresh_unavailable' ELSE ? END,
    health_checked_at=NOW() WHERE user_id=? AND id=? AND auth_kind='airtable_oauth'
      AND oauth_access_hash=? AND (connection_health<>'reconnect_required' OR ?='reconnect_required')`,
    [health,health,health,code,userId,id,hash,health]);
}
module.exports={init,list,create,remove,bearerHeader,recordAccessOutcome};
