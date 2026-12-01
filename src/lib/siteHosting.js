'use strict';
const path=require('path');
const {SITES_DIR,resolveSiteFile}=require('./moreHost');
const releases=require('./siteReleases');

function visitorOriginOnly(req,res,next){
  if(process.env.NODE_ENV==='production'&&process.env.HOSTING_ORIGIN){
    try{
      const host=new URL(releases.hostingOrigin());
      if(req.hostname===host.hostname&&!req.path.startsWith('/h/')&&req.path!=='/health')return res.status(404).send('Not found');
    }catch(_){/* Publishing reports invalid configuration. */}
  }
  next();
}
function staticGuard(frontendDir){
  const roots=[{url:'/uploads',disk:path.resolve(process.env.UPLOADS_DIR||'./uploads')},{url:'',disk:path.resolve(frontendDir)}];
  return (req,res,next)=>{
    try{
      const requested=decodeURIComponent(req.path);
      for(const root of roots){
        if(root.url&&requested!==root.url&&!requested.startsWith(root.url+'/'))continue;
        const file=path.resolve(root.disk,'.'+requested.slice(root.url.length));
        if(file===SITES_DIR||file.startsWith(SITES_DIR+path.sep))return res.sendStatus(404);
      }
    }catch(_){return res.sendStatus(400);}
    next();
  };
}
async function serveHosted(req,res){
  if(process.env.NODE_ENV==='production'){
    let origin;
    try{origin=releases.hostingOrigin();}catch(_){return res.status(503).send('Public hosting is not configured.');}
    if(req.hostname!==new URL(origin).hostname)return res.redirect(307,origin+req.originalUrl);
  }
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  try{
    const siteDir=await releases.publishedDir(req.params.slug);
    if(!siteDir)return res.status(404).send('Hosted site not found');
    const rel=Array.isArray(req.params.path)?req.params.path.join('/'):req.params.path||'';
    if(!rel&&!req.path.endsWith('/'))return res.redirect(308,req.path+'/'+(req.url.includes('?')?'?'+req.url.split('?').slice(1).join('?'):''));
    const file=resolveSiteFile(siteDir,rel);
    if(!file)return res.status(404).send('Not found');
    res.sendFile(file,{dotfiles:'allow'});
  }catch(_){return res.status(503).send('Hosting is temporarily unavailable.');}
}
module.exports={serveHosted,visitorOriginOnly,staticGuard};
