'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),express=require('express');
const inject=(name,exports)=>{const file=require.resolve(name);require.cache[file]={id:file,filename:file,loaded:true,exports};};
let runs=0,queued=0,uploaded,kind='formbuilder';
inject('../src/middleware/auth',{requireAuth:(req,res,next)=>{req.user={id:'owner'};next();}});
inject('../src/lib/db',{get:async()=>({id:'project',kind,name:'Test form'})});
inject('../src/lib/planFeatures',{requireFeature:()=> (_req,_res,next)=>next()});
inject('../src/lib/deployLimits',{assertDeployAllowed:async()=>({ok:true})});
inject('../src/lib/objectStorage',{putFile:async file=>{assert(fs.existsSync(file));uploaded=file;}});
inject('../src/lib/jobs',{enqueue:async()=>({id:'job-'+(++queued),status:'queued'}),inlineEnabled:()=>['1','true'].includes(process.env.JOBS_INLINE)});
inject('../src/jobs/runInline',{runJobById:async id=>{runs++;return {id,status:'succeeded',result:{url:'http://localhost:3001/h/test/'}};}});
(async()=>{
  const app=express();app.use('/deploy',require('../src/routes/deploy'));const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
  try{
    const send=async()=>{const data=new FormData();data.append('zip',new Blob(['zip fixture']),'site.zip');data.append('file_id','project');const response=await fetch('http://127.0.0.1:'+server.address().port+'/deploy/more',{method:'POST',body:data});assert.equal(response.status,202);assert(!fs.existsSync(uploaded),'temporary upload is removed');return response.json();};
    process.env.NODE_ENV='development';delete process.env.JOBS_INLINE;
    assert.equal((await send()).status,'succeeded');assert.equal(runs,1,'local publish runs without separate worker');
    process.env.NODE_ENV='production';assert.equal((await send()).status,'queued');assert.equal(runs,1,'production keeps its worker queue');
    process.env.NODE_ENV='development';process.env.JOBS_INLINE='0';assert.equal((await send()).status,'queued');assert.equal(runs,1,'explicit worker mode is respected');
    process.env.JOBS_INLINE='1';assert.equal((await send()).status,'succeeded');assert.equal(runs,2);
    kind='design';const rejected=new FormData();rejected.append('zip',new Blob(['zip fixture']),'design.zip');rejected.append('file_id','project');const refused=await fetch('http://127.0.0.1:'+server.address().port+'/deploy/more',{method:'POST',body:rejected});assert.equal(refused.status,410);assert.equal(queued,4,'frontend designs never enter the hosting queue');
    console.log('PASS: local website publishing runs inline by default; production and explicit worker mode remain queued; uploads are cleaned.');
  }finally{server.closeAllConnections();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
