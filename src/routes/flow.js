'use strict';
const express=require('express');
const db=require('../lib/db');
const flow=require('../lib/flowAutomations');
const flowVersions=require('../lib/flowVersions');
const flowUsage=require('../lib/flowUsage');
const flowReadiness=require('../lib/flowReadiness');
const flowSafeErrors=require('../lib/flowSafeErrors');
const workerHealth=require('../lib/flowWorkerHealth');
const flowMetrics=require('../lib/flowMetrics');
const flowAlerts=require('../lib/flowAlerts');
const flowAlertNotifications=require('../lib/flowAlertNotifications');
const apiCredentials=require('../lib/flowApiCredentials');
const connectionCheck=require('../lib/flowConnectionCheck');
const destinationList=require('../lib/flowDestinationList');
const {requireAuth}=require('../middleware/auth');
const router=express.Router();
router.post('/hooks/:id/:secret',async(req,res)=>{
  try {
    const row=await db.get('SELECT * FROM flow_automations WHERE id=? AND trigger_kind=? AND enabled=TRUE',[req.params.id,'webhook']);
    if(!flow.webhookMatches(row,req.params.secret)) return res.status(404).json({error:'Webhook not found'});
    if(!req.body || typeof req.body!=='object' || Array.isArray(req.body)) return res.status(400).json({error:'JSON object required'});
    const delivery=await flow.enqueueWebhook(
      row,req.body,req.get('Idempotency-Key') || null
    );
    return res.status(202).json(delivery);
  } catch(err){
    if (err.status === 429) res.set('Retry-After', String(err.retryAfter || 60));
    const clientError = err.status === 400 || err.status === 429;
    return res.status(clientError ? err.status : 500)
      .json({error:clientError ? err.message : 'Webhook could not be queued'});
  }
});
router.use(requireAuth);
// Account-wide inbox never invokes provider APIs or notification delivery.
router.get('/operations',async(req,res)=>{res.set('Cache-Control','no-store');try{res.json(await require('../lib/flowOperations').list(req.user.id,req.query));}
 catch(error){const status=[400,404].includes(error.status)?error.status:500;res.status(status).json({error:status===500?'Unable to load operations inbox':error.message});}});
router.get('/operations/:incidentId',async(req,res)=>{res.set('Cache-Control','no-store');try{res.json(await require('../lib/flowOperations').detail(req.user.id,req.params.incidentId));}
 catch(error){res.status(error.status===404?404:500).json({error:error.status===404?'Incident not found':'Unable to load incident history'});}});
router.post('/operations/:incidentId/action',async(req,res)=>{res.set('Cache-Control','no-store');try{res.json(await require('../lib/flowOperations').act(req.user.id,req.params.incidentId,req.body));}
 catch(error){const status=[400,404,409].includes(error.status)?error.status:500;res.status(status).json({error:status===500?'Unable to update incident':error.message});}});
// Saved reusable components are private and cannot execute workflows.
const componentLibrary=require('../lib/flowComponentLibrary');
router.get('/components',async(req,res)=>{
 try{return res.json({components:await componentLibrary.list(req.user.id)});}
 catch{return res.status(500).json({error:'Unable to list components'});}
});
router.post('/components',async(req,res)=>{
 try{return res.status(201).json({component:await componentLibrary.create(req.user.id,req.body)});}
 catch(error){return res.status(400).json({error:error.message});}
});
router.get('/components/:componentId',async(req,res)=>{
 try{const component=await componentLibrary.get(req.user.id,req.params.componentId);
 return component?res.json({component}):res.status(404).json({error:'Component not found'});}
 catch{return res.status(500).json({error:'Unable to load component'});}
});
router.patch('/components/:componentId',async(req,res)=>{
 try{const component=await componentLibrary.rename(req.user.id,req.params.componentId,req.body);
 return component?res.json({component}):res.status(404).json({error:'Component not found'});}
 catch(error){return res.status(400).json({error:error.message});}
});
router.delete('/components/:componentId',async(req,res)=>{
 try{const removed=await componentLibrary.remove(req.user.id,req.params.componentId);
 return removed?res.json({deleted:true}):res.status(404).json({error:'Component not found'});}
 catch{return res.status(500).json({error:'Unable to delete component'});}
});
// Manage named encrypted API connections. Never return the credential value.
router.get('/credentials',async(req,res)=>{
  try{return res.json({credentials:await apiCredentials.list(req.user.id)});}
  catch{return res.status(500).json({error:'Unable to list API connections'});}
});
router.post('/credentials/:credentialId/destinations',async(req,res)=>{
  try{
    const result=await destinationList.list(req.user.id,req.params.credentialId,req.body||{});
    if(!result)return res.status(404).json({error:'Connection not found'});
    res.json(result);
  }catch(error){res.status(error.status===400?400:502).json({error:error.status===400?error.message:'Unable to list destinations. Check service access or enter an ID manually.'});}
});
router.post('/credentials/:credentialId/destination-check',async(req,res)=>{
  try{
    const result=await connectionCheck.checkDestination(req.user.id,req.params.credentialId,req.body||{});
    if(!result)return res.status(404).json({error:'Connection not found'});
    res.json(result);
  }catch(_){res.status(500).json({error:'Unable to check destination'});}
});
router.post('/credentials/:credentialId/check',async(req,res)=>{
  try{
    const result=await connectionCheck.check(req.user.id,req.params.credentialId);
    if(!result)return res.status(404).json({error:'Connection not found'});
    res.json(result);
  }catch(_){res.status(500).json({error:'Unable to check connection'});}
});
router.post('/credentials',async(req,res)=>{
  try{
    const item=await apiCredentials.create(req.user.id,req.body||{});
    return res.status(201).json({credential:item});
  }catch(err){
    const clientError=/hostname|credential|token|name|HTTPS|allowlisted|invalid/i.test(err.message);
    return res.status(clientError?400:500).json({error:clientError?err.message:'Unable to save API connection'});
  }
});
router.delete('/credentials/:credentialId',async(req,res)=>{
  try{
    const removed=await apiCredentials.remove(req.user.id,req.params.credentialId);
    return removed?res.json({deleted:true}):res.status(404).json({error:'Connection not found'});
  }catch{return res.status(500).json({error:'Unable to delete API connection'});}
});
// All-cloud-run metering is read-only and restricted to the signed-in owner.
router.get('/usage',async(req,res)=>{
  try{
    const result=await flowUsage.summary(req.user.id,req.query.month);
    return result?res.json({usage:result}):
      res.status(404).json({error:'Account not found'});
  }catch(error){
    return res.status(error.status===400?400:500).json({
      error:error.status===400?error.message:'Unable to load cloud-run usage'
    });
  }
});
// Explicit user action: provider probes are read-only, bounded and owner-scoped.
router.post('/:id/readiness',async(req,res)=>{
 try{
  const readiness=await flowReadiness.inspect(req.user.id,req.params.id);
  if(!readiness)return res.status(404).json({error:'Workflow not found'});
  res.json({readiness});
 }catch(_){res.status(500).json({error:'Readiness checks could not finish. Try again.'});}
});
router.get('/',async(req,res)=>{
  try { const rows=await db.all('SELECT * FROM flow_automations WHERE user_id=? ORDER BY created_at DESC',[req.user.id]);res.json({automations:rows.map(flow.safe)}); }
  catch {res.status(500).json({error:'Unable to load automations'});}
});
router.post('/',async(req,res)=>{
  try{const result=await flow.create(req.user.id,req.body||{});res.status(201).json(result);}
  catch(err){res.status(400).json({error:err.message});}
});
// Forking is owner-scoped, creates no jobs and always pauses the new automation.
router.post('/:id/forks',async(req,res)=>{
 try{
  const result=await flow.fork(req.params.id,req.user.id,req.body);
  if(result.status!==201&&result.status!==200)
   return res.status(result.status).json({error:result.error});
  return res.status(result.status).json({
   replayed:result.replayed===true,automation:result.automation,source_automation_id:result.source_automation_id,
   source_version_id:result.source_version_id,
   ...(result.webhook_secret?{webhook_secret:result.webhook_secret}:{})
  });
 }catch(err){
  if(err.status===413)return res.status(413).json({error:'Workflow snapshot exceeds 1 MB'});
  const invalid=/^(Invalid trigger|Schedule interval|Workflow |Unknown node|Duplicate node|Invalid node|Trigger |Connection |Only conditions|A node|Non-condition)/.test(err.message||'');
  return res.status(invalid?422:500).json({error:invalid?
   'Published workflow is not valid for forking':'Unable to fork published workflow'});
 }
});

// Inspect an automation's direct forks without exposing definitions or secrets.
router.get('/:id/forks',async(req,res)=>{
 try{
  const family=await flow.forkFamily(req.user.id,req.params.id);
  return family?res.json(family):res.status(404).json({error:'Workflow not found'});
 }catch(_){return res.status(500).json({error:'Unable to load fork history'});}
});

// Published workflow snapshots. All reads and restores require the signed-in
// owner and never expose webhook secret hashes or historical credentials.
router.get('/:id/versions',async(req,res)=>{
  try{
    const result=await flowVersions.list(req.user.id,req.params.id);
    return result?res.json(result):res.status(404).json({error:'Automation not found'});
  }catch(_){return res.status(500).json({error:'Unable to load workflow versions'});}
});
router.get('/:id/versions/:versionId',async(req,res)=>{
  try{
    const version=await flowVersions.get(req.user.id,req.params.id,req.params.versionId);
    return version?res.json({version}):res.status(404).json({error:'Workflow version not found'});
  }catch(_){return res.status(500).json({error:'Unable to load workflow version'});}
});
// Account-owned named checkpoints; this endpoint never executes the workflow.
router.patch('/:id/versions/:versionId/checkpoint',async(req,res)=>{
 try {
  const result=await flowVersions.setCheckpoint(req.user.id,req.params.id,
   req.params.versionId,req.body);
  if(result.status!==200)return res.status(result.status).json({error:result.error});
  return res.json({version:result.version,
   removed_from_history:result.removed_from_history});
 }catch(_){return res.status(500).json({error:'Unable to update checkpoint'});}
});
router.post('/:id/versions/:versionId/restore',async(req,res)=>{
  try{
    const result=await flow.restoreVersion(req.params.id,req.user.id,
      req.params.versionId,req.body?.expected_fingerprint);
    if(result.status!==200)
      return res.status(result.status).json({error:result.error});
    return res.json({automation:result.automation,
      restored_version_id:result.restored_version_id,
      already_current:result.already_current===true,
      ...(result.webhook_secret?{webhook_secret:result.webhook_secret}:{})});
  }catch(error){
    if(error.status===413)return res.status(413).json({error:error.message});
    return res.status(500).json({error:'Unable to restore workflow version.'});
  }
});
router.put('/:id',async(req,res)=>{
  try{
    const automation=await flow.update(req.params.id,req.user.id,req.body||{});
    if(!automation)return res.status(404).json({error:'Automation not found'});
    res.json({automation});
  }catch(err){res.status(400).json({error:err.message});}
});
// Aggregated metrics exclude raw job inputs, outputs and error strings.
// Operational alerts are read-only and always scoped to the signed-in owner.
// Alert preferences and history are owner-scoped; email is opt-in.
router.get('/:id/alert-preferences',async(req,res)=>{
  try {
    const result=await flowAlertNotifications.preferences(req.user.id,req.params.id);
    return result?res.json(result):res.status(404).json({error:'Automation not found'});
  }catch(_){return res.status(500).json({error:'Unable to load alert preferences'});}
});
router.put('/:id/alert-preferences',async(req,res)=>{
  if(typeof req.body?.email_enabled!=='boolean')
    return res.status(400).json({error:'email_enabled must be boolean'});
  try {
    const result=await flowAlertNotifications.setPreferences(
      req.user.id,req.params.id,req.body.email_enabled);
    return result?res.json(result):res.status(404).json({error:'Automation not found'});
  }catch(err){
    if(err.status===400)return res.status(400).json({error:err.message});
    return res.status(500).json({error:'Unable to update alert preferences'});
  }
});
router.get('/:id/alert-history',async(req,res)=>{
  try {
    const result=await flowAlertNotifications.history(req.user.id,req.params.id);
    return result?res.json(result):res.status(404).json({error:'Automation not found'});
  }catch(_){return res.status(500).json({error:'Unable to load alert history'});}
});
router.get('/:id/alerts',async(req,res)=>{
  try {
    const data=await flowAlerts.alerts(req.user.id,req.params.id);
    return data?res.json(data):res.status(404).json({error:'Automation not found'});
  }catch(err){
    return res.status(500).json({error:'Unable to load automation alerts'});
  }
});
router.get('/:id/metrics',async(req,res)=>{
  try {
    const data=await flowMetrics.metrics(req.user.id,req.params.id,req.query.days || 7);
    if(!data)return res.status(404).json({error:'Automation not found'});
    return res.json(data);
  }catch(err){
    if(err.status===400)return res.status(400).json({error:err.message});
    return res.status(500).json({error:'Unable to load automation metrics'});
  }
});
// Owner-scoped bulk intake accepts explicitly paginated JSON; never arbitrary fetch URLs.
for(const [suffix,operation] of [
 ['/bulk',req=>require('../lib/flowBulk').create(req.user.id,req.params.id,req.body)],
 ['/bulk/:batchId/pages',req=>require('../lib/flowBulk').append(req.user.id,req.params.id,req.params.batchId,req.body)],
 ['/bulk/:batchId/source-control',req=>require('../lib/flowBulkSources').control(req.user.id,req.params.id,req.params.batchId,req.body?.action)],
 ['/bulk/:batchId/control',req=>require('../lib/flowBulk').control(req.user.id,req.params.id,req.params.batchId,req.body?.action,req.body?.acknowledge)]
])router.post('/:id'+suffix,async(req,res)=>{try{res.status(202).json(await operation(req));}catch(error){
 const status=[400,404,409,410,429].includes(error.status)?error.status:500;
 if(status===429)res.set('Retry-After','60');res.status(status).json({error:status===500?'Unable to update bulk run':error.message});
}});
router.get('/:id/bulk',async(req,res)=>{try{res.json(await require('../lib/flowBulk').list(req.user.id,req.params.id));}
 catch(error){res.status(error.status===404?404:500).json({error:error.status===404?'Automation not found':'Unable to load bulk runs'});}});
router.get('/:id/pauses',async(req,res)=>{res.set('Cache-Control','no-store');try{res.json(await require('../lib/flowPauses').list(req.user.id,req.params.id));}
 catch(error){res.status(error.status===404?404:500).json({error:error.status===404?'Automation not found':'Unable to load approvals and waits'});}});
router.get('/:id/pauses/:pauseId/review',async(req,res)=>{res.set('Cache-Control','no-store');try{res.json(await require('../lib/flowPauses').review(req.user.id,req.params.id,req.params.pauseId));}
 catch(error){const status=[404,409].includes(error.status)?error.status:500;res.status(status).json({error:status===500?'Unable to load review details':error.message});}});
router.post('/:id/pauses/:pauseId/resolve',async(req,res)=>{res.set('Cache-Control','no-store');try{res.json(await require('../lib/flowPauses').resolve(req.user.id,req.params.id,req.params.pauseId,req.body?.action));}
 catch(error){const status=[400,404,409].includes(error.status)?error.status:500;res.status(status).json({error:status===500?'Unable to update pause':error.message});}});
router.get('/:id/runs/:runId/recovery',async(req,res)=>{res.set('Cache-Control','no-store');try{res.json(await require('../lib/flowRecovery').inspect(req.user.id,req.params.id,req.params.runId));}
 catch(error){res.status(error.status===404?404:500).json({error:error.status===404?'Execution not found':'Unable to load recovery checkpoint'});}});
router.post('/:id/runs/:runId/recovery',async(req,res)=>{res.set('Cache-Control','no-store');try{res.status(202).json(await require('../lib/flowRecovery').act(req.user.id,req.params.id,req.params.runId,req.body));}
 catch(error){const status=[400,404,409,410,429].includes(error.status)?error.status:500;if(status===429)res.set('Retry-After','60');res.status(status).json({error:status===500?'Unable to recover execution':error.message});}});
router.get('/:id/runs',async(req,res)=>{
  try {
    const owned=await db.get('SELECT id FROM flow_automations WHERE id=? AND user_id=?',[req.params.id,req.user.id]);
    if(!owned)return res.status(404).json({error:'Automation not found'});
    const rows=await db.all(`SELECT id,status,error,result,created_at,finished_at,
      payload::jsonb->>'retryOf' AS retry_of FROM jobs
      WHERE user_id=? AND type='flow.run' AND payload::jsonb->>'automationId'=?
      ORDER BY created_at DESC LIMIT 100`,[req.user.id,req.params.id]);
    // Project legacy records through an allowlist. Older successful runs
    // may contain raw payloads; none of those values should reach clients.
    res.json({runs:rows.map(r=>{
      let raw=null;
      try{raw=r.result?(typeof r.result==='string'?JSON.parse(r.result):r.result):null;}catch(_){}
      return {id:r.id,status:r.status,
        // Only the server-created source job identifier is public metadata.
        // Never return payload or arbitrary retry fields from legacy jobs.
        retry_of:typeof r.retry_of==='string' &&
          /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(r.retry_of)
          ? r.retry_of : null,
        error:r.error?flowSafeErrors.genericError(r.error):null,
        result:flowSafeErrors.safeRunResult(raw),
        created_at:r.created_at,finished_at:r.finished_at};
    })});
  }catch(err){res.status(500).json({error:'Unable to load execution history'});}
});
// Explicit retry of a previously failed run. The server reuses the original input
// and validates ownership, rather than trusting a browser-provided payload.
// Worker status and job counts are scoped to this user's saved automation.
router.get('/:id/health',async(req,res)=>{
  try {
    const result=await workerHealth.health(req.user.id,req.params.id);
    if(!result)return res.status(404).json({error:'Automation not found'});
    return res.json(result);
  }catch(err){return res.status(500).json({error:'Unable to load worker health'});}
});
router.post('/:id/runs/:runId/retry',async(req,res)=>{
  try {
    const response=await flow.retryFailed(req.params.id,req.user.id,req.params.runId);
    return res.status(response.status).json(
      response.job_id ? {job_id:response.job_id} : {error:response.error}
    );
  }catch(err){
    if (err.status === 429) {
      res.set('Retry-After', String(err.retryAfter || 60));
      return res.status(429).json({error:err.message});
    }
    return res.status(500).json({error:'Unable to retry execution'});
  }
});
router.patch('/:id/enabled',async(req,res)=>{
  try{
    if(typeof req.body?.enabled!=='boolean')return res.status(400).json({error:'enabled must be boolean'});
    const result=await flow.setEnabled(req.params.id,req.user.id,req.body.enabled);
    if(!result)return res.status(404).json({error:'Automation not found'});
    res.json({automation:result});
  }catch(err){const known=[400,409].includes(err.status);res.status(known?err.status:500).json({error:known?err.message:'Unable to update automation'});}
});
router.get('/:id/trigger-status',async(req,res)=>{
 try{
  const result=await require('../lib/flowAirtableTriggers').status(req.user.id,req.params.id);
  return result?res.json({trigger:result}):res.status(404).json({error:'Automation not found'});
 }catch{return res.status(500).json({error:'Unable to load trigger health'});}
});
router.post('/:id/run',async(req,res)=>{
  try{
    const row=await db.get('SELECT * FROM flow_automations WHERE id=? AND user_id=?',[req.params.id,req.user.id]);
    if(!row)return res.status(404).json({error:'Automation not found'});
    if(!req.body || typeof req.body!=='object' || Array.isArray(req.body))return res.status(400).json({error:'JSON object required'});
    const job=await flow.enqueueRun(row,req.body);res.status(202).json({job_id:job.id});
  }catch(err){
    if (err.status === 429) {
      res.set('Retry-After', String(err.retryAfter || 60));
      return res.status(429).json({error:err.message});
    }
    res.status(500).json({error:'Unable to queue automation'});
  }
});
module.exports=router;
