'use strict';
const assert=require('node:assert/strict');
const service=require('../src/lib/webworksAssistant'),probe=require('./probe-webworks-gemini');
const adapter=require('../src/lib/webworksGeminiContent');
const {read}=require('../src/lib/webworksGeminiStream');
const fs=require('node:fs');
const native=value=>({ok:true,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{thought:true,text:'PRIVATE REASONING'},{text:JSON.stringify(value)}]}}]})});
(async()=>{
  const keys=['NEON_AI_GATEWAY_BASE_URL','NEON_AI_GATEWAY_TOKEN','WEBWORKS_AI_API_KEY','WEBWORKS_AI_MODEL','WEBWORKS_AI_BASE_URL','GEMINI_API_KEY','GEMINI_MODEL','GEMINI_API','GEMINI_STREAM','WEBWORKS_AI_VISION'];
  const saved=Object.fromEntries(keys.map(key=>[key,process.env[key]])),oldFetch=global.fetch;
  try {
    keys.forEach(key=>delete process.env[key]);process.env.GEMINI_API_KEY='private-content-key';process.env.GEMINI_MODEL='gemini-3.1-flash-lite';process.env.GEMINI_API='generate-content';
    const image={mimeType:'image/png',data:fs.readFileSync('scripts/fixtures/webworks-vision.png').toString('base64'),width:256,height:160,bounds:{x:0,y:0,width:1440,height:900},label:'Canvas'};
    const context={page:{id:'page',width:1440,height:900,breakpoint:'desktop'},scope:{task:'edit',ids:[],replace:false},elements:[],assets:[]};
    const plan={kind:'proposal',operation:'insert',message:'Editable heading.',elements:[{type:'text',props:{text:'Welcome',x:40,y:40,width:400,height:80,fontSize:48}}]};let calls=0;
    global.fetch=async(url,options)=>{
      calls++;assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:streamGenerateContent?alt=sse');
      const body=JSON.parse(options.body);assert.equal(body.generationConfig.responseMimeType,'application/json');assert.equal(body.generationConfig.maxOutputTokens,8192);assert(body.systemInstruction.parts[0].text);
      assert.equal(options.headers['x-goog-api-key'],'private-content-key');assert.equal(options.headers['Api-Revision'],undefined);
      assert.equal(body.contents[0].parts[1].inlineData.data,image.data);assert.equal(body.contents[0].parts[1].inlineData.mimeType,'image/png');
      assert.equal(JSON.parse(body.contents[0].parts[0].text).request,'Create a welcome heading.');return native(plan);
    };
    const result=await service.complete({message:'Create a welcome heading.',history:[],context,visual:{status:'available',images:[image]}});assert.equal(result.operation,'insert');assert.equal(calls,1);assert(!JSON.stringify(result).includes('PRIVATE REASONING'));
    const text=JSON.stringify(plan),packets=[{candidates:[{content:{parts:[{thought:true,text:'PRIVATE REASONING'}]}}]},{candidates:[{content:{parts:[{text:text.slice(0,20)}]}}]},{candidates:[{finishReason:'STOP',content:{parts:[{text:text.slice(20)}]}}]}];
    const streamed=await read(new Response(packets.map(row=>'data: '+JSON.stringify(row)+'\n\n').join('')),undefined,undefined,'generate-content');assert.equal(streamed.steps[0].content[0].text,text);assert(!JSON.stringify(streamed).includes('PRIVATE REASONING'));
    await assert.rejects(read(new Response('data: '+JSON.stringify(packets[1])+'\n\n'),undefined,undefined,'generate-content'),/did not finish/);
    assert.equal(adapter.decode({candidates:[{finishReason:'MAX_TOKENS',content:{parts:[{text:'partial'}]}}]}).status,'incomplete');
    process.env.GEMINI_STREAM='false';assert.equal(service.config().geminiStream,false);
    global.fetch=async(url,options)=>{assert(url.endsWith(':generateContent'));assert(!url.includes('alt=sse'));return native(plan);};
    assert.equal((await service.complete({message:'Non-streamed design.',history:[],context})).kind,'proposal');
    process.env.GEMINI_API='interactions';
    global.fetch=async(url,options)=>{assert(url.endsWith('/interactions'));assert.equal(JSON.parse(options.body).stream,false);return {ok:true,json:async()=>({status:'completed',steps:[{type:'model_output',content:[{type:'text',text:JSON.stringify(plan)}]}]})};};
    assert.equal((await service.complete({message:'Non-streamed design.',history:[],context})).kind,'proposal');
    process.env.GEMINI_API='typo';calls=0;global.fetch=async()=>{calls++;throw Error('No request allowed');};await assert.rejects(service.complete({message:'Hi',history:[],context}),/Set GEMINI_API/);assert.equal(calls,0);
    const logs=[],cfg={gemini:true,base:'https://generativelanguage.googleapis.com/v1beta',model:'gemini-3.1-flash-lite',token:'private-content-key'};calls=0;
    const fetcher=async(url,options)=>{calls++;assert.equal(options.headers['x-goog-api-key'],cfg.token);return url.endsWith('/interactions')?{ok:false,status:503}: {...native({ok:true}),status:200};};
    assert.equal(await probe({cfg,fetcher,log:line=>logs.push(line)}),0);assert.equal(calls,2);assert(logs.some(line=>line.includes('GEMINI_API=generate-content')));assert(!logs.join('\n').includes(cfg.token));assert.equal(process.env.GEMINI_API,'typo','probe never edits configuration');
    logs.length=0;assert.equal(await probe({cfg,fetcher:async url=>url.endsWith('/interactions')?{ok:false,status:503}:new Response('data: '+JSON.stringify({candidates:[{finishReason:'STOP',content:{parts:[{text:'{"ok":true}'}]}}]})+'\n\n',{headers:{'content-type':'text/event-stream'}}),log:line=>logs.push(line)}),0);assert(logs.some(line=>line.includes('Generate Content: HTTP 200')));
    logs.length=0;calls=0;assert.equal(await probe({cfg,fetcher:async()=>{calls++;return {ok:false,status:503};},log:line=>logs.push(line)}),1);assert.equal(calls,2);assert(logs.some(line=>line.includes('Neither endpoint')));
    logs.length=0;calls=0;
    assert.equal(await probe({cfg,streaming:false,fetcher:async(url,options)=>{
      calls++;if(url.endsWith('/interactions')){assert.equal(JSON.parse(options.body).stream,false);return {ok:false,status:503};}
      assert(url.endsWith(':generateContent'));return {...native({ok:true}),status:200};
    },log:line=>logs.push(line)}),0);assert.equal(calls,2);assert(logs.some(line=>line.includes('GEMINI_STREAM=false')));assert.equal(process.env.GEMINI_STREAM,'false');
    logs.length=0;assert.equal(await probe({cfg,streaming:false,fetcher:async()=>new Response(JSON.stringify({error:{code:503,message:'Capacity unavailable. '+cfg.token+' '+encodeURIComponent(cfg.token)+' https://example.org/?key='+cfg.token}}),{status:503,headers:{'content-type':'application/json'}}),log:line=>logs.push(line)}),1);
    assert(logs.some(line=>line.includes('Capacity unavailable')));assert(!logs.join('\n').includes(cfg.token));assert(!logs.join('\n').includes('https://example.org'));
    console.log('Gemini surface: explicit endpoint selection, same key/model, JSON/vision mapping, thought filtering, streamed/truncated output, bounded parallel probe, no automatic configuration changes and secret-safe results passed');
  } finally {global.fetch=oldFetch;keys.forEach(key=>saved[key]===undefined?delete process.env[key]:process.env[key]=saved[key]);}
})().catch(error=>{console.error(error);process.exitCode=1;});
