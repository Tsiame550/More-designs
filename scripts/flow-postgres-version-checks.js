'use strict';
/** Real PostgreSQL version snapshots in the disposable test DB only. */
const assert=require('node:assert/strict');
module.exports=async function checkFlowVersions({flow}){
 const versions=require('../src/lib/flowVersions');
 const simple={name:'Initial',nodes:[{id:'t',type:'trigger',config:{}}],edges:[]};
 const changed={name:'Revised',nodes:[
  {id:'t',type:'trigger',config:{}},
  {id:'msg',type:'log',config:{message:'Synthetic example'}}
 ],edges:[{from:'t',to:'msg'}]};
 const created=await flow.create('test-owner-a',{
  name:'Version regression',definition:simple,trigger_kind:'manual'
 });
 const id=created.automation.id;
 let history=await versions.list('test-owner-a',id);
 assert.equal(history.versions.length,1);
 assert.equal(history.versions[0].reason,'created');
 const originalId=history.versions[0].id;
 assert.equal(await versions.list('test-owner-b',id),null);
 assert.equal(await versions.get('test-owner-b',id,originalId),null);
 await flow.setEnabled(id,'test-owner-a',true);
 const noop=await flow.update(id,'test-owner-a',{
  name:'Version regression',definition:simple,trigger_kind:'manual'
 });
 assert.equal(noop.enabled,true,'No-op saves must not pause automations');
 assert.equal((await versions.list('test-owner-a',id)).versions.length,1);
 const edited=await flow.update(id,'test-owner-a',{
  name:'Version regression',definition:changed,trigger_kind:'manual'
 });
 assert.equal(edited.enabled,false);
 history=await versions.list('test-owner-a',id);
 assert.equal(history.versions.length,2);
 assert.equal(history.versions[0].reason,'saved');
 const savedId=history.versions[0].id;
 const detail=await versions.get('test-owner-a',id,originalId);
 assert.deepEqual(detail.snapshot.definition,simple);
 assert(!JSON.stringify(detail.snapshot).includes('webhook_secret_hash'));
 assert.equal((await flow.restoreVersion(id,'test-owner-b',originalId,
  history.current_fingerprint)).status,404);
 assert.equal((await flow.restoreVersion(id,'test-owner-a',originalId,
  '0'.repeat(64))).status,409);
 assert.equal((await flow.restoreVersion(id,'test-owner-a','not-found',
  history.current_fingerprint)).status,404);
 const restored=await flow.restoreVersion(id,'test-owner-a',originalId,
  history.current_fingerprint);
 assert.equal(restored.status,200);
 assert.equal(restored.automation.enabled,false);
 assert.deepEqual(restored.automation.definition,simple);
 const afterRestore=await versions.list('test-owner-a',id);
 assert.equal(afterRestore.versions.length,4);
 assert.equal(afterRestore.versions[0].reason,'restored');
 assert.equal(afterRestore.versions[1].reason,'before_restore');
 const recovered=await flow.restoreVersion(id,'test-owner-a',savedId,
  afterRestore.current_fingerprint);
 assert.equal(recovered.status,200);
 assert.deepEqual(recovered.automation.definition,changed);
 const afterRecovery=await versions.list('test-owner-a',id);
 assert.equal((await flow.restoreVersion(id,'test-owner-a',savedId,
  afterRecovery.current_fingerprint)).already_current,true);
 assert.equal((await versions.list('test-owner-a',id)).versions.length,6);
 assert.equal((await versions.setCheckpoint('test-owner-b',id,originalId,
  {pinned:true,label:'Private'})).status,404);
 assert.equal((await versions.setCheckpoint('test-owner-a',id,'missing',
  {pinned:true,label:'Unknown'})).status,404);
 assert.equal((await versions.setCheckpoint('test-owner-a',id,originalId,
  {pinned:true,label:'Before release'})).status,200);
 assert.equal((await versions.get('test-owner-a',id,originalId)).checkpoint_label,'Before release');
 assert.equal((await versions.setCheckpoint('test-owner-a',id,savedId,
  {pinned:true,label:'before release'})).status,409);
 assert.equal((await versions.setCheckpoint('test-owner-a',id,originalId,
  {pinned:true,label:'Before review'})).status,200);
 assert.equal((await versions.setCheckpoint('test-owner-a',id,originalId,
  {pinned:false})).status,200);

 const hook=await flow.create('test-owner-a',{
  name:'Webhook history',definition:simple,trigger_kind:'webhook'
 });
 const hookId=hook.automation.id;
 const hookVersion=(await versions.list('test-owner-a',hookId)).versions[0].id;
 const historical=(await versions.get('test-owner-a',hookId,hookVersion)).snapshot;
 assert.equal('webhook_secret_hash' in historical,false);
 await flow.update(hookId,'test-owner-a',{
  name:'Changed trigger',definition:simple,trigger_kind:'manual'
 });
 const renewed=await flow.restoreVersion(hookId,'test-owner-a',hookVersion,
  (await versions.list('test-owner-a',hookId)).current_fingerprint);
 assert.equal(renewed.status,200);
 assert.match(renewed.webhook_secret,/^[a-f0-9]{64}$/);
 assert.notEqual(renewed.webhook_secret,hook.webhook_secret);
 assert.equal(renewed.automation.trigger_kind,'webhook');
 assert.equal(renewed.automation.enabled,false);
 // A workflow saved before the history feature existed must preserve its
 // currently published definition on its first post-upgrade edit.
 const db=require('../src/lib/db');
 const uuid=require('uuid').v4;
 const oldId=uuid();
 await db.run(`INSERT INTO flow_automations
   (id,user_id,name,definition,trigger_kind,enabled)
   VALUES (?,?,?,?,'manual',FALSE)`,
   [oldId,'test-owner-a','Pre-history example',JSON.stringify(simple)]);
 assert.equal((await versions.list('test-owner-a',oldId)).versions.length,0);
 await flow.update(oldId,'test-owner-a',{
  name:'Pre-history example',definition:simple,trigger_kind:'manual'
 });
 assert.equal((await versions.list('test-owner-a',oldId)).versions.length,1);
 await flow.update(oldId,'test-owner-a',{
   name:'Post-upgrade edit',definition:changed,trigger_kind:'manual'
 });
 const upgraded=await versions.list('test-owner-a',oldId);
 assert.equal(upgraded.versions.length,2);
 const oldest=await versions.get('test-owner-a',oldId,upgraded.versions[1].id);
 assert.equal(oldest.snapshot.name,'Pre-history example');
 assert.deepEqual(oldest.snapshot.definition,simple);
 // Bounded history: old snapshots are pruned only for this automation.
 const cappedFlow=await flow.create('test-owner-a',{
  name:'Version limit 0',definition:simple,trigger_kind:'manual'
 });
 for(let i=1;i<=33;i++){
  await flow.update(cappedFlow.automation.id,'test-owner-a',{
   name:'Version limit '+i,definition:simple,trigger_kind:'manual'
  });
 }
 const retained=await versions.list('test-owner-a',cappedFlow.automation.id);
 assert.equal(retained.versions.length,30);
 const checkpointId=retained.versions[29].id;
 assert.equal((await versions.setCheckpoint('test-owner-a',cappedFlow.automation.id,
  checkpointId,{pinned:true,label:'Before revision'})).status,200);
 for(let i=34;i<=68;i++){
  await flow.update(cappedFlow.automation.id,'test-owner-a',{
   name:'Version limit '+i,definition:simple,trigger_kind:'manual'
  });
 }
 const historyWithCheckpoint=await versions.list('test-owner-a',cappedFlow.automation.id);
 assert.equal(historyWithCheckpoint.versions.length,31);
 assert.equal(historyWithCheckpoint.versions.find(x=>x.id===checkpointId).pinned,true);
 assert.equal((await versions.get('test-owner-a',cappedFlow.automation.id,
  checkpointId)).checkpoint_label,'Before revision');
 assert.equal((await versions.setCheckpoint('test-owner-a',cappedFlow.automation.id,
  checkpointId,{pinned:false})).removed_from_history,true);
 assert.equal(await versions.get('test-owner-a',cappedFlow.automation.id,checkpointId),null);
 assert.equal((await versions.list('test-owner-a',cappedFlow.automation.id)).versions.length,30);
 assert.equal(retained.versions[0].reason,'saved');
 assert.equal((await versions.list('test-owner-a',cappedFlow.automation.id)).current_fingerprint,
  versions.fingerprint(await require('../src/lib/db').get(
   'SELECT * FROM flow_automations WHERE id=?',[cappedFlow.automation.id])));
 // Concurrent pinning must not allow more than 10 protected versions.
 const quotaFlow=await flow.create('test-owner-a',{
  name:'Checkpoint quota 0',definition:simple,trigger_kind:'manual'
 });
 for(let i=1;i<=10;i++){
  await flow.update(quotaFlow.automation.id,'test-owner-a',{
   name:'Checkpoint quota '+i,definition:simple,trigger_kind:'manual'
  });
 }
 const quotaRows=(await versions.list('test-owner-a',quotaFlow.automation.id)).versions;
 assert.equal(quotaRows.length,11);
 const races=await Promise.all(quotaRows.map((row,i)=>
  versions.setCheckpoint('test-owner-a',quotaFlow.automation.id,row.id,
   {pinned:true,label:'Milestone '+i})));
 assert.equal(races.filter(x=>x.status===200).length,10);
 assert.equal(races.filter(x=>x.status===409).length,1);
 assert.equal((await versions.list('test-owner-a',quotaFlow.automation.id))
  .versions.filter(x=>x.pinned).length,10);
 console.log('Real PostgreSQL: owner-scoped Flow versions and recoverable restores passed');
};
