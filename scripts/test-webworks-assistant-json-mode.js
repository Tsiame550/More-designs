'use strict';
const assert = require('node:assert/strict');
const service = require('../src/lib/webworksAssistant');
const plans = require('../js/webworks-assistant-plan');

const source = {page:'json-check',width:1440,height:900,breakpoint:'desktop',html:null,order:['button'],elements:{
  button:{id:'button',type:'rect',label:'CTA button',text:'Enroll now',x:20,y:20,width:200,height:60,fill:'#0000ff',textColor:'#ffffff'},
}};
const scope = {task:'edit',ids:[],replace:false};
const input = {message:'Change the selected button to Get started, blue background, white text. Duplicate it 180 pixels right and label the copy Learn more.',history:[],context:{scope}};
const proposal = {kind:'proposal',operation:'batch',message:'Preview both button changes.',steps:[
  {operation:'edit',updates:[{id:'button',props:{text:'Get started',fill:'#2563eb',textColor:'#ffffff'}}]},
  {operation:'duplicate',action:{ids:['button'],dx:180,dy:0},as:'copy'},
  {operation:'edit',updates:[{id:'$copy',props:{text:'Learn more'}}]},
]};
const response = plan => ({ok:true,json:async()=>({status:'completed',steps:[{type:'model_output',content:[{type:'text',text:JSON.stringify(plan)}]}]})});

(async()=>{
  const keys=['NEON_AI_GATEWAY_BASE_URL','NEON_AI_GATEWAY_TOKEN','WEBWORKS_AI_API_KEY','GEMINI_API_KEY','GEMINI_MODEL','GEMINI_AI_MODEL'];
  const saved=Object.fromEntries(keys.map(key=>[key,process.env[key]])), originalFetch=global.fetch;
  try {
    keys.forEach(key=>delete process.env[key]);
    process.env.GEMINI_API_KEY='offline-json-mode-key';
    process.env.GEMINI_MODEL='gemini-3.1-flash-lite';
    let calls=0, schemaRejections=0;
    // Model the reported provider boundary: a compiled editor schema is rejected
    // before generation, while the earlier JSON-only Interactions format works.
    global.fetch=async(url,options)=>{
      calls++;
      const body=JSON.parse(options.body);
      assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/interactions');
      assert.equal(body.model,'gemini-3.1-flash-lite');
      if (body.response_format.schema) {
        schemaRejections++;
        return {ok:false,status:400,json:async()=>({error:{status:'INVALID_ARGUMENT',message:'response_format.schema is too complex for serving'}})};
      }
      assert.deepEqual(body.response_format,{type:'text',mime_type:'application/json'});
      return response(proposal);
    };
    const before=JSON.stringify(source), result=await service.complete(input);
    const preview=plans.prepare(result,source,scope,'json-check');
    assert.equal(calls,1,'no failed grammar-compilation request should precede generation');
    assert.equal(schemaRejections,0);
    assert.equal(preview.draft.elements.button.text,'Get started');
    assert.equal(preview.draft.elements.button.textColor,'#ffffff');
    const copied=Object.values(preview.draft.elements).find(node=>node.id!=='button');
    assert.equal(copied.text,'Learn more'); assert.equal(copied.x,200);
    assert.equal(copied.fill,'#2563eb'); assert.equal(JSON.stringify(source),before);

    // JSON mode still requires our property validator, even inside a batch.
    calls=0;
    global.fetch=async(_url,options)=>{
      calls++;
      const body=JSON.parse(options.body), request=JSON.parse(body.input);
      assert.deepEqual(body.response_format,{type:'text',mime_type:'application/json'});
      if (calls===1) {
        const invalid=JSON.parse(JSON.stringify(proposal));
        invalid.steps[0].updates[0].props.onclick='runUntrustedCode()';
        return response(invalid);
      }
      assert.match(request.validation_feedback,/unsupported change: onclick/);
      return response(proposal);
    };
    const corrected=await service.complete(input);
    assert.equal(calls,2);
    assert.equal(plans.prepare(corrected,source,scope,'corrected').draft.elements.button.text,'Get started');

    // Repeated invalid properties fail after one correction, without a draft.
    calls=0;
    global.fetch=async()=>{calls++;return response({kind:'proposal',message:'Invalid edit.',operation:'edit',updates:[{id:'button',props:{textColor:'white'}}]});};
    await assert.rejects(service.complete(input),/unsupported color/);
    assert.equal(calls,2);

    // Operation permissions are local too; the provider cannot grant insertion
    // or page replacement through the lack of a request schema.
    const inserted={kind:'proposal',message:'Unscoped insertion.',operation:'insert',elements:[{type:'text',props:{x:0,y:0,width:100,height:40,text:'New'}}]};
    const replaced={...inserted,operation:'replace'};
    for (const invalid of [inserted,{kind:'proposal',operation:'batch',message:'Unscoped steps.',steps:[{operation:'edit',updates:[{id:'button',props:{text:'Login'}}]},{operation:'insert',elements:inserted.elements}]}]) {
      calls=0;
      global.fetch=async()=>{calls++;return response(invalid);};
      await assert.rejects(service.complete({...input,context:{scope:{...scope,ids:['button']}}}),/outside the current scope/);
      assert.equal(calls,2);
    }
    global.fetch=async()=>response(replaced);
    await assert.rejects(service.complete(input),/outside the current scope/);
    for(const breakpoint of ['tablet','mobile']) {
      calls=0;
      global.fetch=async(_url,options)=>{
        calls++;const payload=JSON.parse(options.body),data=JSON.parse(payload.input);
        assert(data.context.capabilities.operations.includes('insert'));
        assert(!data.context.capabilities.operations.includes('delete'));
        assert.equal(data.context.capabilities.canInsertImages,true);
        return response(inserted);
      };
      const result=await service.complete({...input,context:{scope:{...scope,ids:[]},page:{id:'device',breakpoint,width:breakpoint==='mobile'?390:768}}});
      assert.equal(result.kind,'proposal');assert.equal(calls,1,'device creation is a real provider proposal, not a read-only error');
      const snap={page:'device',breakpoint,width:breakpoint==='mobile'?390:768,height:1024,elements:{},deviceElements:{},order:[],links:[]};
      const contexts=require('../js/webworks-assistant-context'),checks=require('../js/webworks-assistant-check');
      const draft=plans.prepare(result,snap,scope,'device-review').draft;
      global.fetch=async()=>response({verdict:'ready',message:'The device draft meets the request.',requirements:[{description:'Native creation on the active device',status:'met',layerIds:['device-review-1']}],notes:[]});
      const review=await service.review({message:'Create this design.',history:[],context:contexts.build(snap,{scope}),afterContext:contexts.build(draft,{scope:{...scope,task:'review'}}),proposal:result,analysis:checks.analyze(plans.displaySnapshot(snap),plans.displaySnapshot(draft))});
      assert.equal(review.verdict,'ready','the real review adapter accepts supported device proposals');
    }
    for (const context of [{scope:{...scope,task:'review'}},{scope,page:{importedHtml:true}}]) {
      calls=0;
      global.fetch=async()=>{calls++;return response(proposal);};
      await assert.rejects(service.complete({...input,context}),context.page?.importedHtml?/imported HTML/:/read-only/);
      assert.equal(calls,1,'read-only violations never trigger a repair generation');
    }

    // Unrelated provider settings errors are still reported, not hidden behind
    // extra retries, a different model or another provider.
    calls=0;
    global.fetch=async()=>{calls++;return {ok:false,status:400,json:async()=>({error:{message:'Invalid generation_config. offline-json-mode-key'}})};};
    await assert.rejects(service.complete(input),error=>{
      assert.match(error.message,/Provider HTTP 400/);
      assert.match(error.providerDiagnostic,/generation_config/);
      assert(!error.providerDiagnostic.includes('offline-json-mode-key'));
      assert(!JSON.stringify(error).includes('generation_config'));
      return true;
    });
    assert.equal(calls,1);
    assert.equal(JSON.stringify(source),before);
  } finally {
    global.fetch=originalFetch;
    keys.forEach(key=>saved[key]===undefined?delete process.env[key]:process.env[key]=saved[key]);
  }
  console.log('Gemini JSON mode: no compiled editor schema, reported button batch, local property/scope/read-only checks, bounded correction and honest provider errors passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
