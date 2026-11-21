'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const service=require('../src/lib/webworksAssistant');
const jsonReplies=require('../src/lib/webworksAssistantJson');
const plans=require('../js/webworks-assistant-plan');
const contexts=require('../js/webworks-assistant-context');
const check=require('../js/webworks-assistant-check');
const scope={task:'edit',ids:[],replace:false};
const source={page:'school-check',width:1440,height:900,html:null,breakpoint:'desktop',elements:{},order:[],links:[]};
const context=contexts.build(source,{scope,assets:[{id:'school-photo',name:'School photograph',width:600,height:400}]});
const message='Create a professional school landing page.';
// A regression fixture only; production composition remains model-directed.
const proposal=require('./fixtures/webworks-full-page');
const original=JSON.stringify(source);
const native=(text,status='completed')=>({ok:true,json:async()=>({status,steps:[{type:'model_output',content:[{type:'text',text}]}]})});
const image={mimeType:'image/png',data:fs.readFileSync('scripts/fixtures/webworks-vision.png').toString('base64'),width:256,height:160,bounds:{x:0,y:0,width:1440,height:900},label:'Canvas'};
const input={message,history:[{role:'user',content:'Preserve my existing work.'}],context,visual:{status:'available',images:[image]}};

(async()=>{
  const keys=['NEON_AI_GATEWAY_BASE_URL','NEON_AI_GATEWAY_TOKEN','WEBWORKS_AI_API_KEY','WEBWORKS_AI_MODEL','WEBWORKS_AI_BASE_URL','GEMINI_API_KEY','GEMINI_MODEL','WEBWORKS_AI_VISION'];
  const saved=Object.fromEntries(keys.map(key=>[key,process.env[key]])),fetchBefore=global.fetch;
  try {
    keys.forEach(key=>delete process.env[key]);process.env.GEMINI_API_KEY='offline-format-key';process.env.GEMINI_MODEL='gemini-3.1-flash-lite';
    for(const broken of ['{"kind":"proposal","elements":[',JSON.stringify(proposal).replace('"height":1500','"height":1500,'),'', '[]']) {
      let calls=0,first;
      global.fetch=async(url,options)=>{
        calls++;const payload=JSON.parse(options.body),data=JSON.parse(payload.input[0].text);
        assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/interactions');assert.equal(payload.model,'gemini-3.1-flash-lite');assert(!payload.response_format.schema);
        assert.equal(payload.input.filter(part=>part.type==='image').length,1);assert.equal(data.request,message);
        assert.deepEqual(data.history,input.history);assert.equal(data.context.scope.replace,false);
        if(calls===1){first=payload;return native(broken);}
        assert.equal(payload.system_instruction,first.system_instruction);assert.equal(payload.generation_config.max_output_tokens,first.generation_config.max_output_tokens);
        assert.match(data.response_format_feedback.instruction,/Regenerate the entire response/);assert.equal(data.context.assetCatalog[0].id,'local:school-photo');
        return native(JSON.stringify(proposal));
      };
      const recovered=await service.complete(input);assert.equal(calls,2);
      const draft=plans.prepare(recovered,source,scope,'school').draft;
      assert.equal(draft.order.length,4);assert.equal(draft.height,1500);assert.equal(JSON.stringify(source),original);
      assert.equal(draft.elements['school-1'].children[0].fontWeight,700);
      assert.equal(draft.elements['school-3'].children[0].fontWeight,700);
      assert.equal(draft.elements['school-6'].children[0].fontWeight,600);
      assert.equal(draft.elements['school-8'].children[0].fontWeight,400,'CSS weights must work even after the one JSON repair is spent');
    }
    // Complete formatting wrappers are lossless; ambiguous or truncated data is never guessed.
    const encoded=JSON.stringify(proposal);
    for(const wrapped of ['Here is your page:\n'+encoded+'\nReady to preview.', '```JSON\n'+encoded+'\n```',JSON.stringify(encoded)]) {
      let calls=0;global.fetch=async()=>{calls++;return native(wrapped);};
      assert.equal((await service.complete(input)).kind,'proposal');assert.equal(calls,1);
    }
    for(const invalid of ['prefix {"a":1} {"b":2}', 'prefix {"a":[1}', 'prefix {"a":1} {', '```json\n{"a":1,}\n```'])assert.throws(()=>jsonReplies.parseReply(invalid));
    const quoted={text:'quoted } [ and "text"'};assert.deepEqual(jsonReplies.parseReply('Result: '+JSON.stringify(quoted)),quoted);
    let directCalls=0;
    global.fetch=async()=>{directCalls++;return native(JSON.stringify(proposal));};
    const direct=await service.complete(input);
    assert.equal(directCalls,1,'valid CSS weights do not need another provider request');
    assert.equal(plans.prepare(direct,source,scope,'direct').draft.elements['direct-1'].children[0].fontWeight,700);
    let calls=0;global.fetch=async()=>{calls++;return native('{"kind":');};
    await assert.rejects(service.complete(input),error=>{assert.equal(error.code,'INVALID_JSON');assert(!JSON.stringify(error).includes('rejectedReply'));return true;});assert.equal(calls,2);

    // Format and structural fixes share one budget, in either order.
    const unsafe={...proposal,elements:[{type:'text',props:{x:0,y:0,width:100,height:40,text:'Unsafe',onclick:'execute()'}}]};
    for(const replies of [['{"kind":',JSON.stringify(unsafe)],[JSON.stringify(unsafe),'{"kind":']]) {
      calls=0;global.fetch=async()=>native(replies[Math.min(calls++,1)]);
      await assert.rejects(service.complete(input),/unsupported change|invalid JSON/);assert.equal(calls,2);
    }
    const readOnly={...input,context:{...context,scope:{...scope,task:'review'}}};
    calls=0;global.fetch=async()=>{calls++;return native(JSON.stringify(proposal));};await assert.rejects(service.complete(readOnly),/read-only/);assert.equal(calls,1);
    for(const status of [400,401,403,404,429]) {
      calls=0;global.fetch=async()=>{calls++;return {ok:false,status,json:async()=>({error:{status:'REJECTED'}})};};
      await assert.rejects(service.complete(input),/Provider HTTP/);assert.equal(calls,1,'provider/settings errors are not JSON repairs');
    }
    calls=0;global.fetch=async()=>++calls===1?native('', 'incomplete'):native(JSON.stringify(proposal));assert.equal((await service.complete(input)).kind,'proposal');assert.equal(calls,2);

    const controller=new AbortController(),reason=Error('Stop before format recovery');calls=0;
    global.fetch=async()=>{calls++;return {ok:true,json:async()=>{controller.abort(reason);return {status:'completed',steps:[]};}};};
    await assert.rejects(service.complete(input,controller.signal),error=>error===reason);assert.equal(calls,1);
    const oversized=jsonReplies.failure('INVALID_JSON','Invalid JSON','x'.repeat(100000));assert.equal(oversized.rejectedReply.length,12000);assert(!JSON.stringify(oversized).includes('xxxx'));

    // Repair after a tool reply retains the actual available references, and
    // does not repeat a completed search or permit invented image URLs.
    const withImage={...proposal,elements:[...proposal.elements,{type:'image',props:{assetId:'local:school-photo',alt:'School photograph',x:760,y:190,width:600,height:400}}]};
    const replies=[native(JSON.stringify({kind:'tool',tool:{name:'search_assets',source:'uploads',query:'School'}})),native('{"kind":'),native(JSON.stringify(withImage))];calls=0;
    global.fetch=async(_url,options)=>{const payload=JSON.parse(options.body),data=JSON.parse(payload.input[0].text);if(calls===2){assert.equal(data.tool_results.length,1);assert.equal(data.tool_results[0].results[0].id,'local:school-photo');}return replies[calls++];};
    const assetPlan=await service.complete(input);assert.equal(calls,3);
    assert(plans.prepare(assetPlan,source,scope,'image',{'local:school-photo':{name:'School photo',src:'data:image/png;base64,'+image.data}}).draft.order.length===5);

    const prepared=plans.prepare(proposal,source,scope,'review');
    const reviewInput={...input,proposal,afterContext:contexts.build(prepared.draft,{scope:{task:'review',ids:[],replace:false}}),analysis:check.analyze(source,prepared.draft),afterVisual:input.visual};
    const ready={verdict:'ready',message:'The page has the requested editable sections.',requirements:[{description:'Page composition',status:'met',layerIds:['review-1']}],notes:[]};calls=0;
    global.fetch=async(_url,options)=>{const payload=JSON.parse(options.body),data=JSON.parse(payload.input[0].text);assert.equal(payload.input.filter(part=>part.type==='image').length,2);assert.equal(data.purpose,'draft_review');assert.deepEqual(data.analysis,reviewInput.analysis);return ++calls===1?native('{"verdict":'):native(JSON.stringify(ready));};
    assert.equal((await service.review(reviewInput)).verdict,'ready');assert.equal(calls,2);

    process.env.WEBWORKS_AI_API_KEY='offline-compatible';process.env.WEBWORKS_AI_MODEL='compatible-model';calls=0;
    global.fetch=async(_url,options)=>{const payload=JSON.parse(options.body);assert.equal(payload.messages.length,3);const data=JSON.parse(payload.messages.at(-1).content);assert.equal(data.request,message);if(calls)assert(data.response_format_feedback);return {ok:true,json:async()=>({choices:[{finish_reason:calls++===0?'length':'stop',message:{content:JSON.stringify(proposal)}}]})};};
    assert.equal((await service.complete({...input,visual:undefined})).kind,'proposal');assert.equal(calls,2);
    assert.equal(JSON.stringify(source),original);
    console.log('AI JSON recovery: complete school-page fixture, strict malformed-output rejection, one shared repair, original context/images/assets, truncation, review/compatible-provider recovery, policy guards and cancellation passed');
  } finally {global.fetch=fetchBefore;keys.forEach(key=>saved[key]===undefined?delete process.env[key]:process.env[key]=saved[key]);}
})().catch(error=>{console.error(error);process.exitCode=1;});
