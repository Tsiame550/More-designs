'use strict';
const assert=require('node:assert/strict');
module.exports=async(page,errors)=>{
  const origin=new URL(page.url()).origin;
  await page.evaluate(()=>{State.clearCanvasSilent();State.setProtoLinks([]);CanvasFeatures.setAutoFit(false);Components.renderComponentsSidebar();});
  const add=async name=>page.evaluate(name=>{document.querySelector('#panel-components [data-comp="'+name+'"]').click();return State.getSelectedIds()[0];},name);
  const tabs=await add('Tabs');
  await page.locator('#component-editing-state').selectOption('1');
  assert.equal(await page.evaluate(id=>State.getElement(id).interactive.initial,tabs),1);
  await page.locator('#btn-undo').click();assert.equal(await page.evaluate(id=>State.getElement(id).interactive.initial,tabs),0,'State change is one Undo step');
  await page.locator('#btn-redo').click();assert.equal(await page.evaluate(id=>State.getElement(id).interactive.initial,tabs),1);
  // Edit an inactive-at-insertion panel through the actual nested frame inspector.
  await page.evaluate(id=>{Canvas.selectElement(id);State.enterFrameEdit(id);const panel=Object.values(State.peekElements()).find(n=>n._groupChild&&n.componentPart?.role==='panel'&&n.componentPart.index===1);if(!panel)throw Error('State panel not editable');State.enterFrameEdit(panel.id);const title=Object.values(State.peekElements()).find(n=>n._groupChild&&n.type==='text');Canvas.selectElement(title.id);},tabs);
  await page.locator('#content-text-input').fill('Features edited manually');await page.locator('#content-text-input').dispatchEvent('change');
  await page.evaluate(()=>State.exitGroupEdit());
  for(const bp of ['tablet','mobile']){
    await page.evaluate(({id,bp})=>{CanvasFeatures.setActiveBreakpoint(bp,{silent:true});Canvas.selectElement(id);},{id:tabs,bp});
    await page.locator('#component-editing-state').selectOption('2');
    await page.evaluate(id=>{State.enterFrameEdit(id);const panel=Object.values(State.peekElements()).find(n=>n._groupChild&&n.componentPart?.role==='panel'&&n.componentPart.index===2);State.enterFrameEdit(panel.id);const title=Object.values(State.peekElements()).find(n=>n._groupChild&&n.type==='text');Canvas.selectElement(title.id);},tabs);
    await page.locator('#content-text-input').fill(bp+' details');await page.locator('#content-text-input').dispatchEvent('change');await page.evaluate(()=>State.exitGroupEdit());
  }
  await page.evaluate(id=>{CanvasFeatures.setActiveBreakpoint('desktop',{silent:true});Canvas.selectElement(id);},tabs);
  await page.locator('#component-editing-state').selectOption('1');
  const copy=await page.evaluate(id=>{const copy=State.duplicateElement(id);State.updateElement(copy.id,{x:24,y:350,responsive:{...copy.responsive,tablet:{...copy.responsive.tablet,x:24,y:350},mobile:{...copy.responsive.mobile,x:24,y:350}}});return copy.id;},tabs);
  const wrapper=await page.evaluate(id=>{
    const child=JSON.parse(JSON.stringify(State.getElement(id)));child.x=0;child.y=0;Object.values(child.responsive||{}).forEach(v=>{v.x=0;v.y=0;});State.deleteElement(id);
    return State.addElement({type:'frame',label:'Nested component stack',x:24,y:350,width:620,height:248,autoLayout:{enabled:true,direction:'column',gap:0},children:[child],responsive:{tablet:{x:24,y:350,width:620},mobile:{x:24,y:350,width:342}}}).id;
  },copy);
  console.log('Native state selection, nested edit and duplication passed');
  const accordion=await add('Accordion');
  const snapshot=await page.evaluate(()=>JSON.parse(JSON.stringify(State.captureDocument())));
  await page.evaluate(doc=>{State.loadSnapshot(doc);Canvas.renderAll();},snapshot);
  assert.equal(await page.evaluate(id=>State.getElement(id).interactive.type,accordion),'accordion');
  const findRoot=(frame,type,id)=>frame.locator('[data-more-ui="'+type+'"][data-more-id="'+id+'"]');
  async function exercise(frame,width=1440){
    const first=findRoot(frame,'tabs',tabs),second=findRoot(frame,'tabs',copy),faq=findRoot(frame,'accordion',accordion);
    await first.getByRole('tab',{name:'Features',exact:true}).waitFor();
    assert.equal(await first.getByRole('tab',{name:'Features',exact:true}).getAttribute('aria-selected'),'true');
    await first.getByRole('tabpanel').getByText('Features edited manually',{exact:true}).waitFor();
    await first.getByRole('tab',{name:'Details',exact:true}).click();
    await first.getByRole('tabpanel').getByText(width<=390?'mobile details':width<=768?'tablet details':'The details matter',{exact:true}).waitFor();
    assert.equal(await second.getByRole('tab',{name:'Features',exact:true}).getAttribute('aria-selected'),'true','Duplicate state is independent');
    await first.getByRole('tab',{name:'Details',exact:true}).press('Home');
    assert.equal(await first.getByRole('tab',{name:'Overview',exact:true}).getAttribute('aria-selected'),'true');
    await first.getByRole('tab',{name:'Overview',exact:true}).press('ArrowRight');
    await first.getByRole('tabpanel').getByText('Features edited manually',{exact:true}).waitFor();
    const firstQuestion=faq.getByRole('button',{name:'What is included?',exact:true});
    assert.equal(await firstQuestion.getAttribute('aria-expanded'),'true');
    const expanded=await faq.boundingBox();await firstQuestion.click();
    assert.equal(await firstQuestion.getAttribute('aria-expanded'),'false');
    assert((await faq.boundingBox()).height<expanded.height-80,'Collapsed content leaves document flow');
    await faq.getByRole('button',{name:'Can I customize the design?',exact:true}).focus();
    await faq.getByRole('button',{name:'Can I customize the design?',exact:true}).press('Space');
    await faq.getByRole('region').getByText('Make it your own',{exact:true}).waitFor();
    assert.equal(await firstQuestion.getAttribute('aria-expanded'),'false');
    await faq.getByRole('button',{name:'Can I customize the design?',exact:true}).press('ArrowDown');
    assert.equal(await faq.getByRole('button',{name:'How do I get started?',exact:true}).evaluate(el=>el===document.activeElement),true);
    const ids=await frame.locator('[role=tab],[role=tabpanel],[role=region]').evaluateAll(nodes=>nodes.map(n=>n.id));
    assert.equal(new Set(ids).size,ids.length,'Component control/panel IDs remain unique');
  }
  console.log('Testing interactive preview');
  await page.locator('#btn-preview').click();await exercise(page.frameLocator('#lcr-iframe'));await page.locator('#lcr-close-btn').click();
  assert.equal(await page.evaluate(id=>State.getElement(id).interactive.initial,tabs),1,'Preview state is disposable');
  const bytes=await page.evaluate(async()=>Array.from(new Uint8Array(await(await ExportZip.buildZipBlob('html',{scope:'current',flatRoot:true})).arrayBuffer())));
  const zip=new(require('adm-zip'))(Buffer.from(bytes));
  await page.context().route(origin+'/state-components/**',route=>{const name=new URL(route.request().url()).pathname.split('/state-components/')[1],entry=zip.getEntry(name);return route.fulfill(entry?{body:zip.readFile(entry),contentType:name.endsWith('.js')?'application/javascript':name.endsWith('.css')?'text/css':'text/html'}:{status:404,body:name});});
  const exported=await page.context().newPage();exported.on('pageerror',e=>errors.push(e.message));
  for(const width of [1440,768,390]){
    console.log('Testing component export at '+width+'px');
    await exported.setViewportSize({width,height:1000});await exported.goto(origin+'/state-components/index.html');await exercise(exported,width);
    assert.equal(await exported.locator('[style]').count(),0,'Runtime stays stylesheet-only');
    await exported.screenshot({path:'/tmp/interactive-components-'+width+'.png',fullPage:true});
  }
  await exported.close();
  await page.evaluate(id=>{Canvas.selectElement(id);State.enterFrameEdit(id);const child=Object.values(State.peekElements()).find(n=>n._groupChild&&n.interactive);Canvas.selectElement(child.id);},wrapper);
  await page.locator('#component-editing-state').selectOption('2');
  assert.equal(await page.evaluate(id=>State.captureDocument().elements[id].children[0].interactive.initial,wrapper),2,'Nested state picker updates the real child');
  await page.evaluate(()=>State.exitGroupEdit());await page.locator('#btn-undo').click();
  assert.equal(await page.evaluate(id=>State.getElement(id).children[0].interactive.initial,wrapper),1,'Nested state change has one Undo step');
  const reactMessage=await page.evaluate(()=>{try{CodeGen.generatePage('react',{strict:true});return '';}catch(error){return error.userMessage;}});
  assert.match(reactMessage,/HTML export/,'React export explains how to preserve state behavior');
  assert.deepEqual(errors,[]);
  console.log('Interactive components: native insertion, state picker Undo/Redo, manual nested editing, independent duplicates, save/reload, preview, exported tabs/accordions and keyboard controls at three widths passed');
};
