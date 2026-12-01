'use strict';
const assert=require('assert/strict');
module.exports=async function(page,errors){
  await page.evaluate(()=>{State.set('elements',{});State.set('layerOrder',[]);State.set('frameWidth',1440);State.set('frameHeight',900);State.set('desktopFrameSize',{width:1440,height:900});CanvasFeatures.setActiveBreakpoint('desktop',{silent:true});});
  const originalId=await page.evaluate(()=>State.addElement({type:'text',text:'Keep my original design',label:'Original',x:20,y:20,width:300,height:50}).id);
  await page.locator('[data-rail-tab=templates]').click();
  assert.equal(await page.locator('#tpl-scroll [data-native-pack]').count(),0,'No hardcoded template gallery');
  await page.locator('#tpl-grid-popular .tpl-card').filter({hasText:'Moss Studio'}).click();
  await page.waitForFunction(()=>Object.values(State.get('elements')).some(e=>e.label==='Hero headline'));
  assert.equal(await page.locator('#native-library-dialog').count(),0,'Catalog selection loads the canvas directly');
  assert.equal(await page.evaluate(id=>!!State.getElement(id),originalId),false,'Full template replaces the canvas');
  await page.evaluate(()=>State.undo());
  assert.equal(await page.evaluate(id=>State.getElement(id)?.text,originalId),'Keep my original design','One Undo restores the previous design');
  await page.evaluate(()=>Templates.use({id:'native-moss',name:'Moss Studio',format:'native'}));
  let count=await page.evaluate(()=>State.getLayerOrder().length);assert(count>=24, 'native layer count: '+count);
  const image=await page.evaluate(()=>Object.values(State.get('elements')).find(e=>e.type==='image').src);
  assert(image.startsWith('data:image/jpeg;base64,'),'bundled imagery is embedded for save/export');
  assert(await page.evaluate(async()=>{const img=new Image();img.src=Object.values(State.get('elements')).find(e=>e.type==='image').src;await img.decode();return img.naturalWidth>0;}));
  // Validate resolved geometry at every device and every style, independent of auto-fit.
  for(const pack of ['moss','form','orbit']){
    if(pack!=='moss')await page.evaluate(async pack=>{State.set('elements',{});State.set('layerOrder',[]);await NativeLibrary.insert(pack);},pack);
    for(const bp of ['desktop','tablet','mobile']){
      const check=await page.evaluate(bp=>{
        CanvasFeatures.setActiveBreakpoint(bp,{silent:true});Canvas.renderAll();
        const width=bp==='desktop'?1440:bp==='tablet'?768:390;
        const nodes=Object.values(State.get('elements')).map(e=>CanvasFeatures.resolveElement(e)).filter(e=>e.visible!==false);
        return {outside:nodes.filter(e=>e.x<0||e.x+e.width>width+.5).map(e=>e.label),height:State.get('frameHeight'),bottom:Math.max(...nodes.map(e=>e.y+e.height)),ids:nodes.map(e=>e.id)};
      },bp);
      assert.deepEqual(check.outside,[],pack+' '+bp+' stays within the artboard');
      assert(check.height>=check.bottom,pack+' '+bp+' artboard contains the footer');
      const headlineId=await page.evaluate(()=>Object.values(State.get('elements')).find(e=>e.label==='Hero headline').id);
      await page.locator('.canvas-element[data-element-id="'+headlineId+'"]').click({force:true});
      await page.locator('#content-text-input').fill('Manually edited headline');
      await page.locator('#content-text-input').dispatchEvent('change');
      assert.equal(await page.evaluate(id=>CanvasFeatures.resolveElement(State.getElement(id)).text,headlineId),'Manually edited headline');
      await page.locator('#btn-undo').click();
      const restored=await page.evaluate(id=>CanvasFeatures.resolveElement(State.getElement(id)).text,headlineId);
      assert.equal(restored,pack==='moss'?'Spaces to':pack==='form'?'Good design.':'Less busywork.',pack+' '+bp+' manual edit undo');
      if(process.env.WEBWORKS_SCREENSHOTS){const path=require('path'),fs=require('fs');fs.mkdirSync(process.env.WEBWORKS_SCREENSHOTS,{recursive:true});await page.screenshot({path:path.join(process.env.WEBWORKS_SCREENSHOTS,pack+'-'+bp+'.png')});}
    }
    await page.evaluate(()=>CanvasFeatures.setActiveBreakpoint('desktop',{silent:true}));
    const html=await page.evaluate(()=>CodeGen.generatePage('html'));
    const exported=await page.context().newPage();
    try {
      for(const width of [1440,768,390]) {
        await exported.setViewportSize({width,height:1200});await exported.setContent(html);
        await exported.evaluate(()=>document.fonts.ready);
        assert.equal(await exported.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,pack+' export has no horizontal overflow at '+width);
        assert(await exported.getByText(pack==='moss'?'Spaces to':pack==='form'?'Good design.':'Less busywork.',{exact:true}).isVisible(),pack+' export heading at '+width);
        const clipped=await exported.evaluate(()=>Array.from(document.querySelectorAll('p,h1,h2,h3,span')).filter(e=>e.textContent.trim()&&e.clientWidth&&((e.scrollWidth>e.clientWidth+2)||(e.scrollHeight>e.clientHeight+2))).map(e=>({text:e.textContent,width:e.clientWidth,height:e.clientHeight,scrollHeight:e.scrollHeight})));
        assert.deepEqual(clipped,[],pack+' export text fits at '+width);
        if(width===1440 && process.env.NATIVE_CATALOG_PREVIEWS)await exported.screenshot({path:require('path').join(process.env.NATIVE_CATALOG_PREVIEWS,'native-'+pack+'.png'),clip:{x:0,y:0,width:1440,height:900}});
        if(process.env.WEBWORKS_SCREENSHOTS)await exported.screenshot({path:require('path').join(process.env.WEBWORKS_SCREENSHOTS,pack+'-export-'+width+'.png'),fullPage:true});
      }
    } finally {await exported.close();}
    // Insert and undo only the new section, preserving all existing native layers.
    const before=await page.evaluate(()=>JSON.stringify(State.get('elements')));
    const oldHeight=await page.evaluate(()=>State.get('frameHeight'));
    await page.evaluate(()=>NativeLibrary.insert('moss','features'));
    const appended=await page.evaluate(()=>State.getLayerOrder().length);assert(appended>Object.keys(JSON.parse(before)).length);
    await page.evaluate(()=>State.undo());
    assert.equal(await page.evaluate(()=>JSON.stringify(State.get('elements'))),before,'single Undo restores existing content');
    assert.equal(await page.evaluate(()=>State.get('frameHeight')),oldHeight,'Undo restores page height');
    // Inserting on mobile creates all device layouts without changing unrelated content.
    await page.evaluate(async()=>{CanvasFeatures.setActiveBreakpoint('mobile',{silent:true});await NativeLibrary.insert('form','hero');});
    const overflow=await page.evaluate(()=>Object.values(State.get('elements')).map(e=>CanvasFeatures.resolveElement(e)).filter(e=>e.visible!==false&&e.x+e.width>391).map(e=>e.label));
    assert.deepEqual(overflow,[]);
    await page.evaluate(()=>{State.undo();CanvasFeatures.setActiveBreakpoint('desktop',{silent:true});});
  }
  const footer=await page.evaluate(async()=>{const nodes=await NativeLibrary.insert('orbit','footer');const form=nodes.find(n=>n.type==='form-container');const saved=State.captureDocument();return {form:State.getElement(form.id),refs:nodes.filter(n=>n.formRef).map(n=>n.formRef),saved:saved.elements[form.id]};});
  assert.equal(footer.form.formDestination,'project');assert.equal(footer.saved.formDestination,'project');assert(footer.refs.every(ref=>ref===footer.form.formName),'Reusable form controls retain their unique owner');
  await page.evaluate(()=>State.undo());
  await page.evaluate(()=>{moreSwitchRailTab('components');Components.renderComponentsSidebar();});
  assert.equal(await page.locator('#panel-components [data-native-pack]').count(),3,'sections available from Components');
  assert.deepEqual(errors,[]);
  console.log('Native library: published catalog to canvas, embedded bytes, three styles/devices, native editing, safe append and single Undo passed');
};
