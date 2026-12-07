'use strict';
const express = require('express');
const { requireAuth, blockImpersonateWrites } = require('../middleware/auth');
const rateLimits = require('../lib/rateLimitStore');
const service = require('../lib/webworksAssistant');
const timing = require('../../js/webworks-assistant-timing');
const router = express.Router();
router.use(requireAuth, blockImpersonateWrites);
function failureResponse(error, stage, controller,workTrace) {
  const timedOut=controller.signal.aborted;
  if(error.stage==='image-search')stage='image-search';
  const retryable=timedOut || error.retryable===true || ['ECONNRESET','ETIMEDOUT','UND_ERR_SOCKET','UND_ERR_CONNECT_TIMEOUT'].includes(error.cause?.code);
  const message=timedOut ? stage==='review'?'The draft review took too long. Your design is unchanged.':'The request exceeded its combined model and image-search deadline. Your design is unchanged.' : error.status ? error.message : stage==='review'?'The draft could not be checked. Your design is unchanged.':'AI is temporarily unavailable. Your design is unchanged.';
  return {status:timedOut?504:error.status || 502,body:{error:message,stage,retryable,...(workTrace?{workTrace}:{}),...(error.photoSources?{photoSources:error.photoSources}:{}),...(error.imageRecovery?{imageRecovery:error.imageRecovery}:{}),...(['ASSET_CATALOG_EXPIRED','AI_STAGE_TIMEOUT','AI_MODEL_IDLE_TIMEOUT','IMAGE_DRAFT_EXPIRED'].includes(error.code)?{code:error.code}:{}),...(Number.isFinite(error.retryAfterSeconds)?{retryAfterSeconds:error.retryAfterSeconds}:{})}};
}
router.get('/status', (_req, res) => {
  const cfg = service.config();
  res.json({ connected: !!((cfg.token || cfg.ollama) && cfg.model),vision:cfg.vision, ...(cfg.ollama ? { localModel: true } : {}) });
});
router.post('/messages', async (req, res) => {
  const body = req.body || {};
  if(body.assetCatalog!==undefined && (!Array.isArray(body.assetCatalog) || JSON.stringify(body.assetCatalog).length>80000))return res.status(400).json({error:'The image catalog is too large. Search again with fewer images.'});
  if (typeof body.message !== 'string' || !body.message.trim() || body.message.length > 6000 || !body.context || !body.context.scope || !['create', 'edit', 'review', 'ask'].includes(body.context.scope.task) || !Array.isArray(body.context.scope.ids) || body.context.scope.ids.length > 120 || body.context.scope.ids.some(id => typeof id !== 'string') || typeof body.context.scope.replace !== 'boolean' || !Array.isArray(body.history) || body.history.length > 16 || body.history.some(m => !m || !['user', 'assistant'].includes(m.role) || typeof m.content !== 'string' || m.content.length > 8000) || JSON.stringify(body.context).length > 180000) return res.status(400).json({ error: 'The request is too large or incomplete. Try a smaller scope.' });
  if(body.revisionFeedback!==undefined && (!body.revisionFeedback || typeof body.revisionFeedback!=='object' || JSON.stringify(body.revisionFeedback).length>124000))return res.status(400).json({error:'The draft refinement feedback is too large or incomplete.'});
  if(body.imageRecovery!==undefined && (!body.imageRecovery || typeof body.imageRecovery!=='object' || JSON.stringify(body.imageRecovery).length>222000 || body.revisionFeedback!==undefined))return res.status(400).json({error:'The saved image draft is too large or incomplete.'});
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), (service.config().ollama ? timing.ollama : timing).request);
  let workTrace;
  const cancel = () => { if (!res.writableEnded) controller.abort(); };
  res.on('close', cancel);
  try {
    const rate = await rateLimits.consume('webworks-assistant:' + req.user.id, 40, 3600000);
    if (!rate.ok) { res.set('Retry-After', String(rate.retryAfterSeconds || 60)); return res.status(429).json({ error: 'You have reached the hourly AI request limit. Please try again later.',stage:'generation',retryable:false }); }
    const reply = await service.complete(body, controller.signal,{userId:req.user.id,onProgress:progress=>{workTrace=progress;}});
    res.json(reply);
  } catch (error) {
    if (!res.destroyed) {
      const failure=failureResponse(error,'generation',controller,workTrace);
      if (failure.body.retryAfterSeconds) res.set('Retry-After',String(failure.body.retryAfterSeconds));
      res.status(failure.status).json(failure.body);
    }
  } finally { clearTimeout(timer); res.off('close', cancel); }
});
router.post('/review', async (req,res)=>{
  const body=req.body || {}, context=body.context;
  const sized=(value,max)=>value && typeof value==='object' && JSON.stringify(value).length<=max;
  if (typeof body.message!=='string' || !body.message.trim() || body.message.length>6000 || !sized(context,180000) || !context.scope || !['create','edit'].includes(context.scope.task) || !Array.isArray(context.scope.ids) || context.scope.ids.length>120 || context.scope.ids.some(id=>typeof id!=='string') || typeof context.scope.replace!=='boolean' || !Array.isArray(body.history) || body.history.length>16 || body.history.some(item=>!item || !['user','assistant'].includes(item.role) || typeof item.content!=='string' || item.content.length>8000) || !sized(body.afterContext,180000) || body.afterContext.page?.id!==context.page?.id || !sized(body.proposal,120000) || !sized(body.analysis,140000) || !Array.isArray(body.analysis.changes) || body.analysis.changes.length>240 || !Array.isArray(body.analysis.issues) || body.analysis.issues.length>32) return res.status(400).json({error:'The draft review is too large or incomplete. Try a smaller scope.'});
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),(service.config().ollama ? timing.ollama : timing).review);
  const cancel=()=>{if(!res.writableEnded)controller.abort();}; res.on('close',cancel);
  try {
    const rate=await rateLimits.consume('webworks-assistant-review:'+req.user.id,80,3600000);
    if (!rate.ok) {res.set('Retry-After',String(rate.retryAfterSeconds || 60));return res.status(429).json({error:'You have reached the hourly AI review limit. Please try again later.',stage:'review',retryable:true,retryAfterSeconds:rate.retryAfterSeconds || 60});}
    res.json(await service.review(body,controller.signal,{userId:req.user.id}));
  } catch(error) {
    if(!res.destroyed) {
      const failure=failureResponse(error,'review',controller);
      if (failure.body.retryAfterSeconds) res.set('Retry-After',String(failure.body.retryAfterSeconds));
      res.status(failure.status).json(failure.body);
    }
  } finally {clearTimeout(timer);res.off('close',cancel);}
});

module.exports = router;
