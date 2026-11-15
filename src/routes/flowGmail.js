'use strict';
const express=require('express'),crypto=require('crypto'),{requireAuth}=require('../middleware/auth'),gmail=require('../lib/flowGmail');
function landing(state){let base='';try{const url=new URL(process.env.MORE_GOOGLE_RETURN_ORIGIN);if(url.protocol==='https:'&&url.href===url.origin+'/')base=url.origin;}catch{}return base+'/automations.html?gmail='+state;}
const router=express.Router(),COOKIE='__Secure-more-flow-gmail',options={httpOnly:true,secure:true,sameSite:'lax',path:'/flow/gmail/callback'};
router.use((_req,res,next)=>{res.set({'Cache-Control':'no-store','Referrer-Policy':'no-referrer'});next();});
router.get('/callback',async(req,res)=>{
 const state=req.query.state,binding=req.cookies?.[COOKIE];if(typeof state!=='string'||!/^[a-f0-9]{64}$/.test(state)||typeof binding!=='string'||!/^[a-f0-9]{64}$/.test(binding)||!crypto.timingSafeEqual(Buffer.from(state),Buffer.from(binding)))return res.redirect(landing('failed'));
 res.clearCookie(COOKIE,options);try{if(req.query.error){await gmail.cancel(state);return res.redirect(landing('denied'));}await gmail.finish({state,code:req.query.code});return res.redirect(landing('connected'));}catch{return res.redirect(landing('failed'));}
});
router.use(requireAuth);
router.get('/status',async(req,res)=>{try{res.json(await gmail.status(req.user.id));}catch{res.status(500).json({error:'Unable to check Gmail connection.'});}});
router.post('/authorize',async(req,res)=>{try{const url=await gmail.begin(req.user.id);res.cookie(COOKIE,new URL(url).searchParams.get('state'),{...options,maxAge:600000});res.json({url});}catch(err){res.status(err.status===503?503:500).json({error:err.status===503?err.message:'Unable to start Gmail connection.'});}});
router.delete('/connection',async(req,res)=>{try{res.json(await gmail.disconnect(req.user.id));}catch{res.status(500).json({error:'Unable to disconnect Gmail. Try again.'});}});
module.exports=router;
