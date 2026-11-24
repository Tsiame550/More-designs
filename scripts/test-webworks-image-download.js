'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),dns=require('node:dns');
const catalog=require('../src/lib/mediaLibrary'),{download}=require('../src/lib/mediaImageDownload');
const bytes=fs.readFileSync('scripts/fixtures/webworks-vision.png');
const image=()=>({ok:true,status:200,headers:new Headers({'content-type':'image/png'}),arrayBuffer:async()=>bytes});
const uuid='0d6afa92-6678-49b0-86df-37154a083a32',id='ov-'+uuid.replace(/-/g,'');
(async()=>{
  const savedFetch=global.fetch,savedLookup=dns.promises.lookup,savedKey=process.env.PIXABAY_API_KEY,nativeTimeout=global.setTimeout;
  try {
    delete process.env.PIXABAY_API_KEY;dns.promises.lookup=async()=>[{address:'93.184.216.34',family:4}];
    let calls=[],originalSignal;
    global.fetch=async(url,options)=>{
      calls.push(url);
      if(url.includes('/v1/images/?'))return {ok:true,json:async()=>({results:[{id:uuid,title:'Learning photo',creator:'Photographer',url:'https://original.example/photo.jpg',thumbnail:'https://api.openverse.org/v1/images/'+uuid+'/thumb/'}]})};
      if(new URL(url).hostname==='original.example') {originalSignal=options.signal;return new Promise((_resolve,reject)=>options.signal.addEventListener('abort',()=>reject(options.signal.reason),{once:true}));}
      assert(url.endsWith('/thumb/'));return image();
    };
    await catalog.items({category:'photos',q:'image download cache fixture',limit:3});
    const file=await catalog.load('photos',id);
    assert.equal(file.body.length,bytes.length);assert.equal(file.downloadSource,'Openverse thumbnail');
    assert.equal(calls.filter(url=>url===`https://api.openverse.org/v1/images/${uuid}/`).length,0,'search metadata avoids a second detail request');
    assert(originalSignal.aborted,'successful thumbnail cancels the slow original');

    // Exercise the actual same-origin file endpoint and client disconnect.
    const app=require('express')();app.use('/media',require('../src/routes/mediaLibrary'));
    const server=await new Promise(resolve=>{const listening=app.listen(0,'127.0.0.1',()=>resolve(listening));});
    try {
      const endpoint='http://127.0.0.1:'+server.address().port+'/media/file/photos/'+id;
      const response=await savedFetch(endpoint);assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'image/png');assert.deepEqual(Buffer.from(await response.arrayBuffer()),bytes);
      const waiting=[];global.fetch=async(_url,options)=>{waiting.push(options.signal);return new Promise((_resolve,reject)=>options.signal.addEventListener('abort',()=>reject(options.signal.reason),{once:true}));};
      const stop=new AbortController(),request=savedFetch(endpoint,{signal:stop.signal});request.catch(()=>{});
      const deadline=Date.now()+2000;while(waiting.length<2){if(Date.now()>deadline)throw Error('File route did not start both image sources');await new Promise(resolve=>nativeTimeout(resolve,5));}
      stop.abort();await assert.rejects(request);
      while(waiting.some(signal=>!signal.aborted)){if(Date.now()>deadline)throw Error('Disconnected file request did not cancel image sources');await new Promise(resolve=>nativeTimeout(resolve,5));}
    } finally {server.closeAllConnections?.();await new Promise(resolve=>server.close(resolve));}

    // HTTP/non-image/body errors must not defeat the other source.
    for(const broken of [()=>({ok:false,status:403,headers:new Headers()}),()=>({ok:true,status:200,headers:new Headers({'content-type':'text/html'}),arrayBuffer:async()=>Buffer.from('not a photo')}),()=>({ok:true,status:200,headers:new Headers({'content-type':'image/png'}),arrayBuffer:async()=>{throw Error('broken body');}})]) {
      global.fetch=async url=>new URL(url).hostname==='api.openverse.org'?broken():image();
      assert.equal((await catalog.load('photos',id)).downloadSource,'Original photo');
    }
    const validateHost=async()=>{};
    let blockedSignal;
    const source={source:'Slow body',url:'https://photo.example/image'};
    global.fetch=async(_url,options)=>{blockedSignal=options.signal;return {ok:true,status:200,headers:new Headers({'content-type':'image/png'}),arrayBuffer:()=>new Promise(()=>{})};};
    const started=Date.now();await assert.rejects(download([source],{validateHost,timeoutMs:20}),error=>{assert.equal(error.code,'IMAGE_DOWNLOAD_FAILED');assert.equal(error.imageAttempts[0].state,'timeout');return true;});
    assert(Date.now()-started<500);assert(blockedSignal.aborted,'deadline covers image body, not only headers');
    let fetched=false;global.fetch=async()=>{fetched=true;return image();};
    await assert.rejects(download([{source:'Slow DNS',url:source.url}],{validateHost:()=>new Promise(()=>{}),timeoutMs:20}),/could not be downloaded/);assert(!fetched,'deadline also bounds DNS validation');

    // Keep SSRF and redirect validation for every candidate, including thumbnails.
    dns.promises.lookup=async()=>[{address:'127.0.0.1',family:4}];calls=[];global.fetch=async url=>{calls.push(url);return image();};
    await assert.rejects(catalog.load('photos',id),/could not be downloaded/);assert.deepEqual(calls,[]);
    dns.promises.lookup=async host=>[{address:host==='private.example'?'127.0.0.1':'93.184.216.34',family:4}];
    global.fetch=async url=>{calls.push(url);return {ok:false,status:302,headers:new Headers({location:'https://private.example/secret'})};};
    await assert.rejects(catalog.load('photos',id),/could not be downloaded/);assert(!calls.some(url=>url.includes('/secret')),'redirect targets are validated before requesting');
    global.fetch=async()=>image();await assert.rejects(download([{source:'Credentials',url:'https://user:password@photo.example/image'}],{validateHost}),/could not be downloaded/);
    await assert.rejects(download([{source:'HTTP',url:'http://photo.example/image'}],{validateHost}),/could not be downloaded/);
    global.fetch=async()=>({ok:true,status:200,headers:new Headers({'content-type':'image/png','content-length':String(5*1024*1024)}),arrayBuffer:async()=>{throw Error('Must not read oversize body');}});
    await assert.rejects(download([source],{validateHost}),/HTTP 413/);
    global.fetch=async()=>({ok:true,status:200,headers:new Headers({'content-type':'image/png'}),body:new ReadableStream({start(controller){controller.enqueue(new Uint8Array(4*1024*1024));controller.enqueue(new Uint8Array(1));controller.close();}})});
    await assert.rejects(download([source],{validateHost}),/HTTP 413/);
    const controller=new AbortController(),reason=Error('Stop image download');
    global.fetch=async(_url,options)=>new Promise((_resolve,reject)=>{controller.abort(reason);if(options.signal.aborted)reject(options.signal.reason);else options.signal.addEventListener('abort',()=>reject(options.signal.reason),{once:true});});
    await assert.rejects(download([source],{validateHost,signal:controller.signal}),error=>error===reason);
    // The no-cache thumbnail can win without waiting for the detail endpoint.
    dns.promises.lookup=async()=>[{address:'93.184.216.34',family:4}];
    global.fetch=async(url,options)=>url.endsWith('/thumb/')?image():new Promise((_resolve,reject)=>options.signal.addEventListener('abort',()=>reject(options.signal.reason),{once:true}));
    assert.equal((await catalog.load('photos','ov-1d6afa92667849b086df37154a083a32')).downloadSource,'Openverse thumbnail');
    console.log('Image downloads: cached metadata, concurrent thumbnail/original, HTTP/body fallback, complete-body/DNS deadlines, same-origin HTTP route/disconnect, losing-source cancellation, SSRF/redirect/size guards and Stop passed');
  } finally {global.fetch=savedFetch;dns.promises.lookup=savedLookup;global.setTimeout=nativeTimeout;if(savedKey===undefined)delete process.env.PIXABAY_API_KEY;else process.env.PIXABAY_API_KEY=savedKey;}
})().catch(error=>{console.error(error);process.exitCode=1;});
