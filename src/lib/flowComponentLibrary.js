'use strict';
// Owner-scoped saved reusable workflow components. Never executes saved steps.
const {randomUUID}=require('crypto');
const db=require('./db');
const components=require('./flowComponents');
const MAX_BYTES=256*1024;
function validName(value){
 if(typeof value!=='string'||!value.trim()||value.trim().length>100||
    /[\u0000-\u001f\u007f-\u009f]/.test(value))throw Error('Invalid component name');
 return value.trim();
}
function validComponent(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||
    !Array.isArray(value.nodes)||!Array.isArray(value.edges)||
    !value.nodes.length||value.nodes.length>100||
    value.nodes.some(node=>!node||typeof node.id!=='string')||
    typeof value.entry!=='string'||typeof value.exit!=='string')
  throw Error('Invalid component');
 // Saved fragments are shared across workflows. Never persist inline credentials.
 // Connection references may be reused, but raw secret-bearing config keys are rejected.
 const secretKey=/(?:password|secret|token|api[_-]?key|authorization|cookie|private[_-]?key|client[_-]?secret)/i;
 const inspect=(item,depth=0)=>{
  if(depth>20)throw Error('Component configuration is too deeply nested');
  if(!item||typeof item!=='object')return;
  for(const [key,child] of Object.entries(item)){
   if(secretKey.test(key))throw Error('Remove inline credentials before saving a component');
   inspect(child,depth+1);
  }
 };
 for(const node of value.nodes)inspect(node.config);
 const bytes=Buffer.byteLength(JSON.stringify(value),'utf8');
 if(bytes>MAX_BYTES)throw Error('Component exceeds 256 KB');
 // Revalidate the stored shape, topology, and supported node types.
 let syntheticId='library_start';
 const ids=new Set(value.nodes.map(node=>node.id));
 while(ids.has(syntheticId))syntheticId='_'+syntheticId;
 if(value.trigger_id!==undefined){
  if(typeof value.trigger_id!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(value.trigger_id)||ids.has(value.trigger_id))throw Error('Invalid component trigger reference');
  syntheticId=value.trigger_id;
 }
 const source={nodes:[{id:syntheticId,type:'trigger',config:{}},...value.nodes],
  edges:[{from:syntheticId,to:value.entry},...value.edges]};
 const normalized=components.extract(source,value.nodes.map(node=>node.id));
 if(value.version!==1||value.entry!==normalized.entry||value.exit!==normalized.exit)
  throw Error('Invalid component endpoints');
 return normalized;
}
async function init(){
 await db.exec(`CREATE TABLE IF NOT EXISTS flow_components (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  definition JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
 );
 CREATE INDEX IF NOT EXISTS idx_flow_components_owner
 ON flow_components(user_id,updated_at DESC,id DESC);`);
}
async function list(userId){
 return db.all('SELECT id,name,created_at,updated_at FROM flow_components WHERE user_id=? ORDER BY updated_at DESC,id DESC LIMIT 100',[userId]);
}
async function get(userId,id){
 return db.get('SELECT id,name,definition,created_at,updated_at FROM flow_components WHERE user_id=? AND id=?',[userId,id]);
}
async function create(userId,input){
 if(!input||typeof input!=='object'||Array.isArray(input)||
    Object.keys(input).some(key=>!['name','component'].includes(key)))
  throw Error('Invalid component request');
 const name=validName(input.name),definition=validComponent(input.component);
 return db.transaction(async tx=>{
  // Lock a stable owner row, including when their component library is empty.
  // All creates for this account must finish counting and inserting in order.
  if(!await tx.get('SELECT id FROM users WHERE id=? FOR UPDATE',[userId]))
   throw Error('Account not found');
  const count=await tx.get('SELECT COUNT(*)::int AS total FROM flow_components WHERE user_id=?',[userId]);
  if(Number(count?.total)>=100)throw Error('Component library limit reached (100)');
  const id=randomUUID();
  await tx.run('INSERT INTO flow_components (id,user_id,name,definition) VALUES (?,?,?,?)',
   [id,userId,name,JSON.stringify(definition)]);
  return tx.get('SELECT id,name,definition,created_at,updated_at FROM flow_components WHERE user_id=? AND id=?',[userId,id]);
 });
}
async function rename(userId,id,input){
 if(!input||typeof input!=='object'||Array.isArray(input)||
    Object.keys(input).some(key=>key!=='name'))throw Error('Invalid rename request');
 const name=validName(input.name);
 const result=await db.get('UPDATE flow_components SET name=?,updated_at=NOW() WHERE user_id=? AND id=? RETURNING id,name,created_at,updated_at',[name,userId,id]);
 return result;
}
async function remove(userId,id){
 const result=await db.get('DELETE FROM flow_components WHERE user_id=? AND id=? RETURNING id',[userId,id]);
 return Boolean(result);
}
module.exports={init,list,get,create,rename,remove};
