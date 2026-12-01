'use strict';
/* Account-scoped MORE Flow history and pinned release checkpoints.
 * Historical snapshots may include user-authored configuration values, so
 * they remain owner-only. Webhook secret hashes are never snapshotted. */
const {v4:uuid}=require('uuid');
const db=require('./db');
const revision=require('./flowRevision');
const RETAIN=30,MAX_CHECKPOINTS=10,MAX_SNAPSHOT=1024*1024;
function snapshot(row){
 return {name:String(row.name||'Untitled workflow').slice(0,120),
  definition:row.definition,trigger_kind:row.trigger_kind,
  schedule_minutes:row.schedule_minutes??null,
  schedule_rule:row.schedule_rule??null};
}
function fingerprint(row){return revision.fingerprint(snapshot(row));}
function sanitizeVersion(row,withSnapshot=false){
 const result={id:row.id,automation_id:row.automation_id,
  reason:row.reason,created_at:row.created_at,fingerprint:row.fingerprint,
  source_version_id:row.source_version_id||null,
  pinned:row.pinned===true,
  checkpoint_label:row.pinned===true?(row.checkpoint_label||null):null};
 if(withSnapshot)result.snapshot=row.snapshot;
 return result;
}
async function init(){
 await db.exec(`
 CREATE TABLE IF NOT EXISTS flow_automation_versions (
   id TEXT PRIMARY KEY,
   seq BIGINT GENERATED ALWAYS AS IDENTITY UNIQUE,
   automation_id TEXT NOT NULL REFERENCES flow_automations(id) ON DELETE CASCADE,
   user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
   snapshot JSONB NOT NULL,
   fingerprint TEXT NOT NULL,
   reason TEXT NOT NULL CHECK(reason IN ('created','saved','before_restore','restored')),
   source_version_id TEXT,
   pinned BOOLEAN NOT NULL DEFAULT FALSE,
   checkpoint_label TEXT,
   created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
 );
 CREATE INDEX IF NOT EXISTS idx_flow_versions_owner
   ON flow_automation_versions(automation_id,user_id,seq DESC);
 `);
 // Online upgrade of installations that already have the history table.
 await db.exec(`ALTER TABLE flow_automation_versions
   ADD COLUMN IF NOT EXISTS pinned BOOLEAN NOT NULL DEFAULT FALSE;
 ALTER TABLE flow_automation_versions
   ADD COLUMN IF NOT EXISTS checkpoint_label TEXT;`);
}
async function prune(tx,automationId,userId){
 // Each workflow holds at most 30 automatic versions + 10 protected versions.
 await tx.run(`DELETE FROM flow_automation_versions
  WHERE automation_id=? AND user_id=? AND pinned=FALSE AND id NOT IN (
    SELECT id FROM flow_automation_versions
    WHERE automation_id=? AND user_id=? AND pinned=FALSE
    ORDER BY seq DESC LIMIT ?)`,
  [automationId,userId,automationId,userId,RETAIN]);
}
// Caller holds the matching automation row lock inside its transaction.
async function record(tx,row,reason,{force=false,sourceVersionId=null}={}){
 const value=snapshot(row);
 if(Buffer.byteLength(JSON.stringify(value),'utf8')>MAX_SNAPSHOT)
  throw Object.assign(Error('Workflow version exceeds 1 MB'),{status:413});
 const hash=revision.fingerprint(value);
 if(!force){
  const latest=await tx.get(`
   SELECT fingerprint FROM flow_automation_versions
   WHERE automation_id=? AND user_id=?
   ORDER BY seq DESC LIMIT 1`,[row.id,row.user_id]);
  if(latest?.fingerprint===hash)return null;
 }
 const id=uuid();
 await tx.run(`INSERT INTO flow_automation_versions
  (id,automation_id,user_id,snapshot,fingerprint,reason,source_version_id)
  VALUES (?,?,?,?,?,?,?)`,
  [id,row.id,row.user_id,JSON.stringify(value),hash,reason,sourceVersionId]);
 await prune(tx,row.id,row.user_id);
 return id;
}
function validateCheckpointInput(input){
 if(!input||typeof input!=='object'||Array.isArray(input)||
   typeof input.pinned!=='boolean')return {error:'pinned must be a boolean'};
 if(!input.pinned){
  if(Object.prototype.hasOwnProperty.call(input,'label'))
   return {error:'Do not include a label when removing a checkpoint'};
  return {pinned:false,label:null};
 }
 if(typeof input.label!=='string')return {error:'Checkpoint name is required'};
 const label=input.label.trim();
 if(!label||label.length>60||/[\u0000-\u001f\u007f-\u009f]/.test(label))
  return {error:'Checkpoint name must be 1–60 characters on one line'};
 return {pinned:true,label};
}
async function setCheckpoint(userId,automationId,versionId,input){
 const desired=validateCheckpointInput(input);
 if(desired.error)return {status:400,error:desired.error};
 return db.transaction(async tx=>{
  // Single owner-scoped workflow lock serializes concurrent saves and pins.
  const owner=await tx.get(
   'SELECT id FROM flow_automations WHERE id=? AND user_id=? FOR UPDATE',
   [automationId,userId]);
  if(!owner)return {status:404,error:'Automation not found'};
  const row=await tx.get(`SELECT * FROM flow_automation_versions
   WHERE id=? AND automation_id=? AND user_id=?`,
   [versionId,automationId,userId]);
  if(!row)return {status:404,error:'Workflow version not found'};
  if(desired.pinned){
   if(!row.pinned){
    const count=await tx.get(`SELECT COUNT(*)::int AS count
     FROM flow_automation_versions
     WHERE automation_id=? AND user_id=? AND pinned=TRUE`,
     [automationId,userId]);
    if(count.count>=MAX_CHECKPOINTS)
     return {status:409,error:'Maximum of 10 checkpoints reached. Unpin one first.'};
   }
   const duplicate=await tx.get(`SELECT id FROM flow_automation_versions
    WHERE automation_id=? AND user_id=? AND pinned=TRUE
    AND lower(checkpoint_label)=lower(?) AND id<>?`,
    [automationId,userId,desired.label,versionId]);
   if(duplicate)return {status:409,error:'A checkpoint with this name already exists.'};
   await tx.run(`UPDATE flow_automation_versions SET
    pinned=TRUE,checkpoint_label=?
    WHERE id=? AND automation_id=? AND user_id=?`,
    [desired.label,versionId,automationId,userId]);
  }else if(row.pinned){
   await tx.run(`UPDATE flow_automation_versions SET
    pinned=FALSE,checkpoint_label=NULL
    WHERE id=? AND automation_id=? AND user_id=?`,
    [versionId,automationId,userId]);
   // Unpinning a sufficiently old checkpoint may immediately prune it.
   await prune(tx,automationId,userId);
  }
  const updated=await tx.get(`SELECT * FROM flow_automation_versions
   WHERE id=? AND automation_id=? AND user_id=?`,
   [versionId,automationId,userId]);
  return {status:200,version:updated?sanitizeVersion(updated):null,
   removed_from_history:!updated};
 });
}
async function list(userId,automationId){
 const owned=await db.get('SELECT * FROM flow_automations WHERE id=? AND user_id=?',
  [automationId,userId]);
 if(!owned)return null;
 const versions=await db.all(`
  SELECT id,automation_id,reason,fingerprint,created_at,source_version_id,pinned,checkpoint_label
  FROM flow_automation_versions
  WHERE automation_id=? AND user_id=? ORDER BY seq DESC LIMIT ?`,
  [automationId,userId,RETAIN+MAX_CHECKPOINTS]);
 return {current_fingerprint:fingerprint(owned),checkpoint_limit:MAX_CHECKPOINTS,
  versions:versions.map(row=>sanitizeVersion(row))};
}
async function get(userId,automationId,versionId){
 const row=await db.get(`
  SELECT v.id,v.automation_id,v.reason,v.fingerprint,v.created_at,
   v.source_version_id,v.snapshot,v.pinned,v.checkpoint_label
  FROM flow_automation_versions v
  JOIN flow_automations a ON a.id=v.automation_id AND a.user_id=v.user_id
  WHERE v.id=? AND v.automation_id=? AND v.user_id=?`,
  [versionId,automationId,userId]);
 return row?sanitizeVersion(row,true):null;
}
module.exports={init,record,list,get,setCheckpoint,validateCheckpointInput,
 snapshot,fingerprint,RETAIN,MAX_CHECKPOINTS};
