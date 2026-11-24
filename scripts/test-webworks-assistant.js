'use strict';
const assert = require('node:assert/strict');
const plans = require('../js/webworks-assistant-plan');
const original = { page: 'home', width: 1440, height: 900, html: null, breakpoint: 'desktop', order: ['title', 'frame'], elements: { title: { id: 'title', type: 'text', text: 'Original', width: 400, height: 100, x: 80, y: 80 }, frame: { id: 'frame', type: 'frame', locked: true, children: [{ id: 'child', type: 'text', text: 'Locked child' }] } } };
const scope = { task: 'edit', ids: ['title'], replace: false };
const edit = (id, props) => ({ kind: 'proposal', operation: 'edit', updates: [{ id, props }] });
const prepared = plans.prepare(edit('title', { text: 'Proposed', fontSize: 56 }), original, scope, 'test');
assert.equal(original.elements.title.text, 'Original', 'preview cannot mutate its source');
assert.equal(prepared.draft.elements.title.text, 'Proposed');
assert.equal(prepared.changes.length, 1);
assert.throws(() => plans.prepare(edit('child', { text: 'Changed' }), original, { ...scope, ids: [] }, 'test'), /locked/);
assert.throws(() => plans.prepare(edit('frame', { x: 10 }), original, scope, 'test'), /outside/);
assert.throws(() => plans.prepare(edit('title', { onclick: 'alert(1)' }), original, scope, 'test'), /unsupported/);
assert.throws(() => plans.prepare(edit('title', { fontSize: Infinity }), original, scope, 'test'), /range/);
assert.throws(() => plans.prepare(edit('title', { fill: 'url(https://example.com)' }), original, scope, 'test'), /color/);
assert.throws(() => plans.prepare(edit('title', { text: 'Changed' }), original, { ...scope, task: 'review' }, 'test'), /read-only/);
assert.throws(() => plans.prepare(edit('title', { text: 'Changed' }), { ...original, html: '<h1>Imported</h1>' }, scope, 'test'), /imported HTML/);
assert.throws(() => plans.prepare(edit('title', { text: 'Changed' }), { ...original, breakpoint: 'mobile' }, scope, 'test'), /device layout is missing/);
const composition = { kind: 'proposal', operation: 'insert', elements: [{ type: 'frame', props: { x: 0, y: 900, width: 1440, height: 400, label: 'New section' }, children: [{ type: 'text', props: { x: 40, y: 40, width: 500, height: 100, text: 'A new idea' } }] }], height: 1300 };
const created = plans.prepare(composition, original, { task: 'create', ids: [], replace: false }, 'new');
assert.equal(created.draft.elements.title.text, 'Original');
assert.equal(created.draft.elements['new-1'].children[0].text, 'A new idea');
assert.equal(created.draft.height, 1300);
for (const type of ['text','rect','ellipse']) {
  const leafPlan={kind:'proposal',operation:'insert',elements:[{type,props:{x:0,y:0,width:200,height:80,text:'Banking'},children:[]}]};
  const before=JSON.stringify(leafPlan);
  const leafDraft=plans.prepare(leafPlan,original,{task:'create',ids:[],replace:false},'leaf').draft;
  assert.equal(leafDraft.elements['leaf-1'].type,type);
  assert.equal(leafDraft.elements['leaf-1'].children,undefined,'an empty child list adds no container semantics');
  assert.equal(JSON.stringify(leafPlan),before,'accepting an empty list must not mutate the provider plan');
  for (const children of [null,{},'invalid']) assert.throws(()=>plans.validateShape({...leafPlan,elements:[{...leafPlan.elements[0],children}]}),/Only frames/);
}
assert.throws(() => plans.prepare({ ...composition, operation: 'replace' }, original, { task: 'create', ids: [], replace: false }, 'test'), /explicit permission/);
assert.throws(() => plans.prepare({ ...composition, operation: 'replace' }, original, { task: 'create', ids: [], replace: true }, 'test'), /locked/);
assert.throws(() => plans.prepare(composition, original, scope, 'test'), /Whole page/);
assert.equal(plans.fingerprint(original), plans.fingerprint(JSON.parse(JSON.stringify(original))));

// A model may use CSS absolute weights. Preview and Apply must store numeric
// weights for both edits and nested insertions, without rewriting the response.
for (const [value, expected] of [[100,100],[900,900],[450.5,450.5],['100',100],['900',900],[' 700 ',700],['450.5',450.5],['normal',400],['BOLD',700]]) {
  const proposal = edit('title',{fontWeight:value}), before = JSON.stringify(proposal);
  const draft = plans.prepare(proposal,original,scope,'weight').draft;
  assert.equal(draft.elements.title.fontWeight,expected);
  assert.equal(JSON.stringify(proposal),before);
  const inserted = structuredClone(composition);
  inserted.elements[0].children[0].props.fontWeight = value;
  const insertedBefore = JSON.stringify(inserted);
  assert.equal(plans.prepare(inserted,original,{...scope,ids:[]},'weight').draft.elements['weight-1'].children[0].fontWeight,expected);
  assert.equal(JSON.stringify(inserted),insertedBefore);
}
for (const value of [0,99,901,Infinity,NaN,null,true,{},[700],'','700px','700; color:red','bolder','lighter','inherit','initial','semibold','1e3','0x2bc','999']) {
  assert.throws(()=>plans.prepare(edit('title',{fontWeight:value}),original,scope,'invalid-weight'),/fontWeight.*100 to 900/);
  const inserted = structuredClone(composition);
  inserted.elements[0].children[0].props.fontWeight = value;
  assert.throws(()=>plans.prepare(inserted,original,{...scope,ids:[]},'invalid-weight'),/fontWeight.*100 to 900/);
}
assert.throws(()=>plans.prepare(edit('title',{fontSize:'48'}),original,scope,'strict'),/fontSize.*range/,'other numeric properties remain strict');
const alreadyBold=structuredClone(original);alreadyBold.elements.title.fontWeight=700;
assert.throws(()=>plans.prepare(edit('title',{fontWeight:'bold'}),alreadyBold,scope,'noop-weight'),error=>error.code==='NO_DESIGN_CHANGE','equivalent CSS spelling is not a design change');
const weightedBatch = {kind:'proposal',operation:'batch',steps:[
  {operation:'insert',elements:structuredClone(composition.elements),height:composition.height,as:'section'},
  {operation:'edit',updates:[{id:'$section:0/0',props:{fontWeight:'bold'}}]},
  {operation:'duplicate',action:{ids:['$section'],dx:500,dy:0}},
]};
const batchWeights = plans.prepare(weightedBatch,original,{...scope,ids:[]},'weights').draft;
const weightedSections = batchWeights.order.filter(id=>id.startsWith('weights-')).map(id=>batchWeights.elements[id]);
assert.equal(weightedSections.length,2);
assert(weightedSections.every(node=>node.children[0].fontWeight===700),'batch aliases and duplication preserve the normalized weight');
assert.throws(()=>plans.prepare(edit('child',{fontWeight:'bold'}),original,{...scope,ids:[]},'locked-weight'),/locked/);
assert.throws(()=>plans.prepare(edit('title',{fontWeight:'bold'}),original,{...scope,task:'ask'},'readonly-weight'),/read-only/);
assert.equal(original.elements.title.fontWeight,undefined,'normalization never changes the current design');
for(const bp of ['tablet','mobile']) {
  const device=structuredClone(original);device.breakpoint=bp;device.width=bp==='tablet'?768:390;device.autoFit=false;
  device.elements.title.responsive={tablet:{x:24},mobile:{x:16}};
  device.deviceElements=structuredClone(device.elements);
  device.deviceElements.title={...device.elements.title,...device.elements.title.responsive[bp]};
  const before=JSON.stringify(device),update=edit('title',{x:40,text:'Device copy',fill:'#1652f0'});
  const result=plans.prepare(update,device,scope,'device').draft;
  assert.equal(result.elements.title.x,80);assert.equal(result.elements.title.text,'Original');
  assert.equal(result.elements.title.responsive[bp].x,40);assert.equal(result.elements.title.responsive[bp].text,'Device copy');
  assert.equal(result.elements.title.responsive[bp==='tablet'?'mobile':'tablet'].x,bp==='tablet'?16:24);
  assert.equal(plans.displaySnapshot(result).elements.title.text,'Device copy');
  assert.equal(JSON.stringify(device),before);
  assert.throws(()=>plans.prepare(edit('child',{text:'Locked'}),device,{...scope,ids:[]},'device'),/locked/);
  assert.throws(()=>plans.prepare(update,device,{...scope,task:'ask'},'device'),/read-only/);
  assert(!plans.prepare({kind:'proposal',operation:'delete',deleteIds:['title']},device,scope,'device').draft.elements.title);
  assert.throws(()=>plans.prepare({...composition,operation:'replace'},device,{...scope,ids:[]},'device'),/current scope/);
}
(async () => {
  const service = require('../src/lib/webworksAssistant');
  const keys = ['WEBWORKS_AI_API_KEY', 'WEBWORKS_AI_MODEL', 'NEON_AI_GATEWAY_BASE_URL', 'NEON_AI_GATEWAY_TOKEN', 'WEBWORKS_AI_BASE_URL', 'WEBWORKS_AI_VISION', 'GEMINI_API_KEY', 'GEMINI_MODEL', 'GEMINI_AI_MODEL'];
  const saved = Object.fromEntries(keys.map(k => [k, process.env[k]])); const fetchBefore = global.fetch;
  try {
    keys.forEach(k => delete process.env[k]);
    await assert.rejects(service.complete({}), /not connected/);
    process.env.GEMINI_API_KEY = 'gemini-test-key';
    let greetingCalls=0;
    global.fetch=async(_url,opts)=>{
      greetingCalls++;
      const request=JSON.parse(JSON.parse(opts.body).input);
      assert.equal(request.request,'How are you doing');
      assert.equal(request.context.visual.status,'unavailable');
      return {ok:true,json:async()=>({status:'completed',steps:[{type:'model_output',content:[{type:'text',text:'{"kind":"reply","operation":"reply","message":"Ready to discuss your design."}'}]}]})};
    };
    assert.equal((await service.complete({history:[],message:'How are you doing',context:{scope:{task:'ask',ids:[],replace:false}}})).kind,'reply');
    assert.equal(greetingCalls,1,'conversation must reach the model with current context, without canned keyword replies');
    process.env.WEBWORKS_AI_BASE_URL = 'https://api.openai.com/v1';
    assert.equal(service.config().model, 'gemini-3.8-flash');
    process.env.WEBWORKS_AI_MODEL='different-provider-model';
    assert.equal(service.config().model,'gemini-3.8-flash','Gemini must not inherit another provider model');
    process.env.GEMINI_AI_MODEL='legacy-gemini-fixture';assert.equal(service.config().model,'legacy-gemini-fixture');delete process.env.GEMINI_AI_MODEL;
    global.fetch = async (url, opts) => {
      assert.equal(url, 'https://generativelanguage.googleapis.com/v1beta/interactions');
      assert.equal(opts.headers['x-goog-api-key'], 'gemini-test-key');
      assert.equal(opts.headers['Api-Revision'], '2026-05-20');
      const body = JSON.parse(opts.body);
      assert.equal(body.generation_config.max_output_tokens, 2048);
      assert.equal(body.store, false);
      assert.deepEqual(body.response_format,{type:'text',mime_type:'application/json'});
      assert.equal(body.generation_config.thinking_level, 'low');
      assert.equal(body.max_completion_tokens, undefined);
      assert.equal(body.model, 'gemini-3.8-flash');
      return {ok:true,json:async()=>({status:'completed',steps:[{type:'thought',content:[{type:'text',text:'not output'}]},{type:'model_output',content:[{type:'text',text:'{"kind":"reply","message":"Gemini is configured."}'}]}]})};
    };
    assert.equal((await service.complete({history:[],message:'Review',context:{scope:{task:'review'}}})).kind,'reply');
    const input = {history:[],message:'Review',context:{scope:{task:'review'}}};
    for(const [status,error,expected] of [
      [400,{details:[{reason:'API_KEY_INVALID',metadata:{key:'secret-never-expose'}}]},/rejected the API key/],
      [403,{message:'secret-never-expose'},/denied access/],
      [404,{message:'secret-never-expose'},/GEMINI_MODEL/],
      [429,{message:'secret-never-expose'},/quota or rate limit/],
      [400,{message:'secret-never-expose'},/rejected the request settings/],
      [503,{message:'secret-never-expose'},/temporarily unavailable/],
    ]) {
      global.fetch=async()=>({ok:false,status,json:async()=>({error})});
      await assert.rejects(service.complete(input), e=>{assert.match(e.message,expected);assert(!e.message.includes('secret-never-expose'));assert.equal(e.status,status===429?429:502);return true;});
    }
    for (const arrayResponse of [false,true]) {
      global.fetch=async()=>({ok:false,status:400,json:async()=>{
        const data={error:{status:'INVALID_ARGUMENT',message:'response_format.schema is too complex. Key: gemini-test-key\n'}};
        return arrayResponse?[data]:data;
      }});
      await assert.rejects(service.complete(input),e=>{
        assert.match(e.providerDiagnostic,/schema is too complex/);
        assert(!e.providerDiagnostic.includes('gemini-test-key'));
        assert(!e.providerDiagnostic.includes('\n'));
        assert(!e.message.includes('too complex'),'provider detail must not reach the editor');
        assert(!JSON.stringify(e).includes('too complex'),'provider detail must not be serialized into HTTP responses');
        return true;
      });
    }
    for(const [task,budget] of [['ask',1024],['review',2048],['edit',8192],['create',8192]]) {
      global.fetch=async(url,opts)=>{const body=JSON.parse(opts.body);assert.equal(body.generation_config.max_output_tokens,budget);return {ok:true,json:async()=>({status:'completed',steps:[{type:'model_output',content:[{type:'text',text:'{"kind":"reply","message":"A provider reply.","local":true}'}]}]})};};
      assert.equal((await service.complete({history:[],message:'Please help',context:{scope:{task}}})).local,undefined);
    }
    const nativeResponse = text => ({ok:true,json:async()=>({status:'completed',steps:[{type:'thought',content:[{type:'text',text:'Ignore thought content'}]},{type:'model_output',content:[{type:'text',text:text.slice(0,12)},{type:'text',text:text.slice(12)}]}]})});
    const screenshot={status:'available',images:[{mimeType:'image/png',data:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==',width:1,height:1,label:'Canvas',bounds:{x:0,y:0,width:1440,height:900}}]};
    const visionInput={history:[],message:'What feels unbalanced in the layout?',context:{scope:{task:'ask',ids:[],replace:false},capabilities:{canBrowse:true}},visual:screenshot};
    global.fetch=async(_url,opts)=>{
      const body=JSON.parse(opts.body);
      assert.equal(body.input[1].type,'image');
      assert.equal(body.input[1].data,screenshot.images[0].data);
      const request=JSON.parse(body.input[0].text);
      assert.equal(request.context.visual.status,'available');
      assert.equal(request.context.visual.images[0].data,undefined,'do not hide image bytes inside JSON text');
      assert.equal(request.context.capabilities.canBrowse,false,'capabilities must be server-authored');
      assert.deepEqual(request.context.capabilities.operations,[],'asking a question grants no edit capability');
      assert(!opts.body.includes('gemini-test-key'),'keep credentials in headers');
      return nativeResponse('{"kind":"reply","operation":"reply","message":"A visual review."}');
    };
    assert.equal((await service.complete(visionInput)).contextUsed.visual,'available');
    process.env.WEBWORKS_AI_VISION='0';
    global.fetch=async(_url,opts)=>{
      const body=JSON.parse(opts.body);
      assert.equal(typeof body.input,'string');
      assert.equal(JSON.parse(body.input).context.visual.reason,'provider-text-only');
      assert(!opts.body.includes(screenshot.images[0].data),'do not send image data when vision is disabled');
      return nativeResponse('{"kind":"reply","operation":"reply","message":"A layer-data review."}');
    };
    assert.equal((await service.complete(visionInput)).contextUsed.visual,'unavailable');
    delete process.env.WEBWORKS_AI_VISION;
    const validEdit = JSON.stringify({kind:'proposal',message:'Update the selected text.',operation:'edit',updates:[{id:'title',props:{text:'login'}}]});
    // Keep the provider format constant; enforce operation rules locally.
    for (const requestScope of [scope, {task:'create',ids:[],replace:false}, {task:'create',ids:[],replace:true}]) {
      global.fetch=async (_url, opts)=>{
        const body=JSON.parse(opts.body);
        assert.deepEqual(body.response_format,{type:'text',mime_type:'application/json'});
        const request=JSON.parse(body.input);
        assert.deepEqual(request.context.capabilities.operations,plans.operationsFor(requestScope));
        return nativeResponse(JSON.stringify({kind:'reply',message:'Which wording would you prefer?',operation:'reply',updates:[],...(!requestScope.ids.length?{elements:[]}: {})}));
      };
      assert.equal((await service.complete({history:[],message:'Help with wording',context:{scope:requestScope}})).kind,'reply','clarification must remain available for edit requests');
    }
    const wholePageScope={task:'edit',ids:[],replace:false};
    const deletion={kind:'proposal',operation:'delete',message:'Preview removing the requested layer.',deleteIds:['title'],updates:[],elements:[]};
    global.fetch=async(_url,opts)=>{
      const request=JSON.parse(JSON.parse(opts.body).input);
      assert.deepEqual(request.context.capabilities.operations,plans.operationsFor(scope));
      return nativeResponse(JSON.stringify(deletion));
    };
    const deletionReply=await service.complete({history:[],message:'Remove the selected layer',context:{scope}});
    const deletionDraft=plans.prepare(deletionReply,original,scope,'delete').draft;
    assert.equal(deletionDraft.elements.title,undefined,'deletion must remove the node, not change its text');
    assert.equal(original.elements.title.text,'Original');
    global.fetch=async()=>nativeResponse(JSON.stringify(deletion));
    await assert.rejects(service.complete({history:[],message:'Review the selected layer',context:{scope:{...scope,task:'review'}}}),/read-only/);
    for (const nested of [false,true]) {
      for (const key of ['x','y','width','height']) {
        const incomplete=JSON.parse(JSON.stringify({...composition,message:'Preview a bank landing page.'}));
        const node=nested?incomplete.elements[0].children[0]:incomplete.elements[0];
        delete node.props[key];
        global.fetch=async()=>nativeResponse(JSON.stringify(incomplete));
        await assert.rejects(service.complete({history:[],message:'Landing page for a bank website',context:{scope:wholePageScope}}),e=>{
          assert.match(e.message,/missing layer dimensions/);
          assert.equal(e.status,502);
          return true;
        },'reject missing '+key+' on '+(nested?'child':'root')+' before returning a proposal');
        assert.throws(()=>plans.prepare(incomplete,original,wholePageScope,'incomplete'),/missing layer dimensions/);
        assert.equal(original.elements.title.text,'Original');
      }
    }
    const completeComposition=JSON.parse(JSON.stringify({...composition,message:'Preview a bank landing page.'}));
    completeComposition.elements[0].children[0].props.x=0;
    completeComposition.elements[0].children[0].props.y=0;
    global.fetch=async()=>nativeResponse(JSON.stringify(completeComposition));
    const nativeComposition=await service.complete({history:[],message:'Landing page for a bank website',context:{scope:wholePageScope}});
    const nativeDraft=plans.prepare(nativeComposition,original,wholePageScope,'bank').draft;
    assert.equal(nativeDraft.elements['bank-1'].children[0].x,0,'zero is a valid coordinate');
    assert.equal(nativeDraft.elements['bank-1'].children[0].y,0);
    assert.deepEqual(nativeDraft.elements.title,original.elements.title,'creating a composition preserves existing content');
    const invalidDimensions=JSON.parse(JSON.stringify(completeComposition));
    invalidDimensions.elements[0].children[0].props.width=0;
    assert.throws(()=>plans.validateShape(invalidDimensions),/range/,'new layers still need positive dimensions');
    const oversizedComposition=JSON.parse(JSON.stringify(completeComposition));
    oversizedComposition.elements[0].children=Array.from({length:120},()=>completeComposition.elements[0].children[0]);
    assert.throws(()=>plans.validateShape(oversizedComposition),/too many layers/,'count all descendants, not only root layers');
    const invalidNesting=JSON.parse(JSON.stringify(completeComposition));
    invalidNesting.elements[0].type='rect';
    assert.throws(()=>plans.validateShape(invalidNesting),/Only frames/,'composition children still require a frame');
    const correctedComposition=JSON.parse(JSON.stringify(completeComposition));
    correctedComposition.elements[0].children[0].children=[];
    const repairInput={history:[],message:'Finish this bank landing page',context:{scope:wholePageScope}};
    const correctionController=new AbortController();
    let repairCalls=0;const repairSignals=[];
    global.fetch=async(url,opts)=>{
      repairCalls++;
      const body=JSON.parse(opts.body),request=JSON.parse(body.input);
      assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/interactions');
      repairSignals.push(opts.signal);assert.equal(opts.signal.aborted,false,'the active correction inherits an uncancelled parent');
      assert.equal(body.model,service.config().model);
      assert.deepEqual(request.context.scope,repairInput.context.scope,'correction cannot broaden the scope');
      assert.equal(request.request,repairInput.message);
      if (repairCalls===2) {
        assert.match(request.validation_feedback,/Only frames/);
        assert.deepEqual(request.rejected_proposal,invalidNesting);
      }
      return nativeResponse(JSON.stringify(repairCalls===1?invalidNesting:correctedComposition));
    };
    const corrected=await service.complete(repairInput,correctionController.signal);
    assert.equal(repairCalls,2);assert.equal(correctionController.signal.aborted,false);assert(repairSignals.every(signal=>signal.aborted),'finished phase signals are cleaned up');
    const correctedDraft=plans.prepare(corrected,original,wholePageScope,'corrected').draft;
    assert.equal(correctedDraft.elements['corrected-1'].type,'frame');
    assert.equal(correctedDraft.elements['corrected-1'].children[0].text,completeComposition.elements[0].children[0].props.text,'keep real child layers intact');
    assert.deepEqual(correctedDraft.elements.title,original.elements.title);
    const stopCorrection=new AbortController(),stopReason=Error('Stop during correction');let correctionCalls=0,activeCorrection;
    global.fetch=async(_url,opts)=>{
      correctionCalls++;if(correctionCalls===1)return nativeResponse(JSON.stringify(invalidNesting));
      activeCorrection=opts.signal;
      const waiting=new Promise((_resolve,reject)=>opts.signal.addEventListener('abort',()=>reject(opts.signal.reason),{once:true}));
      stopCorrection.abort(stopReason);return waiting;
    };
    await assert.rejects(service.complete(repairInput,stopCorrection.signal),error=>error===stopReason);assert.equal(correctionCalls,2);assert(activeCorrection.aborted,'Stop must reach the provider during structural correction');
    let visualRepairCalls=0;
    global.fetch=async(_url,opts)=>{
      visualRepairCalls++;
      const body=JSON.parse(opts.body);
      assert.equal(body.input[1].data,screenshot.images[0].data,'the corrective request must retain the original canvas view');
      if (visualRepairCalls===2) assert.match(JSON.parse(body.input[0].text).validation_feedback,/Only frames/);
      return nativeResponse(JSON.stringify(visualRepairCalls===1?invalidNesting:correctedComposition));
    };
    assert.equal((await service.complete({...repairInput,visual:screenshot})).contextUsed.visual,'available');
    assert.equal(visualRepairCalls,2);
    let rejectedCalls=0;
    global.fetch=async()=>{rejectedCalls++;return nativeResponse(JSON.stringify(invalidNesting));};
    await assert.rejects(service.complete(repairInput),/Only frames/);
    assert.equal(rejectedCalls,2,'never loop beyond one corrective generation');
    const stopController=new AbortController();let stopCalls=0;
    global.fetch=async()=>{stopCalls++;stopController.abort();return nativeResponse(JSON.stringify(invalidNesting));};
    await assert.rejects(service.complete(repairInput,stopController.signal),e=>e.name==='AbortError');
    assert.equal(stopCalls,1,'stopping a request prevents a corrective provider call');
    let readOnlyCalls=0;
    global.fetch=async()=>{readOnlyCalls++;return nativeResponse(JSON.stringify(invalidNesting));};
    await assert.rejects(service.complete({...repairInput,context:{scope:{task:'review',ids:[],replace:false}}}),/read-only/);
    assert.equal(readOnlyCalls,1,'read-only violations must never trigger an edit correction');
    const proposalBase={kind:'proposal',message:'Preview login text.',updates:[{id:'title',props:{text:'login'}}]};
    for (const malformed of [proposalBase,{...proposalBase,operation:'update'},{...proposalBase,operation:null},{...proposalBase,operation:'edit',updates:[]},{...proposalBase,operation:'edit',updates:undefined},{...proposalBase,operation:'edit',elements:composition.elements},{...proposalBase,operation:'insert',elements:composition.elements}]) {
      global.fetch=async()=>nativeResponse(JSON.stringify(malformed));
      await assert.rejects(service.complete({history:[],message:'Change text to login',context:{scope}}),/incomplete/);
      assert.equal(original.elements.title.text,'Original');
    }
    assert.throws(()=>plans.prepare(proposalBase,original,scope,'missing-operation'),/operation must be/,'never infer a missing operation from the payload');
    assert.throws(()=>plans.validateShape({...proposalBase,operation:'edit',updates:Array.from({length:121},()=>proposalBase.updates[0])}),/incomplete/,'layer limits remain enforced outside the provider schema');
    assert.throws(()=>plans.validateShape({kind:'proposal',operation:'insert',elements:[],updates:[]}),/incomplete/,'an empty unused array must never pass as a composition');
    const buttonSource={page:'home',width:1440,height:900,breakpoint:'desktop',order:['button'],elements:{button:{id:'button',type:'rect',text:'signin',fill:'#b54a4a',textColor:'#ffffff',x:1260,y:12,width:140,height:46}}};
    global.fetch=async()=>nativeResponse(JSON.stringify({...proposalBase,operation:'edit',updates:[{id:'button',props:{text:'login'}}]}));
    const buttonScope={task:'edit',ids:['button'],replace:false};
    const buttonProposal=await service.complete({history:[],message:'Change text to login',context:{scope:buttonScope}});
    const buttonDraft=plans.prepare(buttonProposal,buttonSource,buttonScope,'button-preview').draft;
    assert.deepEqual(buttonDraft,{...buttonSource,elements:{button:{...buttonSource.elements.button,text:'login'}}});
    assert.equal(buttonSource.elements.button.text,'signin');
    for(const output of [validEdit, '\uFEFF'+validEdit, '```json\n'+validEdit+'\n```']) {
      global.fetch=async()=>nativeResponse(output);
      const proposal=await service.complete({history:[],message:'Change text to login',context:{scope}});
      assert.equal(plans.prepare(proposal,original,scope,'parsed').draft.elements.title.text,'login');
      assert.equal(original.elements.title.text,'Original');
    }
    for(const output of [validEdit.slice(0,-2),validEdit+' '+validEdit,'```json\n'+validEdit.slice(0,-2)+'\n```']) {
      global.fetch=async()=>nativeResponse(output);
      await assert.rejects(service.complete({history:[],message:'Change text to login',context:{scope}}),/invalid JSON/);
    }
    global.fetch=async()=>({ok:true,json:async()=>({status:'completed',steps:[{type:'model_output',content:[{type:'text',text:'Intermediate output'}]},{type:'model_output',content:[{type:'text',text:validEdit}]}]})});
    assert.equal((await service.complete({history:[],message:'Change text',context:{scope}})).kind,'proposal');
    global.fetch=async()=>nativeResponse('');await assert.rejects(service.complete(input),/empty reply/);
    global.fetch=async()=>({ok:true,json:async()=>({status:'incomplete',steps:[]})});
    await assert.rejects(service.complete(input),/did not complete/);
    let retries=0;
    global.fetch=async()=>++retries===1?{ok:false,status:503,json:async()=>[{error:{status:'UNAVAILABLE'}}]}:{ok:true,json:async()=>({status:'completed',steps:[{type:'model_output',content:[{type:'text',text:'{"kind":"reply","message":"Recovered."}'}]}]})};
    assert.equal((await service.complete(input)).message,'Recovered.');assert.equal(retries,2);
    const bodyController=new AbortController(),bodyDeadline=new DOMException('Reading response exceeded deadline.','TimeoutError');
    global.fetch=async()=>({ok:true,json:async()=>{bodyController.abort(bodyDeadline);throw bodyDeadline;}});
    await assert.rejects(service.complete(input,bodyController.signal),error=>error===bodyDeadline,'response-body cancellation retains the actual deadline reason');
    process.env.GEMINI_MODEL = 'enabled-gemini-fixture';
    assert.equal(service.config().model,'enabled-gemini-fixture');
    process.env.WEBWORKS_AI_API_KEY = 'explicit-test-key';
    assert.equal(service.config().gemini,false,'explicit provider settings retain precedence');
    delete process.env.WEBWORKS_AI_API_KEY;
    process.env.NEON_AI_GATEWAY_BASE_URL = 'https://branch-api.ai.test'; process.env.NEON_AI_GATEWAY_TOKEN = 'fixture'; process.env.WEBWORKS_AI_MODEL = 'enabled-fixture';
    global.fetch = async (url, opts) => { assert.equal(url, 'https://branch-api.ai.test/v1/chat/completions'); const body = JSON.parse(opts.body); assert.equal(body.messages[0].role, 'system'); assert.equal(body.model, 'enabled-fixture'); return { ok: true, json: async () => ({ choices: [{ finish_reason: 'stop', message: { content: '{"kind":"reply","message":"Consider more space around the heading."}' } }] }) }; };
    assert.equal((await service.complete({ history: [], message: 'Review', context: { scope: { task: 'review' } } })).kind, 'reply');
    let compatibleCalls=0;
    global.fetch=async(url,opts)=>{
      compatibleCalls++;
      assert.equal(url,'https://branch-api.ai.test/v1/chat/completions');
      const body=JSON.parse(opts.body);
      assert.equal(body.model,'enabled-fixture');
      if (compatibleCalls===2) {
        const feedback=JSON.parse(body.messages.at(-1).content);
        assert.match(feedback.validation_feedback,/Only frames/);
        assert.deepEqual(feedback.context.scope,repairInput.context.scope);
      }
      return {ok:true,json:async()=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify(compatibleCalls===1?invalidNesting:correctedComposition)}}]})};
    };
    assert.equal((await service.complete(repairInput)).operation,'insert');
    assert.equal(compatibleCalls,2,'compatible providers use the same bounded validation correction');
    process.env.WEBWORKS_AI_VISION='1';
    global.fetch=async(_url,opts)=>{
      const body=JSON.parse(opts.body),parts=body.messages.at(-1).content;
      assert.equal(parts[0].type,'text');
      assert.equal(parts[1].type,'image_url');
      assert.equal(parts[1].image_url.url,'data:image/png;base64,'+screenshot.images[0].data);
      return {ok:true,json:async()=>({choices:[{finish_reason:'stop',message:{content:'{"kind":"reply","operation":"reply","message":"A visual review."}'}}]})};
    };
    assert.equal((await service.complete(visionInput)).contextUsed.visual,'available');
    delete process.env.WEBWORKS_AI_VISION;
    global.fetch = async () => ({ ok: true, json: async () => ({ choices: [{ finish_reason: 'length', message: { content: '{"kind":' } }] }) });
    await assert.rejects(service.complete({ history: [], context: { scope: {} } }), /incomplete/);
    global.fetch = async () => ({ ok: true, json: async () => ({ choices: [{ finish_reason: 'stop', message: { content: '{"kind":"proposal","message":"Change"}' } }] }) });
    await assert.rejects(service.complete({ history: [], context: { scope: { task: 'review' } } }), /read-only/);
  } finally { global.fetch = fetchBefore; keys.forEach(k => saved[k] == null ? delete process.env[k] : process.env[k] = saved[k]); }
  console.log('Webworks AI: immutable preview, scope/lock/read-only guards, native creation, explicit replacement, provider connection and incomplete-output checks passed');
})().catch(e => { console.error(e); process.exitCode = 1; });
