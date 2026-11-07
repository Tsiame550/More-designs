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
  created_at:r.created_at,updated_at:r.updated_at});
async function list(userId){
  const rows=await db.all(`SELECT id,name,hostname,created_at,updated_at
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
async function bearerHeader(userId,id,targetHostname){
  if(!id)return null;
  if(typeof id!=='string'||!(/^[a-zA-Z0-9-]{1,80}$/.test(id)))throw Error('Invalid API credential');
  const row=await db.get(`SELECT hostname,token_ciphertext FROM flow_api_credentials
    WHERE user_id=? AND id=?`,[userId,id]);
  if(!row)throw Error('API connection not found. Connect it again.');
  if(row.hostname!==String(targetHostname).toLowerCase())
    throw Error('API connection hostname does not match request destination');
  return 'Bearer '+decrypt(row.token_ciphertext);
}
module.exports={init,list,create,remove,bearerHeader};
