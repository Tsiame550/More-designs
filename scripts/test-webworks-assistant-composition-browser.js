'use strict';
// Controlled design fixture: exercises craft feedback, real image pixels and a
// scrolling document. It is not a production recipe or a live-model quality score.
const assert=require('node:assert/strict');

module.exports=async function({page,errors}) {
  const panel=page.locator('#webworks-assistant');
  const assets=await page.evaluate(async()=>{
    State.set('elements',{});State.set('layerOrder',[]);State.setProtoLinks([]);State.set('frameHeight',900);State.selectElement(null);
    const result=[];
    for(const [index,color] of ['#ef632e','#394cce','#31664e'].entries()) {
      const canvas=document.createElement('canvas');canvas.width=600;canvas.height=480;
      const ctx=canvas.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,600,480);
      ctx.fillStyle='#f6e9ce';ctx.beginPath();ctx.arc(300,240,140,0,Math.PI*2);ctx.fill();
      const asset=await Assets.uploadAsset({name:'Test artwork '+index+'.png',src:canvas.toDataURL('image/png')});result.push(asset.id);
    }
    Canvas.renderAll();return result;
  });
  const snapshot=()=>page.evaluate(()=>JSON.stringify({elements:State.peekElements(),order:State.getLayerOrder(),height:State.get('frameHeight'),history:State.get('history').past.length}));
  const text=(label,value,x,y,width,height,size=18,extra={})=>({type:'text',props:{label,text:value,x,y,width,height,fontSize:size,fontFamily:'Georgia',textColor:'#24231e',...extra}});
  const image=(index,x,y,width,height)=>({type:'image',props:{label:'Project artwork '+index,assetQuery:{source:'uploads',query:'Test artwork '+index},alt:'Test artwork '+index,x,y,width,height,imageFit:'cover'}});
  const frame=(label,y,height,children,fill='#f6f1e8')=>({type:'frame',props:{label,x:0,y,width:1440,height,fill},children});
  const empty={kind:'proposal',operation:'insert',title:'Portfolio draft',message:'Preview an initial portfolio.',elements:[frame('Empty gallery',0,900,[text('Headline','Visual stories',64,80,800,100,64),{type:'rect',props:{label:'Unfilled project',x:64,y:250,width:1312,height:500,fill:'#eeeeee'}}])]};
  const finished={kind:'proposal',operation:'insert',height:1800,title:'Expressive portfolio',message:'Preview the portfolio using your uploaded artwork.',elements:[
    frame('Navigation',0,120,[text('Identity','SELECTED WORK',64,44,400,32,22),text('Navigation links','Work     About     Contact',990,48,380,28,16)]),
    frame('Hero',120,620,[text('Headline','Ideas made\nvisible.',64,110,620,250,96,{lineHeight:1.05}),text('Introduction','Independent experiments in color, form and visual storytelling.',64,420,490,90,22),image(0,760,40,616,520)]),
    frame('Selected projects',740,780,[text('Section heading','A few explorations',64,30,900,64,42),...assets.flatMap((_id,index)=>[image(index,64+index*448,150,416,420),text('Project caption '+index,['Color study / 01','Form study / 02','Light study / 03'][index],64+index*448,600,416,56,22)])]),
    frame('Contact',1520,280,[text('Contact heading','Let’s make something unexpected.',64,64,1250,80,48,{textColor:'#f6f1e8'}),text('Contact detail','Open for new collaborations',64,174,1000,40,22,{textColor:'#f6f1e8'})],'#24231e'),
  ]};
  const original=await snapshot();let generations=0,reviews=0;
  const native=value=>({ok:true,json:async()=>({status:'completed',steps:[{type:'model_output',content:[{type:'text',text:JSON.stringify(value)}]}]})});
  global.fetch=async(_url,options)=>{
    const body=JSON.parse(options.body),parts=body.input,data=JSON.parse(Array.isArray(parts)?parts[0].text:parts);
    if(data.purpose==='draft_review') {
      reviews++;assert.match(body.system_instruction,/structurally valid wireframe/);assert.match(body.system_instruction,/focused edit/);
      assert.equal(data.context.page.height,900);
      if(reviews===1) {
        const missing=data.afterContext.elements.find(row=>row.label==='Unfilled project');assert(missing);
        return native({verdict:'revise',message:'The gallery contains an empty gray block rather than artwork.',requirements:[{description:'Show the available artwork in a finished portfolio composition',status:'unresolved',layerIds:[missing.id]}],notes:[],correction:'Use the uploaded artwork, establish the requested expressive composition and allow a taller scrolling page. Preserve the original scope.'});
      }
      assert.equal(data.afterContext.page.height,1800);assert.equal(data.afterContext.elements.filter(row=>row.type==='image').length,4);
      assert(parts.filter(part=>part.type==='image').length>=2,'review receives rendered draft images');
      return native({verdict:'ready',message:'The uploaded artwork, typography and scrolling sections are present.',requirements:[{description:'Finished composition with artwork and complete sections',status:'met',layerIds:[]}],notes:[]});
    }
    generations++;assert.equal(data.request,'- Expressive artist portfolio');
    assert.equal(data.context.capabilities.automaticImagePlacement,true);assert.equal(data.context.capabilities.canGrowPage,true);assert.equal(data.context.capabilities.maxPageHeight,20000);
    assert.match(body.system_instruction,/not a requirement to fit a whole website in one screen/);
    assert.match(body.system_instruction,/do not force a universal palette/);
    assert(assets.every(id=>data.context.assetCatalog.some(row=>row.id==='local:'+id)));
    assert.equal(body.stream,true);
    if(generations===1)return native(empty);
    assert(data.context.draftReview.correction.includes('uploaded artwork'));assert.deepEqual(data.context.draftReview.proposal.elements,empty.elements);
    assert.equal(data.context.page.height,900,'refinement starts from original document');
    const text=JSON.stringify(finished),events=[{event_type:'step.start',index:0,step:{type:'model_output'}},{event_type:'step.delta',index:0,delta:{type:'text',text:text.slice(0,500)}},{event_type:'step.delta',index:0,delta:{type:'text',text:text.slice(500)}},{event_type:'step.stop',index:0},{event_type:'interaction.completed',interaction:{status:'completed'}}];
    return new Response(events.map(event=>'data: '+JSON.stringify(event)+'\n\n').join(''),{headers:{'content-type':'text/event-stream'}});
  };
  await panel.locator('#wa-prompt').fill('- Expressive artist portfolio');await panel.locator('[data-send]').click();
  await page.waitForFunction(()=>!document.querySelector('#wa-prompt').disabled);
  const apply=panel.getByRole('button',{name:'Apply changes',exact:true});await apply.waitFor();
  assert.equal(generations,2);assert.equal(reviews,2);assert.equal(await snapshot(),original,'neither empty draft nor refinement mutates the live document');
  const bitmap=page.locator('.wa-preview-bitmap');
  const pixel=await bitmap.evaluate(canvas=>[...canvas.getContext('2d').getImageData(Math.floor(canvas.width*800/1440),Math.floor(canvas.height*200/1800),1,1).data]);
  assert(pixel[0]>200&&pixel[1]<150&&pixel[2]<100,'preview paints actual artwork pixels');
  if(process.env.WEBWORKS_COMPOSITION_SCREENSHOT)await bitmap.screenshot({path:process.env.WEBWORKS_COMPOSITION_SCREENSHOT});
  await apply.click();const after=JSON.parse(await snapshot()),before=JSON.parse(original);
  assert(!JSON.stringify(after.elements).includes('assetQuery'),'automatic requests become ordinary editable image layers');assert.equal(after.height,1800);assert.equal(after.history,before.history+1);
  const nodes=after.order.flatMap(id=>after.elements[id].children || []),images=nodes.filter(row=>row.type==='image');
  assert.equal(images.length,4);assert(images.every(row=>/^data:image\//.test(row.src)));
  const headline=nodes.find(row=>row.label==='Headline');assert.equal(headline.fontFamily,'Georgia');
  const editable=await page.evaluate(()=>{
    const root=Object.values(State.peekElements()).find(row=>row.label==='Hero');
    if(!State.enterFrameEdit(root.id))return false;
    const proxy=Object.values(State.peekElements()).find(row=>row._groupChild&&row.label==='Headline');
    if(proxy)State.selectElement(proxy.id);
    const selected=!!proxy&&State.getSelectedIds().includes(proxy.id)&&State.getElement(proxy.id).type==='text';
    State.exitGroupEdit();return selected;
  });assert(editable,'generated frame contents remain native and selectable for editing');
  await page.locator('#btn-undo').click();const undone=JSON.parse(await snapshot());delete undone.history;delete before.history;assert.deepEqual(undone,before);
  assert.deepEqual(errors,[]);
  console.log('AI composition browser: empty-gallery feedback -> separate original-based refinement -> second review, streamed Gemini refinement, automatic uploaded-image lookup and actual artwork pixels, 1800px document, editable typography, Apply and Undo passed (controlled provider)');
};
