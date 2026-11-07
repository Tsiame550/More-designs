'use strict';
const express=require('express');
const db=require('../lib/db');
const flow=require('../lib/flowAutomations');
const {requireAuth}=require('../middleware/auth');
const router=express.Router();
router.post('/hooks/:id/:secret',async(req,res)=>{
  try {
    const row=await db.get('SELECT * FROM flow_automations WHERE id=? AND trigger_kind=? AND enabled=TRUE',[req.params.id,'webhook']);
    if(!flow.webhookMatches(row,req.params.secret)) return res.status(404).json({error:'Webhook not found'});
    if(!req.body || typeof req.body!=='object' || Array.isArray(req.body)) return res.status(400).json({error:'JSON object required'});
    const job=await flow.enqueueRun(row,req.body);
    return res.status(202).json({job_id:job.id});
  } catch(err){ return res.status(500).json({error:'Webhook could not be queued'}); }
});
router.use(requireAuth);
router.get('/',async(req,res)=>{
  try { const rows=await db.all('SELECT * FROM flow_automations WHERE user_id=? ORDER BY created_at DESC',[req.user.id]);res.json({automations:rows.map(flow.safe)}); }
  catch {res.status(500).json({error:'Unable to load automations'});}
});
router.post('/',async(req,res)=>{
  try{const result=await flow.create(req.user.id,req.body||{});res.status(201).json(result);}
  catch(err){res.status(400).json({error:err.message});}
});
router.patch('/:id/enabled',async(req,res)=>{
  try{
    if(typeof req.body?.enabled!=='boolean')return res.status(400).json({error:'enabled must be boolean'});
    const result=await flow.setEnabled(req.params.id,req.user.id,req.body.enabled);
    if(!result)return res.status(404).json({error:'Automation not found'});
    res.json({automation:result});
  }catch{res.status(500).json({error:'Unable to update automation'});}
});
router.post('/:id/run',async(req,res)=>{
  try{
    const row=await db.get('SELECT * FROM flow_automations WHERE id=? AND user_id=?',[req.params.id,req.user.id]);
    if(!row)return res.status(404).json({error:'Automation not found'});
    if(!req.body || typeof req.body!=='object' || Array.isArray(req.body))return res.status(400).json({error:'JSON object required'});
    const job=await flow.enqueueRun(row,req.body);res.status(202).json({job_id:job.id});
  }catch{res.status(500).json({error:'Unable to queue automation'});}
});
module.exports=router;
