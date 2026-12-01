'use strict';
const assert=require('node:assert/strict');
const express=require('express');
const paths=['../src/lib/db','../src/middleware/auth','../src/lib/objectStorage'].map(name=>require.resolve(name));
const saved=paths.map(path=>[path,require.cache[path]]);
let reads=0,mode='ok';
require.cache[paths[0]]={exports:{async get(sql,params){assert.match(sql,/id = \? AND owner_id = \?/);if(mode==='db-error')throw Error('private database detail');if(params[1]!=='owner'||params[0]!=='owned')return;return {filename:'private.png',mime_type:mode==='non-image'?'font/woff2':'image/png',size:mode==='large'?5000000:3};}}};
require.cache[paths[1]]={exports:{requireAuth(req,res,next){if(!req.headers['x-owner'])return res.sendStatus(401);req.user={id:req.headers['x-owner']};next();}}};
require.cache[paths[2]]={exports:{uploadsDir:()=>'/tmp',async getBuffer(name){reads++;assert.equal(name,'private.png');if(mode==='storage-error')throw Error('private storage detail');return Buffer.from([1,2,3]);}}};
const router=require('../src/routes/assets');
saved.forEach(([path,module])=>module?require.cache[path]=module:delete require.cache[path]);
(async()=>{
  const app=express();app.use('/assets',router);const server=await new Promise(resolve=>{const server=app.listen(0,'127.0.0.1',()=>resolve(server));});
  const url='http://127.0.0.1:'+server.address().port+'/assets/owned/file';
  try {
    assert.equal((await fetch(url)).status,401);assert.equal(reads,0);
    assert.equal((await fetch(url,{headers:{'x-owner':'another-user'}})).status,404);assert.equal(reads,0);
    const response=await fetch(url,{headers:{'x-owner':'owner'}});assert.equal(response.status,200);assert.match(response.headers.get('content-type'),/image\/png/);assert.match(response.headers.get('cache-control'),/no-store/);assert.deepEqual([...new Uint8Array(await response.arrayBuffer())],[1,2,3]);assert.equal(reads,1);
    mode='large';assert.equal((await fetch(url,{headers:{'x-owner':'owner'}})).status,413);assert.equal(reads,1);
    mode='non-image';assert.equal((await fetch(url,{headers:{'x-owner':'owner'}})).status,415);assert.equal(reads,1);
    for(mode of ['db-error','storage-error']) {const failure=await fetch(url,{headers:{'x-owner':'owner'}});assert.equal(failure.status,502);assert(!(await failure.text()).includes('private'));}
    console.log('Owned image reads: authentication, owner scoping, same-origin bytes, private no-store caching, type/size limits and sanitized failures passed');
  } finally {server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
