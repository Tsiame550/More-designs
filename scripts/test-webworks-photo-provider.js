'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const dns=require('node:dns');
const catalog=require('../src/lib/mediaLibrary');
(async()=>{
  const key=process.env.PIXABAY_API_KEY,fetchBefore=global.fetch,lookup=dns.promises.lookup;
  try {
    process.env.PIXABAY_API_KEY='offline-pixabay-key';let searches=0,downloads=0;
    const bytes=fs.readFileSync('scripts/fixtures/webworks-vision.png');
    dns.promises.lookup=async()=>[{address:'93.184.216.34',family:4}];
    global.fetch=async(url)=>{
      const target=new URL(url);
      if(target.hostname==='pixabay.com') {
        searches++;assert.equal(target.searchParams.get('key'),'offline-pixabay-key');assert.equal(target.searchParams.get('q'),'forest provider fixture');
        return {ok:true,json:async()=>({totalHits:1,hits:[{id:12345,tags:'forest trees',user:'Test photographer',pageURL:'https://pixabay.com/photos/forest-12345/',webformatURL:'https://cdn.pixabay.com/photo/forest-fixture.jpg',webformatWidth:800,webformatHeight:600}]})};
      }
      assert.equal(target.hostname,'cdn.pixabay.com');assert(!url.includes('offline-pixabay-key'));downloads++;
      return {ok:true,status:200,headers:new Headers({'content-type':'image/png'}),arrayBuffer:async()=>bytes};
    };
    const query={category:'photos',q:'forest provider fixture',limit:8,provider:'pixabay'};
    const results=await catalog.items(query);assert.equal(results.items[0].id,'pxp-12345');assert.equal(results.items[0].credit,'Pixabay / Test photographer');
    assert.equal(results.items[0].meta.license,'Pixabay Content License');assert(!JSON.stringify(results).includes('offline-pixabay-key'));
    assert.equal(catalog.remoteUrl('photos','pxp-12345'),null,'Pixabay references never become invented Picsum URLs');
    assert.equal((await catalog.load('photos','pxp-12345')).body.length,bytes.length);assert.equal(downloads,1);
    await catalog.items(query);assert.equal(searches,1,'repeat searches reuse the provider cache');
    global.fetch=async url=>{
      if(new URL(url).hostname==='pixabay.com')return {ok:false,status:401};
      assert.equal(new URL(url).hostname,'api.openverse.org');
      return {ok:true,json:async()=>({page_count:1,results:[{id:'0d6afa92-6678-49b0-86df-37154a083a32',title:'Fallback forest',creator:'Openverse artist',foreign_landing_url:'https://example.org/forest',license:'cc-by',width:1000,height:600}]})};
    };
    const fallback=await catalog.items({...query,q:'fallback provider fixture'});assert.equal(fallback.items[0].id,'ov-0d6afa92667849b086df37154a083a32');assert.match(fallback.items[0].credit,/Openverse/);
    // A valid empty response is not an unavailable service, but it still needs
    // the alternative source before reporting no stock-photo matches.
    for(const [index,primary] of [{totalHits:0,hits:[]},{hits:[{id:'bad',webformatURL:'https://cdn.pixabay.com/photo/ignored.jpg'}]},{}].entries()) {
      const requests=[];
      global.fetch=async url=>{
        const target=new URL(url);requests.push(target.hostname);
        if(target.hostname==='pixabay.com')return {ok:true,json:async()=>primary};
        assert.equal(target.hostname,'api.openverse.org');
        assert.equal(target.searchParams.get('q'),'empty stock fixture '+index);
        return {ok:true,json:async()=>({results:[{id:'0d6afa92-6678-49b0-86df-37154a083a32',title:'Alternative photograph',creator:'Openverse artist',license:'cc-by'}]})};
      };
      const alternative=await catalog.items({...query,q:'empty stock fixture '+index});
      assert.equal(alternative.items[0].id,'ov-0d6afa92667849b086df37154a083a32');
      assert.deepEqual(requests,['pixabay.com','api.openverse.org']);
      assert(!JSON.stringify(alternative).includes('offline-pixabay-key'));
    }
    global.fetch=async url=>({ok:true,json:async()=>new URL(url).hostname==='pixabay.com'?{hits:[]}:{results:[]}});
    assert.deepEqual((await catalog.items({...query,q:'both sources empty fixture'})).items,[]);
    global.fetch=async url=>new URL(url).hostname==='pixabay.com'?{ok:true,json:async()=>({hits:[]})}:{ok:false,status:403};
    await assert.rejects(catalog.items({...query,q:'empty then blocked fixture'}),/Photo search failed/,'a blocked alternative is a search failure, never evidence of no images');
    global.fetch=async url=>({ok:true,json:async()=>new URL(url).hostname==='pixabay.com'?{hits:[]}:{error:'unexpected response'}});
    await assert.rejects(catalog.items({...query,q:'unreadable alternative fixture'}),/unreadable/,'an unreadable result list is not an empty search');
    global.fetch=async url=>new URL(url).hostname==='pixabay.com'?{ok:false,status:401}:{ok:false,status:403};
    await assert.rejects(catalog.items({...query,q:'both denied diagnostic fixture',diagnostics:true}),error=>{
      assert.equal(error.code,'PHOTO_SOURCES_FAILED');assert.equal(error.retryable,false);
      assert.deepEqual(error.photoSources.map(row=>[row.provider,row.httpStatus]),[['Pixabay',401],['Openverse',403]]);
      assert.match(error.message,/HTTP 401/);assert.match(error.message,/HTTP 403/);assert(!JSON.stringify(error).includes('offline-pixabay-key'));return true;
    });
    global.fetch=async url=>{if(new URL(url).hostname==='pixabay.com')return {ok:false,status:400};throw Object.assign(TypeError('https://example.org/?key=offline-pixabay-key'),{cause:{code:'ENOTFOUND'}});};
    await assert.rejects(catalog.items({...query,q:'key and DNS diagnostic fixture'}),error=>{
      assert.match(error.message,/HTTP 400/);assert.match(error.message,/ENOTFOUND/);assert(!error.message.includes('offline-pixabay-key'));return true;
    });
    const controller=new AbortController(),stop=Error('Cancel stock photo lookup');let upstream,calls=0;
    global.fetch=async(_url,options)=>{calls++;upstream=options.signal;return new Promise((_resolve,reject)=>options.signal.addEventListener('abort',()=>reject(options.signal.reason),{once:true}));};
    const pending=catalog.items({...query,q:'cancel provider fixture',signal:controller.signal});assert(upstream);controller.abort(stop);await assert.rejects(pending,error=>error===stop);assert.equal(calls,1,'cancellation never starts a fallback request');
    // Exercise actual source timers, accelerated only for this controlled check.
    const assetTools=require('../src/lib/webworksAssistantAssets'),nativeTimeout=global.setTimeout;
    try {
      const hosts=[];
      global.setTimeout=(fn,ms,...args)=>nativeTimeout(fn,ms===8000?2:ms,...args);
      global.fetch=async(url,options)=>{hosts.push(new URL(url).hostname);return new Promise((_resolve,reject)=>options.signal.addEventListener('abort',()=>reject(options.signal.reason),{once:true}));};
      await assert.rejects(assetTools.search({name:'search_assets',source:'photos',query:'source deadline fixture'},{assets:[]},undefined),error=>{
        assert.equal(error.stage,'image-search');assert.equal(error.code,'IMAGE_SEARCH_UNAVAILABLE');assert.equal(error.retryable,true);assert(!error.message.includes('aborted'));return true;
      });assert.deepEqual(hosts,['pixabay.com','api.openverse.org'],'a timed-out primary still tries the alternate source');
      hosts.length=0;global.setTimeout=(fn,ms,...args)=>nativeTimeout(fn,ms===18000?2:ms,...args);
      await assert.rejects(assetTools.search({name:'search_assets',source:'photos',query:'overall image deadline fixture'},{assets:[]},undefined),error=>{
        assert.equal(error.code,'IMAGE_SEARCH_TIMEOUT');assert.equal(error.stage,'image-search');assert.equal(error.retryable,true);return true;
      });assert.deepEqual(hosts,['pixabay.com'],'the enclosing image-search deadline cancels all source work');
    } finally {global.setTimeout=nativeTimeout;}
    console.log('Stock photos: configured Pixabay search, real result IDs/credits, bounded CDN lookup, cache, empty/error fallback, honest blocked/malformed results, no key disclosure, real source/overall deadline classification and cancellation passed');
  } finally {global.fetch=fetchBefore;dns.promises.lookup=lookup;if(key===undefined)delete process.env.PIXABAY_API_KEY;else process.env.PIXABAY_API_KEY=key;}
})().catch(error=>{console.error(error);process.exitCode=1;});
