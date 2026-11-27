'use strict';
const assert=require('node:assert/strict'),express=require('express');
const inject=(name,exports)=>{const file=require.resolve(name);require.cache[file]={id:file,filename:file,loaded:true,exports};};
let uploads=0,queued=0,writes=0;
const db={
  get:async(sql,params)=>{
    if(sql.includes('FROM files'))return params[0]==='design'?{id:'design',kind:'design',name:'Frontend design'}:params[0]==='form'?{id:'form',kind:'formbuilder',name:'Standalone form'}:null;
    if(sql.includes('FROM hosted_sites'))return {id:'old-site',file_id:'design',active_release_id:'old-release'};
    throw Error('Unexpected SQL: '+sql);
  },run:async()=>{writes++;throw Error('Unexpected write');},transaction:async fn=>fn(db)
};
inject('../src/lib/db',db);
inject('../src/middleware/auth',{requireAuth:(req,res,next)=>{req.user={id:'owner'};next();}});
inject('../src/lib/planFeatures',{requireFeature:()=> (_req,_res,next)=>next()});
inject('../src/lib/deployLimits',{assertDeployAllowed:async()=>({ok:true})});
inject('../src/lib/objectStorage',{putFile:async()=>{uploads++;},getToFile:async()=>{throw Error('Must not download retired design deployments');}});
inject('../src/lib/jobs',{enqueue:async()=>{queued++;throw Error('Must not enqueue a design deployment');},inlineEnabled:()=>true});
(async()=>{
  const app=express();app.use(express.json());app.use('/deploy',require('../src/routes/deploy'));const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
  try{
    const origin='http://127.0.0.1:'+server.address().port;
    for(const provider of ['more','netlify','vercel','github','cloudflare','ftp']){
      const data=new FormData();data.append('zip',new Blob(['Frontend source']),'design.zip');data.append('file_id','design');const response=await fetch(origin+'/deploy/'+provider,{method:'POST',body:data});assert.equal(response.status,410,provider+' rejects frontend publishing');assert.match((await response.json()).error,/preview or export/);
    }
    const restored=await fetch(origin+'/deploy/more/sites/old-site/rollback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({release_id:'old-release',base_release_id:'old-release'})});assert.equal(restored.status,410,'archived design releases cannot be republished');
    const releases=require('../src/lib/siteReleases');await assert.rejects(releases.publish('owner','does-not-exist.zip',{fileId:'design'}),e=>e.status===410);
    const handlers=require('../src/jobs/handlers');
    for(const type of ['deploy.more','deploy.provider'])await assert.rejects(handlers.runHandler({id:'old-queued-job',type,user_id:'owner',file_id:'design',payload:{fileId:'design',provider:'netlify',zipKey:'unused'}}),e=>e.status===410,'queued design jobs cannot deploy later');
    await assert.rejects(require('../src/lib/deployEngine').executeDeploy('owner','netlify','unused','html',{skipLimit:true}),e=>e.status===410,'admin retry cannot bypass the design policy');
    const policy=require('../src/lib/designPublishingPolicy');await policy.assertHostedToolFile('owner','form');await assert.rejects(policy.assertHostedToolFile('owner','unknown'),e=>e.status===404);
    assert.equal(uploads,0);assert.equal(queued,0);assert.equal(writes,0);
    console.log('PASS: frontend publishing and release restores return 410; queued jobs and direct/admin execution cannot deploy; no storage/queue/database writes; standalone Formbuilder stays separate.');
  }finally{server.closeAllConnections();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
