'use strict';
const assert=require('node:assert/strict');
const assets=require('../src/lib/webworksAssistantAssets');
const auto=require('../src/lib/webworksAssistantAutoImages');
const service=require('../src/lib/webworksAssistant');
const contexts=require('../js/webworks-assistant-context');
const plans=require('../js/webworks-assistant-plan');
const mediaPath=require.resolve('../src/lib/mediaLibrary'),oldMedia=require.cache[mediaPath];
const clone=value=>JSON.parse(JSON.stringify(value));
const source={page:'automatic-test',width:1440,height:900,breakpoint:'desktop',html:null,order:['existing'],elements:{existing:{id:'existing',type:'image',x:40,y:40,width:200,height:100}},links:[]};
const scope={task:'edit',ids:[],replace:false},context=contexts.build(source,{scope});
const image=(query,index=0)=>({type:'image',props:{x:20+index*240,y:200,width:220,height:180,alt:'Relevant image',imageFit:'cover',assetQuery:{source:'photos',query,index}}});
const proposal={kind:'proposal',operation:'insert',message:'Images are included automatically.',elements:[image('art',0),image('art',1),image('nature',0)]};
const native=value=>({ok:true,json:async()=>({status:'completed',steps:[{type:'model_output',content:[{type:'text',text:JSON.stringify(value)}]}]})});
(async()=>{
  const keys=['NEON_AI_GATEWAY_BASE_URL','NEON_AI_GATEWAY_TOKEN','WEBWORKS_AI_API_KEY','WEBWORKS_AI_MODEL','WEBWORKS_AI_BASE_URL','GEMINI_API_KEY','GEMINI_MODEL','WEBWORKS_AI_VISION'];
  const saved=Object.fromEntries(keys.map(key=>[key,process.env[key]])),oldFetch=global.fetch;
  let searches=[],calls=0;
  try {
    keys.forEach(key=>delete process.env[key]);process.env.GEMINI_API_KEY='offline-auto';process.env.GEMINI_MODEL='gemini-3.1-flash-lite';
    require.cache[mediaPath]={exports:{items:async query=>{
      searches.push(query.q);return {items:[0,1].map(index=>({id:query.q+'-'+index,name:query.q+' '+index,src:'/media/file/photos/'+query.q+'-'+index,width:800,height:600,credit:'Test source',meta:{sourceUrl:'https://example.org/art',license:'cc-by'}}))};
    }}};
    global.fetch=async(_url,options)=>{
      calls++;const body=JSON.parse(options.body),data=JSON.parse(body.input);
      assert.equal(data.context.capabilities.automaticImagePlacement,true);
      return native(proposal);
    };
    const original=JSON.stringify(proposal),before=JSON.stringify(source);
    const result=await service.complete({message:'Create an expressive design with images.',context,history:[]},undefined,{userId:'owner-a'});
    assert.equal(calls,1,'automatic image placement does not require another model round trip');assert.deepEqual(searches.sort(),['art','nature']);
    assert.deepEqual(result.elements.map(node=>node.props.assetId),['media:photos:art-0','media:photos:art-1','media:photos:nature-0']);
    assert(!JSON.stringify(result).includes('assetQuery'));assert(!JSON.stringify(result).includes('auto-image-pending'));assert(!result.assetGallery);
    assert.equal(assets.verify(result.assetCatalog,'owner-a').length,4);assert.throws(()=>assets.verify(result.assetCatalog,'owner-b'),/expired/);
    const bindings=Object.fromEntries(result.elements.map(node=>[node.props.assetId,{src:'data:image/png;base64,AA==',name:'Test',source:{credit:'Test source'}}]));
    assert.equal(plans.prepare(result,source,scope,'auto',bindings).draft.order.length,4);
    assert.equal(JSON.stringify(proposal),original);assert.equal(JSON.stringify(source),before);

    searches=[];calls=0;global.fetch=async()=>native(++calls===1?{kind:'tool',message:'Inspect relevant images.',tool:{name:'search_assets',source:'photos',query:'art'}}:{...proposal,elements:[image('art',1)]});
    const reused=await service.complete({message:'Include artwork.',context,history:[]},undefined,{userId:'owner-a'});
    assert.equal(calls,2);assert.deepEqual(searches,['art'],'automatic placement reuses an explicit tool result');assert.equal(reused.elements[0].props.assetId,'media:photos:art-1');
    searches=[];calls=0;global.fetch=async()=>{calls++;return native({...proposal,elements:[image('art',7)]});};
    await assert.rejects(service.complete({message:'Unavailable image.',context,history:[]}),/No matching automatic image/);assert.equal(calls,2);assert.deepEqual(searches,['art'],'the bounded correction reuses completed lookup results');

    // Reproduce a source-local AbortError (the outer request is still alive).
    const originalItems=require.cache[mediaPath].exports.items;
    let sourceUnavailable=true,sourceCalls=[];
    require.cache[mediaPath].exports.items=async query=>{
      sourceCalls.push(query.q);if(sourceUnavailable&&query.q==='art')throw new DOMException('This operation was aborted','AbortError');
      return originalItems(query);
    };
    calls=0;global.fetch=async()=>{calls++;return native(proposal);};
    const retryInput={message:'Use relevant pictures automatically.',context,history:[]};let receipt;
    await assert.rejects(service.complete(retryInput,undefined,{userId:'owner-a'}),error=>{
      assert.equal(error.stage,'image-search');assert.equal(error.retryable,true);assert.equal(error.status,503);
      assert(!error.message.includes('aborted'));receipt=error.imageRecovery;assert(receipt);return true;
    });assert.equal(calls,1,'an image-source timeout must not regenerate a valid design');
    sourceUnavailable=false;global.fetch=async()=>{throw Error('Image-only retry must not call the model');};
    const retried=await service.complete({...retryInput,imageRecovery:receipt},undefined,{userId:'owner-a'});
    assert.equal(retried.elements[0].props.assetId,'media:photos:art-0');assert.equal(sourceCalls.filter(query=>query==='nature').length,1,'completed parallel searches survive the image retry');
    for(const bad of [{...retryInput,imageRecovery:{...receipt,proposal:{...receipt.proposal,title:'tampered'}}},{...retryInput,message:'Another request',imageRecovery:receipt}])await assert.rejects(service.complete(bad,undefined,{userId:'owner-a'}),/expired|no longer matches/);
    await assert.rejects(service.complete({...retryInput,imageRecovery:receipt},undefined,{userId:'owner-b'}),/expired|no longer matches/);
    const nativeNow=Date.now;try{Date.now=()=>nativeNow()+600001;await assert.rejects(service.complete({...retryInput,imageRecovery:receipt},undefined,{userId:'owner-a'}),/expired/);}finally{Date.now=nativeNow;}
    require.cache[mediaPath].exports.items=originalItems;

    // Existing-image replacement honors selection and keeps its geometry.
    searches=[];global.fetch=async()=>native({kind:'proposal',operation:'edit',message:'Replace the selected image.',updates:[{id:'existing',props:{assetQuery:{source:'photos',query:'nature'}}}]});
    const selected=contexts.build(source,{scope:{...scope,ids:['existing']}});
    const replaced=await service.complete({message:'Replace with a nature photograph.',context:selected,history:[]},undefined,{userId:'owner-a'});
    assert.equal(replaced.updates[0].props.assetId,'media:photos:nature-0');assert.deepEqual(Object.keys(replaced.updates[0].props),['assetId']);
    searches=[];calls=0;global.fetch=async()=>{calls++;return native(proposal);};
    await assert.rejects(service.complete({message:'Insert outside selection.',context:selected,history:[]}),/scope|insertion/i);assert.equal(searches.length,0);
    calls=0;await assert.rejects(service.complete({message:'Review only.',context:{...context,scope:{...scope,task:'review'}},history:[]}),/read-only/);assert.equal(searches.length,0);assert.equal(calls,1);
    for(const props of [{assetQuery:{source:'photos',query:'art'},assetId:'local:already'},{assetQuery:{source:'web',query:'art'}},{assetQuery:{source:'photos',query:'art',index:-1}},{assetQuery:{source:'photos',query:'art',url:'http://localhost'}}])assert.throws(()=>auto.inspect({...proposal,elements:[{...image('art'),props:{...image('art').props,...props}}]},context),/assetQuery/);
    assert.throws(()=>auto.inspect({...proposal,elements:[{...image('art'),type:'rect'}]},context),/assetQuery/);
    searches=[];global.fetch=async()=>native({...proposal,elements:[{...image('art'),props:{...image('art').props,src:'https://example.org/arbitrary.png'}}]});
    await assert.rejects(service.complete({message:'Image query cannot bypass native validation.',context,history:[]}),/unsupported change/);assert.equal(searches.length,0);
    const queryPlan=auto.inspect(proposal,context);let active=0,maxActive=0;
    await auto.resolve(queryPlan.requests,async tool=>{active++;maxActive=Math.max(maxActive,active);await new Promise(resolve=>setTimeout(resolve,5));active--;return [{id:tool.query+'-0'},{id:tool.query+'-1'}];});
    assert.equal(maxActive,2,'independent queries run concurrently and repeated queries are deduplicated');
    await assert.rejects(auto.resolve(auto.inspect(proposal,context).requests,async()=>[]),/No matching automatic image/);
    const controller=new AbortController(),reason=Error('Stopped auto images');
    await assert.rejects(auto.resolve(auto.inspect(proposal,context).requests,async()=>{controller.abort(reason);return [];},controller.signal),error=>error===reason);
    searches=[];global.fetch=async()=>native({...proposal,elements:['one','two','three','four'].map(query=>image(query))});
    await assert.rejects(service.complete({message:'Too many searches.',context,history:[]}),/search limit/);assert.equal(searches.length,0);
    console.log('Automatic images: one model call, deduplicated/concurrent searches, signed sources, native IDs, selected replacement, preflight scope/read-only guards, limits, missing results, source-local abort recovery without regeneration, owner/context/expiry guards and cancellation passed');
  } finally {global.fetch=oldFetch;keys.forEach(key=>saved[key]===undefined?delete process.env[key]:process.env[key]=saved[key]);if(oldMedia)require.cache[mediaPath]=oldMedia;else delete require.cache[mediaPath];}
})().catch(error=>{console.error(error);process.exitCode=1;});
