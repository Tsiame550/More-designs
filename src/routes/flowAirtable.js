'use strict';
const express=require('express');
const crypto=require('node:crypto');
const {requireAuth}=require('../middleware/auth');
const oauth=require('../lib/flowAirtableOAuth');
const router=express.Router();
const COOKIE='__Secure-more-flow-airtable-oauth';
const options={httpOnly:true,secure:true,sameSite:'lax',path:'/flow/airtable/callback'};
router.use((_req,res,next)=>{res.set({'Cache-Control':'no-store','Referrer-Policy':'no-referrer'});next();});
router.get('/callback',async(req,res)=>{
 const state=req.query.state,binding=req.cookies?.[COOKIE];
 if(typeof state!=='string'||!/^[a-f0-9]{64}$/.test(state)||typeof binding!=='string'||!/^[a-f0-9]{64}$/.test(binding)||
  !crypto.timingSafeEqual(Buffer.from(state),Buffer.from(binding)))return res.redirect('/flow.html?airtable=failed');
 res.clearCookie(COOKIE,options);
 try{
  if(req.query.error){await oauth.cancel(state);return res.redirect('/flow.html?airtable=denied');}
  await oauth.finish({code:req.query.code,state});
  return res.redirect('/flow.html?airtable=connected');
 }catch{return res.redirect('/flow.html?airtable=failed');}
});
router.use(requireAuth);
router.post('/fields',async(req,res)=>{
 try{
  const result=await require('../lib/flowAirtableTriggers').fields(req.user.id,req.body);
  return result?res.json(result):res.status(404).json({error:'Airtable connection not found'});
 }catch(err){return res.status(err.status===400?400:502).json({error:err.status===400?err.message:
  'Unable to load Airtable fields. Check connection and base access.'});}
});
router.post('/authorize',async(req,res)=>{
 try{
  const url=await oauth.begin(req.user.id,req.body||{});
  res.cookie(COOKIE,new URL(url).searchParams.get('state'),{...options,maxAge:600000});
  return res.json({url});
 }catch(err){return res.status([400,404,503].includes(err.status)?err.status:503)
  .json({error:[400,404,503].includes(err.status)?err.message:'Unable to start Airtable authorization'});}
});
module.exports=router;
