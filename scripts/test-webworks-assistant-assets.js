'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const assets=require('../src/lib/webworksAssistantAssets');
const service=require('../src/lib/webworksAssistant');
const plans=require('../js/webworks-assistant-plan');
const contexts=require('../js/webworks-assistant-context');
const check=require('../js/webworks-assistant-check');
const mediaPath=require.resolve('../src/lib/mediaLibrary'),dbPath=require.resolve('../src/lib/db'),storagePath=require.resolve('../src/lib/objectStorage');
const savedModules=[mediaPath,dbPath,storagePath].map(path=>[path,require.cache[path]]);
const clone=value=>JSON.parse(JSON.stringify(value));
const image=fs.readFileSync('scripts/fixtures/webworks-vision.png').toString('base64');
const scope={task:'edit',ids:[],replace:false};
const source={page:'asset-test',width:1440,height:900,html:null,breakpoint:'desktop',order:['heading'],links:[],elements:{heading:{id:'heading',type:'text',text:'Keep this heading',x:20,y:20,width:400,height:60}}};
const context=contexts.build(source,{scope,assets:[{id:'local-logo',name:'Our logo.png',width:200,height:100}]});
const original=JSON.stringify(source),searches=[];
require.cache[mediaPath]={exports:{async items(query){searches.push(query);return {items:[{id:'verified-image',name:'School photograph',src:'/media/file/photos/verified-image',width:800,height:600,credit:'Openverse / Test artist',meta:{sourceUrl:'https://example.org/photograph',license:'cc-by',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',attribution:'Test artist, School photograph'}}]};}}};
require.cache[dbPath]={exports:{async all(sql,params){assert.match(sql,/owner_id = \?/);assert.deepEqual(params,['owner-a','%logo%']);return [{id:'owned-logo',name:'My logo.png',filename:'owned.png'}];}}};
require.cache[storagePath]={exports:{publicUrl:name=>'/uploads/'+name}};

(async()=>{
  const keys=['NEON_AI_GATEWAY_BASE_URL','NEON_AI_GATEWAY_TOKEN','WEBWORKS_AI_API_KEY','WEBWORKS_AI_MODEL','WEBWORKS_AI_BASE_URL','GEMINI_API_KEY','GEMINI_MODEL','WEBWORKS_AI_VISION'];
  const saved=Object.fromEntries(keys.map(key=>[key,process.env[key]])),fetchBefore=global.fetch;
  try {
    keys.forEach(key=>delete process.env[key]);process.env.GEMINI_API_KEY='offline-asset-key';process.env.GEMINI_MODEL='gemini-3.1-flash-lite';
    const proposal={kind:'proposal',message:'Add the matching photograph.',operation:'insert',elements:[{type:'frame',props:{x:0,y:150,width:900,height:600},children:[{type:'image',props:{assetId:'media:photos:verified-image',x:20,y:20,width:800,height:500,alt:'Students learning together',imageFit:'cover'}}]}]};
    let calls=0;
    const reply=value=>({ok:true,json:async()=>({status:'completed',steps:[{type:'model_output',content:[{type:'text',text:JSON.stringify(value)}]}]})});
    global.fetch=async(_url,options)=>{
      calls++;const payload=JSON.parse(options.body),data=JSON.parse(payload.input);
      assert(!payload.response_format.schema);assert.equal(payload.model,'gemini-3.1-flash-lite');
      assert.equal(data.context.capabilities.canSearchImages,true);
      if(calls===1)return reply({kind:'tool',message:'Find a school photo.',tool:{name:'search_assets',source:'photos',query:'students learning'}});
      assert.equal(data.tool_results[0].results[0].id,'media:photos:verified-image');assert(!payload.input.includes('/media/file/'));assert(!payload.input.includes('proof'));
      return reply({...proposal,assetCatalog:[{id:'forged',src:'http://localhost/private'}]});
    };
    const plan=await service.complete({message:'Find a suitable school photo and add it below the heading.',history:[],context},undefined,{userId:'owner-a'});
    assert.equal(calls,2);assert.equal(searches.length,1);assert.equal(plan.assetCatalog[0].id,'media:photos:verified-image');
    assert.equal(assets.verify(plan.assetCatalog,'owner-a').length,1);
    const now=Date.now;try {Date.now=()=>now()+3600001;assert.throws(()=>assets.verify(plan.assetCatalog,'owner-a'),/expired/);}finally {Date.now=now;}
    assert.throws(()=>assets.verify(plan.assetCatalog,'owner-b'),/expired/);
    const forged=clone(plan.assetCatalog);forged[0].src='http://127.0.0.1/private';assert.throws(()=>assets.verify(forged,'owner-a'),/expired/);
    assert.throws(()=>plans.prepare(plan,source,scope,'assets'),/unavailable/);
    const bindings={'media:photos:verified-image':{name:'School photograph',src:'data:image/png;base64,'+image,kind:'photo',source:{id:'media:photos:verified-image',sourceUrl:'https://example.org/photograph',license:'cc-by'}}};
    const prepared=plans.prepare(plan,source,scope,'assets',bindings);
    assert.equal(prepared.draft.elements['assets-1'].children[0].src,bindings['media:photos:verified-image'].src);
    assert.equal(prepared.draft.elements['assets-1'].children[0].assetSource.license,'cc-by');
    assert.deepEqual(prepared.draft.elements.heading,source.elements.heading);assert.equal(JSON.stringify(source),original);
    const afterContext=contexts.build(prepared.draft,{scope:{task:'review',ids:[],replace:false}});
    assert(!JSON.stringify(afterContext).includes(image));assert(afterContext.elements.some(row=>row.assetId==='media:photos:verified-image'));
    global.fetch=async(_url,options)=>{const payload=JSON.parse(options.body),data=JSON.parse(payload.input);assert(!payload.input.includes('proof'));assert.equal(data.context.assetCatalog[1].license,'cc-by');return reply({verdict:'ready',message:'The actual proposed image and preserved heading meet the request.',requirements:[{description:'Photo added; heading preserved',status:'met',layerIds:['heading','assets-2']}],notes:[]});};
    const reviewInput={message:'Add school photo.',history:[],context,afterContext,proposal:plan,analysis:check.analyze(source,prepared.draft)};
    assert.equal((await service.review(reviewInput,undefined,{userId:'owner-a'})).verdict,'ready');
    await assert.rejects(service.review(reviewInput,undefined,{userId:'owner-b'}),/expired/);
    let reused=0;global.fetch=async(_url,options)=>{reused++;const payload=JSON.parse(options.body),data=JSON.parse(payload.input);assert.equal(data.context.selectedAssetId,plan.assetCatalog[0].id);assert(data.context.assetCatalog.some(row=>row.id===plan.assetCatalog[0].id));return reply(proposal);};
    const followup={message:'Use this image.',history:[],context:{...context,selectedAssetId:plan.assetCatalog[0].id},assetCatalog:plan.assetCatalog};
    assert.equal((await service.complete(followup,undefined,{userId:'owner-a'})).kind,'proposal');assert.equal(reused,1,'choosing a previous signed result requires no new search');
    await assert.rejects(service.complete(followup,undefined,{userId:'owner-b'}),/expired/);assert.equal(reused,1);
    let galleryCalls=0;global.fetch=async()=>++galleryCalls===1?reply({kind:'tool',tool:{name:'search_assets',source:'photos',query:'school'}}):reply({kind:'reply',message:'Here are matching images.',assetGallery:['invented']});
    const gallery=await service.complete({message:'Find school photos.',history:[],context},undefined,{userId:'owner-a'});
    assert.deepEqual(gallery.assetGallery,['media:photos:verified-image']);assert.equal(assets.verify(gallery.assetCatalog,'owner-a').length,1);

    // Model-directed choices are a terminal tool result: a second model call
    // must not delay or discard images that have already been found.
    for(const [source,query,message] of [['photos','students learning','Find suitable school photographs and let me choose one for the hero section.'],['logos','mozilla','Let me choose a logo.'],['uploads','logo','Show my matching uploads first.']]) {
      let providerCalls=0;
      global.fetch=async(_url,options)=>{
        assert.equal(++providerCalls,1,'choices never require a post-search provider response');
        const payload=JSON.parse(options.body),data=JSON.parse(payload.input);
        assert.deepEqual(data.context.capabilities.assetSearchPresentations,['context','choices']);
        assert.match(payload.system_instruction,/tool.presentation/);
        return reply({kind:'tool',tool:{name:'search_assets',source,query,presentation:'choices'}});
      };
      const choices=await service.complete({message,history:[],context},undefined,{userId:'owner-a'});
      assert.equal(choices.kind,'reply');assert(choices.assetGallery.length);
      assert.equal(choices.elements,undefined);assert.equal(providerCalls,1);
      assert.equal(assets.verify(choices.assetCatalog,'owner-a').length,1);
      assert(!JSON.stringify(choices.contextUsed).includes('proof'));
      assert(choices.message.includes(query));
      assert(choices.message.includes({photos:'stock photo library',logos:'brand logo library',uploads:'your uploads'}[source]));
    }
    const db=require(dbPath),all=db.all;
    try {
      db.all=async()=>[];
      global.fetch=async()=>reply({kind:'tool',tool:{name:'search_assets',source:'uploads',query:'school',presentation:'choices'}});
      const emptyUploads=await service.complete({message:'Find my school photos.',history:[],context},undefined,{userId:'owner-a'});
      assert.deepEqual(emptyUploads.assetGallery,[]);
      assert.match(emptyUploads.message,/No matches in your uploads for “school”/,'an empty owner-scoped inventory is not a statement about stock photos');
    } finally {db.all=all;}
    global.fetch=async()=>reply({kind:'tool',tool:{name:'search_assets',source:'photos',query:'students',presentation:'choices'}});
    const tablet=await service.complete({message:'Find school photos and let me choose.',history:[],context:{...context,page:{...context.page,breakpoint:'tablet'}}},undefined,{userId:'owner-a'});
    assert.equal(tablet.kind,'reply');assert(tablet.assetGallery.length,'browsing stock photos is available on Tablet without proposing an unsupported breakpoint edit');
    const media=require(mediaPath),items=media.items,timer=global.setTimeout;
    try {
      let upstream,budgets=[];
      global.setTimeout=(fn,ms,...args)=>{budgets.push(ms);return timer(fn,ms===18000?20:ms,...args);};
      media.items=async query=>{upstream=query.signal;return new Promise(()=>{});};
      let providerCalls=0;
      global.fetch=async()=>{providerCalls++;return reply({kind:'tool',tool:{name:'search_assets',source:'photos',query:'school',presentation:'choices'}});};
      const failed=await service.complete({message:'Let me choose photographs.',history:[],context},undefined,{userId:'owner-a'});
      assert(budgets.includes(18000));assert(upstream.aborted);
      assert.equal(providerCalls,1);assert.equal(failed.kind,'reply');assert.deepEqual(failed.assetGallery,[]);
      assert.match(failed.message,/stock photo library.*school.*could not complete/i);assert(!failed.assetCatalog);
      media.items=async()=>({items:[]});
      const empty=await service.complete({message:'Let me choose photographs.',history:[],context},undefined,{userId:'owner-a'});
      assert.deepEqual(empty.assetGallery,[]);assert.match(empty.message,/No matches in the stock photo library for “school”/);
      media.items=async()=>{throw Error('Private source details');};
      const rejected=await service.complete({message:'Let me choose photographs.',history:[],context},undefined,{userId:'owner-a'});
      assert.match(rejected.message,/could not complete/i);assert(!JSON.stringify(rejected).includes('Private source'));
      const stopped=new AbortController(),reason=Error('Stop choices');
      media.items=async query=>{upstream=query.signal;stopped.abort(reason);return new Promise(()=>{});};
      await assert.rejects(service.complete({message:'Let me choose photographs.',history:[],context},stopped.signal,{userId:'owner-a'}),error=>error===reason);
      assert(upstream.aborted);
    } finally {media.items=items;global.setTimeout=timer;}
    assert.equal(JSON.stringify(source),original,'search choices never mutate the scene');

    const uploaded=await assets.search({name:'search_assets',source:'uploads',query:'logo'},context,'owner-a');
    assert(uploaded.results.some(row=>row.id==='local:local-logo'));assert(uploaded.results.some(row=>row.id==='upload:owned-logo'));
    assert.equal(assets.verify(uploaded.records,'owner-a')[0].src,'/assets/owned-logo/file');
    await assert.rejects(assets.search({name:'browse',source:'photos',query:'school'},context,'owner-a'),/search_assets/);
    await assert.rejects(assets.search({name:'search_assets',source:'photos',query:'school',url:'http://localhost'},context,'owner-a'),/search_assets/);
    await assert.rejects(assets.search({name:'search_assets',source:'photos',query:'school',presentation:'apply'},context,'owner-a'),/presentation/);
    const controller=new AbortController();controller.abort();await assert.rejects(assets.search({name:'search_assets',source:'photos',query:'school'},context,'owner-a',controller.signal),/abort/i);

    const imageSource=clone(source);imageSource.elements.photo={id:'photo',type:'image',x:10,y:100,width:200,height:150,src:'data:image/png;base64,'+image,imageFit:'contain',imageOffsetX:20,imageOffsetY:70};imageSource.order.push('photo');
    const replacement={kind:'proposal',operation:'edit',updates:[{id:'photo',props:{assetId:'media:photos:verified-image'}}]};
    const replaced=plans.prepare(replacement,imageSource,{...scope,ids:['photo']},'replace',bindings).draft.elements.photo;
    assert.equal(replaced.imageFit,'contain');assert.equal(replaced.imageOffsetX,20);assert.equal(replaced.width,200);
    const crop=plans.prepare({kind:'proposal',operation:'edit',updates:[{id:'photo',props:{imageFit:'cover',imageOffsetX:80,imageOffsetY:30}}]},imageSource,{...scope,ids:['photo']},'crop').draft.elements.photo;
    assert.equal(crop.src,imageSource.elements.photo.src);assert.equal(crop.imageOffsetX,80);
    assert.throws(()=>plans.prepare(replacement,imageSource,{...scope,ids:['heading']},'bad',bindings),/scope/);
    const locked=clone(imageSource);locked.elements.photo.locked=true;assert.throws(()=>plans.prepare(replacement,locked,scope,'bad',bindings),/locked/);
    assert.throws(()=>plans.validateShape({...proposal,elements:[{type:'image',props:{src:'https://invented.example/a.png',x:0,y:0,width:100,height:100}}]}),/unsupported change: src/);
    assert.throws(()=>assets.validate({...proposal,elements:[{type:'image',props:{assetId:'media:photos:invented'}}]},plan.assetCatalog,context),/returned/);
    assert.throws(()=>plans.prepare({kind:'proposal',operation:'edit',updates:[{id:'heading',props:{assetId:'media:photos:verified-image'}}]},source,scope,'bad',bindings),/image layer/);

    calls=0;global.fetch=async()=>{calls++;return reply({kind:'tool',tool:{name:'search_assets',source:'logos',query:'google'}});};
    await assert.rejects(service.complete({message:'Find logos.',history:[],context},undefined,{userId:'owner-a'}),/search limit/);assert.equal(calls,4,'three searches and then one final answer opportunity, with no open-ended loop');
    process.env.WEBWORKS_AI_API_KEY='offline-compatible-key';process.env.WEBWORKS_AI_MODEL='compatible-model';calls=0;
    global.fetch=async(_url,options)=>{
      const payload=JSON.parse(options.body);calls++;assert.equal(payload.messages.length,2,'tool feedback replaces the current message rather than repeating image parts/history');
      const value=calls===1?{kind:'tool',tool:{name:'search_assets',source:'photos',query:'school'}}:proposal;
      return {ok:true,json:async()=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify(value)}}]})};
    };
    assert.equal((await service.complete({message:'Add a school photo.',history:[],context},undefined,{userId:'owner-a'})).kind,'proposal');assert.equal(calls,2);
    calls=0;
    global.fetch=async()=>{assert.equal(++calls,1);return {ok:true,json:async()=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify({kind:'tool',tool:{name:'search_assets',source:'photos',query:'school',presentation:'choices'}})}}]})};};
    assert((await service.complete({message:'Let me choose a photograph.',history:[],context},undefined,{userId:'owner-a'})).assetGallery.length);

    // Exercise the actual library's cancellation path without external traffic.
    delete require.cache[mediaPath];
    const cancellation=new AbortController(),stop=Error('Stop image search');let upstream;
    global.fetch=async(_url,options)=>{upstream=options.signal;return new Promise((_resolve,reject)=>options.signal.addEventListener('abort',()=>reject(options.signal.reason),{once:true}));};
    const searching=assets.search({name:'search_assets',source:'photos',query:'cancel search fixture'},context,'owner-a',cancellation.signal);
    assert(upstream);cancellation.abort(stop);await assert.rejects(searching,error=>error===stop);assert(upstream.aborted);
    assert.equal(JSON.stringify(source),original);
  } finally {
    global.fetch=fetchBefore;keys.forEach(key=>saved[key]===undefined?delete process.env[key]:process.env[key]=saved[key]);
    savedModules.forEach(([path,module])=>module?require.cache[path]=module:delete require.cache[path]);
  }
  console.log('AI assets: model-directed search, scoped upload ownership, signed result receipts, native image refs, crop/replacement, immutable drafts, review provenance, forbidden URLs and bounded tool loops passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
