'use strict';
const assert=require('node:assert/strict');
module.exports=async function({page,errors}) {
  const mediaPath=require.resolve('../src/lib/mediaLibrary'),previous=require.cache[mediaPath];
  const panel=page.locator('#webworks-assistant');
  await page.evaluate(()=>{State.set('elements',{});State.set('layerOrder',[]);State.setProtoLinks([]);State.set('frameHeight',900);State.selectElement(null);Canvas.renderAll();});
  const snapshot=()=>page.evaluate(()=>JSON.stringify({elements:State.peekElements(),order:State.getLayerOrder(),height:State.get('frameHeight'),history:State.get('history').past.length}));
  const plan={kind:'proposal',operation:'insert',message:'The design includes a relevant photograph.',elements:[{type:'image',props:{label:'Automatic photo',x:100,y:100,width:600,height:400,assetQuery:{source:'photos',query:'learning'},alt:'Students learning',imageFit:'cover'}}]};
  const initial={kind:'proposal',operation:'insert',message:'An initial native heading.',elements:[{type:'text',props:{label:'Heading',text:'Learning together',x:40,y:40,width:600,height:60,fontSize:40}}]};
  const native=value=>({ok:true,json:async()=>({status:'completed',steps:[{type:'model_output',content:[{type:'text',text:JSON.stringify(value)}]}]})});
  let unavailable=true,providers=0,reviews=0,lookups=0,mode='initial',pause=false,releaseLookup,sourceFailure;
  require.cache[mediaPath]={exports:{items:async()=>{
    lookups++;if(sourceFailure)throw sourceFailure;if(unavailable)throw new DOMException('This operation was aborted','AbortError');
    if(pause)await new Promise(resolve=>{releaseLookup=resolve;});
    return {items:[{id:'assistant-photo',name:'Classroom photo',src:'/media/file/photos/assistant-photo',width:256,height:160,credit:'Test photographer',meta:{sourceUrl:'https://example.org/photo',license:'cc-by'}}]};
  }}};
  global.fetch=async(_url,options)=>{
    const body=JSON.parse(options.body),parts=body.input,data=JSON.parse(Array.isArray(parts)?parts[0].text:parts);
    if(data.purpose==='draft_review') {
      reviews++;
      if(mode==='refinement')return native({verdict:'revise',message:'Use the requested image.',requirements:[{description:'Requested photograph',status:'unresolved',layerIds:[]}],notes:[],correction:'Include a relevant photograph.'});
      return native({verdict:'ready',message:'The photograph is present.',requirements:[{description:'Relevant photograph',status:'met',layerIds:[]}],notes:[]});
    }
    providers++;return native(mode==='refinement'&&!data.context.draftReview?initial:plan);
  };
  const start=async()=>{await panel.locator('#wa-prompt').fill('try different design with pictures');await panel.locator('[data-send]').click();await page.waitForFunction(()=>!document.querySelector('#wa-prompt').disabled);};
  const apply=panel.getByRole('button',{name:'Apply changes',exact:true});
  try {
    const original=await snapshot();await start();
    const retry=panel.getByRole('button',{name:'Retry image search',exact:true});await retry.waitFor();
    assert.equal(providers,1);assert.equal(reviews,0);assert.equal(await snapshot(),original);assert.equal(await apply.count(),0);
    assert(await panel.getByText('Images could not be added.',{exact:false}).count());assert.equal(await panel.getByText('This operation was aborted',{exact:false}).count(),0);
    const userCount=await panel.locator('.wa-message--user').count();unavailable=false;await retry.click();await page.waitForFunction(()=>!document.querySelector('#wa-prompt').disabled);await apply.waitFor();
    assert.equal(providers,1,'image retry never regenerates the design');assert.equal(reviews,1);assert.equal(lookups,2);
    assert.equal(await panel.locator('.wa-message--user').count(),userCount);assert.equal(await snapshot(),original);
    await apply.click();const applied=JSON.parse(await snapshot()),before=JSON.parse(original);
    assert.equal(applied.order.length,1);assert.equal(applied.history,before.history+1);
    const photo=applied.elements[applied.order[0]];assert(/^data:image\//.test(photo.src));assert.equal(photo.assetSource.credit,'Test photographer');
    await page.locator('#btn-undo').click();const undone=JSON.parse(await snapshot());delete undone.history;delete before.history;assert.deepEqual(undone,before);

    // A failed image stage during the one refinement must retain that budget.
    mode='refinement';unavailable=true;const generationBefore=providers,reviewBefore=reviews;await start();await retry.waitFor();
    assert.equal(providers,generationBefore+2);assert.equal(reviews,reviewBefore+1);assert.equal(await apply.count(),0);
    unavailable=false;await retry.click();await page.waitForFunction(()=>!document.querySelector('#wa-prompt').disabled);
    await panel.getByRole('button',{name:'View unfinished draft',exact:true}).waitFor();
    assert.equal(providers,generationBefore+2);assert.equal(reviews,reviewBefore+2);assert.equal(await apply.count(),0,'image retry cannot reset an exhausted refinement budget');

    mode='initial';unavailable=true;await start();await retry.waitFor();
    const stopBefore=await snapshot(),stopReviews=reviews;unavailable=false;pause=true;await retry.click();
    const waitUntil=Date.now()+5000;while(!releaseLookup){if(Date.now()>waitUntil)throw Error('Image retry did not reach the delayed source.');await new Promise(resolve=>setTimeout(resolve,10));}
    await panel.locator('[data-stop]').click();await page.waitForFunction(()=>!document.querySelector('#wa-prompt').disabled);releaseLookup();pause=false;
    assert.equal(await snapshot(),stopBefore);assert.equal(await apply.count(),0);assert.equal(reviews,stopReviews,'Stop prevents late image results from starting review');

    const diagnostic=require('../src/lib/photoSourceDiagnostics');
    sourceFailure=diagnostic.aggregate([diagnostic.failure('Pixabay',Object.assign(Error('private-test-key'),{providerStatus:401})),diagnostic.failure('Openverse',Object.assign(TypeError('private-test-key'),{cause:{code:'ECONNREFUSED'}}))]);
    unavailable=true;await start();await retry.waitFor();
    assert(await panel.getByText('HTTP 401',{exact:false}).count());assert(await panel.getByText('ECONNREFUSED',{exact:false}).count());
    assert.equal(await panel.getByText('private-test-key',{exact:false}).count(),0);sourceFailure=null;

    unavailable=true;await start();await retry.waitFor();
    const staleCounts=[providers,lookups];await page.evaluate(()=>{State.addElement({type:'text',text:'Manual edit',x:20,y:20,width:200,height:40});Canvas.renderAll();});
    const manual=await snapshot();await retry.click();assert.deepEqual([providers,lookups],staleCounts);assert.equal(await snapshot(),manual);assert.equal(await apply.count(),0);
    assert.deepEqual(errors,[]);
    console.log('Image recovery browser: exact reported request, source-local abort -> retry images without new model call, real photo bytes/credits, reviewed Apply/Undo, preserved refinement budget, secret-safe provider diagnostics, Stop and stale guards passed');
  } finally {if(previous)require.cache[mediaPath]=previous;else delete require.cache[mediaPath];}
};
