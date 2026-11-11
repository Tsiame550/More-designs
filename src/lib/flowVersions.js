'use strict';
/**
 * Saved MORE Flow versions. Snapshots are owned by the workflow's account,
 * never contain webhook secrets, and are bounded per automation.
 */
const {v4:uuid}=require('uuid');
const db=require('./db');
const revision=require('./flowRevision');
const RETAIN=30;
const MAX_SNAPSHOT=1024*1024;
function snapshot(row){
 return {
  name:String(row.name||'Untitled workflow').slice(0,120),
  definition:row.definition,
  trigger_kind:row.trigger_kind,
  schedule_minutes:row.schedule_minutes??null,
  schedule_rule:row.schedule_rule??null
 };
}
function fingerprint(row){return revision.fingerprint(snapshot(row));}
function sanitizeVersion(row,withSnapshot=false){
 const result={id:row.id,automation_id:row.automation_id,
  reason:row.reason,created_at:row.created_at,
  fingerprint:row.fingerprint,source_version_id:row.source_version_id||null};
 if(withSnapshot)result.snapshot=row.snapshot;
 return result;
}
async function init(){
 await db.exec(`
 CREATE TABLE IF NOT EXISTS flow_automation_versions (
   id TEXT PRIMARY KEY,
   automation_id TEXT NOT NULL REFERENCES flow_automations(id) ON DELETE CASCADE,
   user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
   snapshot JSONB NOT NULL,
   fingerprint TEXT NOT NULL,
   reason TEXT NOT NULL CHECK(reason IN ('created','saved','before_restore','restored')),
   source_version_id TEXT,
   created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
 );
 CREATE INDEX IF NOT EXISTS idx_flow_versions_owner
   ON flow_automation_versions(automation_id,user_id,created_at DESC,id DESC);
 `);
}
// Called INSIDE the workflow row's transaction/lock. A snapshot and the
// automation write therefore commit together or both roll back.
async function record(tx,row,reason,{force=false,sourceVersionId=null}={}){
 const value=snapshot(row);
 if(Buffer.byteLength(JSON.stringify(value),'utf8')>MAX_SNAPSHOT)
  throw Object.assign(Error('Workflow version exceeds 1 MB'),{status:413});
 const hash=revision.fingerprint(value);
 if(!force){
  const latest=await tx.get(`
   SELECT fingerprint FROM flow_automation_versions
   WHERE automation_id=? AND user_id=?
   ORDER BY created_at DESC,id DESC LIMIT 1`,[row.id,row.user_id]);
  if(latest?.fingerprint===hash)return null;
 }
 const id=uuid();
 await tx.run(`INSERT INTO flow_automation_versions
  (id,automation_id,user_id,snapshot,fingerprint,reason,source_version_id)
  VALUES (?,?,?,?,?,?,?)`,
  [id,row.id,row.user_id,JSON.stringify(value),hash,reason,sourceVersionId]);
 // Retain the most recent 30 versions, preventing unbounded history storage.
 await tx.run(`DELETE FROM flow_automation_versions
  WHERE automation_id=? AND user_id=? AND id NOT IN (
    SELECT id FROM flow_automation_versions
    WHERE automation_id=? AND user_id=?
    ORDER BY created_at DESC,id DESC LIMIT ?)`,
  [row.id,row.user_id,row.id,row.user_id,RETAIN]);
 return id;
}
async function list(userId,automationId){
 const owned=await db.get('SELECT * FROM flow_automations WHERE id=? AND user_id=?',
  [automationId,userId]);
 if(!owned)return null;
 const versions=await db.all(`
 SELECT id,automation_id,reason,fingerprint,created_at,source_version_id
 FROM flow_automation_versions
 WHERE automation_id=? AND user_id=?
 ORDER BY created_at DESC,id DESC LIMIT ?`,
 [automationId,userId,RETAIN]);
 return {current_fingerprint:fingerprint(owned),
  versions:versions.map(row=>sanitizeVersion(row))};
}
async function get(userId,automationId,versionId){
 const row=await db.get(`
 SELECT v.id,v.automation_id,v.reason,v.fingerprint,v.created_at,
 v.source_version_id,v.snapshot
 FROM flow_automation_versions v
 JOIN flow_automations a ON a.id=v.automation_id AND a.user_id=v.user_id
 WHERE v.id=? AND v.automation_id=? AND v.user_id=?`,
 [versionId,automationId,userId]);
 return row?sanitizeVersion(row,true):null;
}
module.exports={init,record,list,get,snapshot,fingerprint,RETAIN};
