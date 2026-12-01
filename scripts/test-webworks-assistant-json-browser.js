'use strict';
const assert=require('node:assert/strict');
const service=require('../src/lib/webworksAssistant');
const proposal=require('./fixtures/webworks-full-page');

module.exports=async function({page,errors,setReply,setReview}) {
  const keys=['NEON_AI_GATEWAY_BASE_URL','NEON_AI_GATEWAY_TOKEN','WEBWORKS_AI_API_KEY','GEMINI_API_KEY','GEMINI_MODEL','WEBWORKS_AI_VISION'];
  const saved=Object.fromEntries(keys.map(key=>[key,process.env[key]])),fetchBefore=global.fetch;
  const panel=page.locator('#webworks-assistant');await panel.waitFor();
  const snapshot=()=>page.evaluate(()=>JSON.stringify({elements:State.peekElements(),order:State.getLayerOrder(),height:State.get('frameHeight'),links:State.getProtoLinks(),selection:State.getSelectedIds(),history:State.get('history').past.length}));
  try {
    keys.forEach(key=>delete process.env[key]);process.env.GEMINI_API_KEY='offline-browser-format';process.env.GEMINI_MODEL='gemini-3.1-flash-lite';
    await page.evaluate(()=>{State.set('elements',{});State.set('layerOrder',[]);State.setProtoLinks([]);State.set('frameHeight',900);State.selectElement(null);Canvas.renderAll();});
    await panel.locator('#wa-task').selectOption('edit');await panel.locator('#wa-scope-select').selectOption('page');
    let generation=0,reviews=0,release,broken=false;
    const native=text=>({ok:true,json:async()=>({status:'completed',steps:[{type:'model_output',content:[{type:'text',text}]}]})});
    global.fetch=async(_url,options)=>{
      const body=JSON.parse(options.body),parts=body.input,data=JSON.parse(Array.isArray(parts)?parts[0].text:parts);
      assert.equal(body.model,'gemini-3.1-flash-lite');assert(!body.response_format.schema);
      if(data.purpose==='draft_review') {
        reviews++;assert.equal(data.analysis.counts.added,9);
        assert(Array.isArray(parts)&&parts.filter(part=>part.type==='image').length>=2);
        assert.equal(data.afterContext.elements.find(row=>row.label==='School name').fontWeight,700);
        assert.equal(data.afterContext.elements.find(row=>row.label==='Headline').fontWeight,700);
        assert.equal(data.afterContext.elements.find(row=>row.label==='Contact').fontWeight,400);
        return native(JSON.stringify({verdict:'ready',message:'The full page is present.',requirements:[{description:'Navigation, hero, learning section and footer',status:'met',layerIds:[]}],notes:[]}));
      }
      generation++;assert.equal(data.request,'create a professional school landing page');
      if(broken||generation===1)return native('{"kind":"proposal","elements":[');
      assert.equal(data.response_format_feedback.code,'INVALID_JSON');
      assert.equal(data.context.elements.length,0);
      return new Promise(resolve=>{release=()=>resolve(native(JSON.stringify(proposal)));});
    };
    setReply(async request=>{
      try{return await service.complete(request);}catch(error){if(!error.status)throw error;return {httpStatus:error.status,error:error.message,stage:error.stage || 'generation',retryable:error.retryable,imageRecovery:error.imageRecovery};}
    });
    setReview(request=>service.review(request));
    const before=await snapshot();
    async function send(){await panel.locator('#wa-prompt').fill('create a professional school landing page');await panel.locator('[data-send]').click();}
    const apply=panel.getByRole('button',{name:'Apply changes',exact:true});
    await send();
    const deadline=Date.now()+10000;while(!release){if(Date.now()>deadline)throw Error('No JSON recovery request arrived.');await new Promise(resolve=>setTimeout(resolve,10));}
    assert.equal(await snapshot(),before);assert.equal(await apply.count(),0);assert.equal(await page.locator('.wa-preview').count(),0,'invalid/partial output is never previewed');
    release();await page.waitForFunction(()=>!document.querySelector('#wa-prompt').disabled);await apply.waitFor();
    assert.equal(generation,2);assert.equal(reviews,1);assert.equal(await snapshot(),before);
    const pixel=await page.locator('.wa-preview-bitmap').evaluate(canvas=>[...canvas.getContext('2d').getImageData(5,5,1,1).data]);
    assert.deepEqual(pixel,[16,42,67,255],'preview paints the validated full-page navigation');
    await apply.click();
    const after=JSON.parse(await snapshot()),original=JSON.parse(before);assert.equal(after.order.length,4);assert.equal(after.height,1500);assert.equal(after.history,original.history+1);
    const weights=after.order.map(id=>after.elements[id].children[0].fontWeight);
    assert.deepEqual(weights,[700,700,600,400],'Apply stores canonical numeric weights on nested native layers');
    const html=await page.evaluate(()=>CodeGen.generatePage('html'));
    const exported=await page.context().newPage();
    try {
      await exported.setContent(html);
      const rendered=await exported.evaluate(()=>['Our School','A place to learn and grow','Learning together','Contact the school to learn more.'].map(text=>{
        const node=[...document.querySelectorAll('body *')].find(node=>!node.children.length&&node.textContent.trim()===text);
        return node&&getComputedStyle(node).fontWeight;
      }));
      assert.deepEqual(rendered,['700','700','600','400'],'standalone export renders the same text weights');
    } finally {await exported.close();}
    await page.locator('#btn-undo').click();const undone=JSON.parse(await snapshot());delete undone.history;delete original.history;assert.deepEqual(undone,original);
    await page.locator('#btn-redo').click();const redone=JSON.parse(await snapshot());assert.equal(redone.order.length,4);
    assert.deepEqual(redone.order.map(id=>redone.elements[id].children[0].fontWeight),weights);
    const preserved=await snapshot();broken=true;generation=0;
    await send();await page.waitForFunction(()=>!document.querySelector('#wa-prompt').disabled);
    assert.equal(generation,2);assert.equal(reviews,1);assert.equal(await snapshot(),preserved);assert.equal(await apply.count(),0);
    assert(await panel.getByText('invalid JSON',{exact:false}).count());assert.deepEqual(errors,[]);
    await require('./test-webworks-assistant-composition-browser')({page,errors});
    await require('./test-webworks-image-recovery-browser')({page,errors});
    await require('./test-webworks-gemini-content-browser')({page,errors});
    console.log('AI full-page browser: real backend parser/format recovery, exact reported request, normalized CSS font weights in review/native layers/export, immutable blank canvas, reviewed preview pixels, one Apply/Undo/Redo and repeated-malformed-output protection passed');
  } finally {global.fetch=fetchBefore;keys.forEach(key=>saved[key]===undefined?delete process.env[key]:process.env[key]=saved[key]);}
};
