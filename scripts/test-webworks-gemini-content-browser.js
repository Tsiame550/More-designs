'use strict';
const assert=require('node:assert/strict');
module.exports=async function({page,errors}) {
  const oldApi=process.env.GEMINI_API,oldStream=process.env.GEMINI_STREAM,panel=page.locator('#webworks-assistant');
  const snapshot=()=>page.evaluate(()=>JSON.stringify({elements:State.peekElements(),order:State.getLayerOrder(),history:State.get('history').past.length}));
  try {
    process.env.GEMINI_API='generate-content';
    await page.evaluate(()=>{State.set('elements',{});State.set('layerOrder',[]);State.setProtoLinks([]);State.selectElement(null);Canvas.renderAll();});
    const before=await snapshot();let generation=0,reviews=0;
    const plan={kind:'proposal',operation:'insert',message:'Preview a native welcome section.',elements:[{type:'frame',props:{label:'Welcome section',x:0,y:0,width:1440,height:500,fill:'#123456'},children:[{type:'text',props:{label:'Heading',text:'A welcome section',x:80,y:80,width:900,height:120,fontSize:64,textColor:'#ffffff'}}]}]};
    global.fetch=async(url,options)=>{
      const body=JSON.parse(options.body),parts=body.contents[0].parts,data=JSON.parse(parts[0].text);
      assert(parts.some(part=>part.inlineData),'actual canvas pixels reach Generate Content');assert(body.systemInstruction.parts[0].text);assert.equal(body.generationConfig.responseMimeType,'application/json');
      if(data.purpose==='draft_review') {
        reviews++;assert(url.endsWith(':generateContent'));assert(parts.filter(part=>part.inlineData).length>=2);
        return {ok:true,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify({verdict:'ready',message:'The requested section is present.',requirements:[{description:'Native welcome section',status:'met',layerIds:[]}],notes:[]})}]}}]})};
      }
      generation++;assert(url.endsWith(process.env.GEMINI_STREAM==='false'?':generateContent':':streamGenerateContent?alt=sse'));assert.equal(data.request,'Create a short welcome section.');
      const text=JSON.stringify(plan),packets=[{candidates:[{content:{parts:[{thought:true,text:'PRIVATE REASONING'}]}}]},{candidates:[{content:{parts:[{text:text.slice(0,150)}]}}]},{candidates:[{finishReason:'STOP',content:{parts:[{text:text.slice(150)}]}}]}];
      if(process.env.GEMINI_STREAM==='false')return {ok:true,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text}]}}]})};
      return new Response(packets.map(row=>'data: '+JSON.stringify(row)+'\n\n').join(''),{headers:{'content-type':'text/event-stream'}});
    };
    await panel.locator('#wa-prompt').fill('Create a short welcome section.');await panel.locator('[data-send]').click();await page.waitForFunction(()=>!document.querySelector('#wa-prompt').disabled);
    const apply=panel.getByRole('button',{name:'Apply changes',exact:true});await apply.waitFor();
    assert.equal(generation,1);assert.equal(reviews,1);assert.equal(await snapshot(),before);assert.equal(await panel.getByText('PRIVATE REASONING',{exact:false}).count(),0);
    const pixel=await page.locator('.wa-preview-bitmap').evaluate(canvas=>[...canvas.getContext('2d').getImageData(5,5,1,1).data]);assert.deepEqual(pixel,[18,52,86,255]);
    await apply.click();const applied=JSON.parse(await snapshot()),original=JSON.parse(before);assert.equal(applied.order.length,1);assert.equal(applied.history,original.history+1);assert.equal(applied.elements[applied.order[0]].children[0].text,'A welcome section');
    await page.locator('#btn-undo').click();const undone=JSON.parse(await snapshot());delete undone.history;delete original.history;assert.deepEqual(undone,original);assert.deepEqual(errors,[]);
    process.env.GEMINI_STREAM='false';
    await panel.locator('#wa-prompt').fill('Create a short welcome section.');await panel.locator('[data-send]').click();await page.waitForFunction(()=>!document.querySelector('#wa-prompt').disabled);await apply.waitFor();
    assert.equal(generation,2);assert.equal(reviews,2);assert.equal(await snapshot(),before);await apply.click();await page.locator('#btn-undo').click();
    const finalUndo=JSON.parse(await snapshot());delete finalUndo.history;assert.deepEqual(finalUndo,original);
    console.log('Generate Content browser: same native editor pipeline, canvas vision, streamed/non-streamed generation, result review, preview pixels, explicit Apply/Undo and thought exclusion passed');
  } finally {if(oldApi===undefined)delete process.env.GEMINI_API;else process.env.GEMINI_API=oldApi;if(oldStream===undefined)delete process.env.GEMINI_STREAM;else process.env.GEMINI_STREAM=oldStream;}
};
