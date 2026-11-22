'use strict';
const assert=require('node:assert/strict');
const check=require('./check-webworks-images');
const diagnostics=require('../src/lib/photoSourceDiagnostics');
(async()=>{
  const original=process.env.PIXABAY_API_KEY;
  const logs=[];let searches=0,downloads=0;
  try {
    process.env.PIXABAY_API_KEY='private-fixture-key';
    const catalog={items:async query=>{searches++;assert.equal(query.provider,'pixabay');assert.equal(query.diagnostics,true);return {photoSources:[{provider:'Pixabay',state:'ok'}],items:[{id:'pxp-1'}]};},load:async(category,id)=>{downloads++;assert.equal(category,'photos');assert.equal(id,'pxp-1');return {body:Buffer.from('pixels'),mime:'image/png'};}};
    assert.equal(await check({catalog,log:line=>logs.push(line)}),0);assert.equal(searches,1);assert.equal(downloads,1);assert(logs.some(line=>line.includes('DOWNLOAD OK')));
    const failure=diagnostics.aggregate([diagnostics.failure('Pixabay',Object.assign(Error('https://example.org/?key=private-fixture-key'),{status:502,providerStatus:401})),diagnostics.failure('Openverse',Object.assign(TypeError('private-fixture-key'),{cause:{code:'ECONNREFUSED'}}))]);
    logs.length=0;assert.equal(await check({catalog:{items:async()=>{throw failure;}},log:line=>logs.push(line)}),1);
    assert(logs.some(line=>line.includes('HTTP 401')));assert(logs.some(line=>line.includes('ECONNREFUSED')));assert(logs.some(line=>line.includes('key/IP')));assert(!logs.join('\n').includes('private-fixture-key'));
    logs.length=0;assert.equal(await check({catalog:{items:catalog.items,load:async()=>{throw new DOMException('secret URL private-fixture-key','TimeoutError');}},log:line=>logs.push(line)}),1);assert(logs.some(line=>line.includes('Image download: timed out')));assert(!logs.join('\n').includes('private-fixture-key'));
    delete process.env.PIXABAY_API_KEY;assert.equal(await check({catalog:{items:async query=>{assert.equal(query.provider,undefined);return {photoSources:[{provider:'Openverse',state:'empty'}],items:[]};}},log:()=>{}}),2);
    assert.equal(diagnostics.failure('Openverse',Object.assign(Error('bad'),{code:'PHOTO_RESULT_INVALID'})).state,'invalid-response');
    assert.equal(diagnostics.failure('Openverse',Object.assign(Error('bad'),{cause:{code:'PRIVATE-ARBITRARY-TEXT'}})).code,undefined);
    console.log('Image diagnostics: configured/absent key, provider HTTP/DNS classification, live search/download separation, no model calls/writes and secret-safe output passed');
  } finally {if(original===undefined)delete process.env.PIXABAY_API_KEY;else process.env.PIXABAY_API_KEY=original;}
})().catch(error=>{console.error(error);process.exitCode=1;});
