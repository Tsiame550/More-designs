'use strict';
const assert=require('node:assert/strict');
module.exports=async(page,errors)=>{
  await page.evaluate(()=>{Components.renderComponentsSidebar();document.getElementById('panel-components').style.display='block';});
  // Use the same card handlers as the visible library, independent of rail state.
  const click=async name=>page.evaluate(name=>document.querySelector('#panel-components .comp-card[data-comp="'+name+'"]').click(),name);
  for(const bp of ['desktop','tablet','mobile'])for(const name of ['Button','Toggle','Badge','Avatar','Table','Navbar']){
    await page.evaluate(bp=>{if(State.getActiveGroupId())State.exitGroupEdit();CanvasFeatures.setActiveBreakpoint(bp,{silent:true});CanvasFeatures.setAutoFit(false);State.clearCanvasSilent();Canvas.setZoom(75);},bp);
    await click(name);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const result=await page.evaluate(()=>{
      const id=State.getSelectedIds()[0],box=document.querySelector('.canvas-element[data-element-id="'+id+'"]').getBoundingClientRect(),vp=document.getElementById('canvas-viewport').getBoundingClientRect();
      return {zoom:Canvas.getZoom(),inside:box.left>=vp.left-1&&box.right<=vp.right+1&&box.top>=vp.top-1&&box.bottom<=vp.bottom+1};
    });
    assert(result.zoom<=75,'Inserting '+name+' does not increase zoom on '+bp);
    if(['Button','Toggle','Badge','Avatar'].includes(name))assert.equal(result.zoom,75,'Small presets keep the chosen zoom');
    assert(result.inside,'The inserted '+name+' is revealed inside the viewport on '+bp);
  }
  await page.evaluate(()=>{CanvasFeatures.setActiveBreakpoint('desktop',{silent:true});State.clearCanvasSilent();Canvas.setZoom(50);});
  await click('Button');await page.evaluate(()=>Canvas.zoomToSelection());
  assert(await page.evaluate(()=>Canvas.getZoom()>50),'Explicit Zoom to selection still enlarges a small control');
  await page.evaluate(()=>{State.clearCanvasSilent();Canvas.setZoom(75);});
  await click('Input');assert(await page.evaluate(()=>Canvas.getZoom()<=75),'Individual form controls do not magnify on insertion');
  await page.evaluate(()=>State.clearCanvasSilent());
  await click('Table');
  const table=await page.evaluate(()=>{const e=Object.values(State.get('elements')).find(e=>e.designPreset==='table');return {id:e.id,type:e.type,children:e.children,variants:e.responsive};});
  assert.equal(table.type,'frame');assert.equal(table.children.filter(n=>n.tableCell).length,9);
  assert(table.variants.mobile.width<=342);
  assert(table.variants.mobile.children.every(n=>n.x+n.width<=342));
  await page.evaluate(id=>{const current=State.getElement(id);current.children.find(n=>n.tableCell).textColor='#b42318';Canvas.selectElement(id);ComponentPresets.tablePanel(State.getElement(id),document.getElementById('prop-section-component'));},table.id);
  await page.evaluate(()=>document.getElementById('preset-edit-table').click());
  await page.locator('#preset-table-dialog input').first().fill('Taylor Chen');
  await page.getByRole('button',{name:'Add row',exact:true}).click();
  await page.getByRole('button',{name:'Save table',exact:true}).click();
  assert.equal(await page.evaluate(id=>State.getElement(id).children.filter(n=>n.tableCell).length,table.id),12);
  assert.equal(await page.evaluate(id=>State.getElement(id).children.find(n=>n.tableCell).text,table.id),'Taylor Chen');
  assert.equal(await page.evaluate(id=>State.getElement(id).children.find(n=>n.tableCell).textColor,table.id),'#b42318','data edits retain cell styling');
  await page.evaluate(()=>State.undo());
  assert.equal(await page.evaluate(id=>State.getElement(id).children.filter(n=>n.tableCell).length,table.id),9);
  for(const name of ['Card','Navbar','Toggle','Avatar','Badge','Button'])await click(name);
  const count=await page.evaluate(()=>Object.keys(State.get('elements')).length);
  await click('Form');
  const form=await page.evaluate(()=>{const all=Object.values(State.get('elements'));const f=all.find(n=>n.type==='form-container');return {f,linked:all.filter(n=>n.formRef===f.formName)};});
  assert.equal(form.linked.length,5);assert(form.linked.filter(n=>n.showFieldLabel).length===3);
  await page.evaluate(()=>State.undo());
  assert.equal(await page.evaluate(()=>Object.keys(State.get('elements')).length),count,'complete form has one undo step');
  await click('Input');
  await click('Validation');
  await click('Link');
  assert(await page.evaluate(()=>Object.values(State.get('elements')).some(n=>n.type==='form-button'&&n.linkUrl==='https://example.com')));
  assert(await page.evaluate(()=>Object.values(State.get('elements')).some(n=>n.type==='form-input'&&n.showFieldLabel)));
  await page.evaluate(()=>{const search=document.getElementById('components-search-input');search.value='table';search.dispatchEvent(new Event('input'));});
  assert.equal(await page.evaluate(()=>document.querySelector('#panel-components [data-comp="Table"]').style.display),'');
  assert.equal(await page.evaluate(()=>document.querySelector('#panel-components [data-comp="Card"]').style.display),'none');
  await page.evaluate(()=>{const s=document.getElementById('components-search-input');s.value='';s.dispatchEvent(new Event('input'));Canvas.renderAll();});
  await page.evaluate(()=>{ComponentPresets.contactForm();Canvas.zoomToSelection();});
  await page.screenshot({path:'/tmp/component-presets.png'});
  await page.locator('[data-rail-tab="components"]').click();
  await page.screenshot({path:'/tmp/component-library.png'});
  assert(await page.evaluate(()=>Object.values(State.get('elements')).some(n=>n.type==='form-validation'&&n.validationVisible&&n.message)));

  await page.evaluate(()=>{CanvasFeatures.setActiveBreakpoint('desktop',{silent:true});State.clearCanvasSilent();ComponentPresets.contactForm();ComponentPresets.insert('Table');});
  const html=await page.evaluate(()=>CodeGen.generatePage('html'));
  const exported=await page.context().newPage();
  try {
    for(const width of [1440,768,390]) {
      await exported.setViewportSize({width,height:900});await exported.setContent(html);
      assert(await exported.getByRole('textbox',{name:'Full name',exact:true}).isVisible());
      assert(await exported.getByText('Let’s talk',{exact:true}).isVisible());
      assert(await exported.getByText('Alex Morgan',{exact:true}).isVisible());
      assert(await exported.getByRole('button',{name:'Send message',exact:true}).isVisible());
      const geometry=await exported.evaluate(()=>({checkbox:document.querySelector('input[type=checkbox]').getBoundingClientRect().width,button:document.querySelector('button[type=submit]').getBoundingClientRect().bottom,table:[...document.querySelectorAll('*')].find(n=>n.textContent==='Team members')?.getBoundingClientRect().top}));
      assert(geometry.checkbox<=20,'checkbox retains native size');
      assert(geometry.table>geometry.button,'table stays below the complete form');
      assert.equal(await exported.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'export fits '+width);
      await exported.screenshot({path:'/tmp/component-export-'+width+'.png',fullPage:true});
    }
  } finally {await exported.close();}
  // Rebuilding row data preserves styling and supports the fully empty table.
  await page.evaluate(id=>{Canvas.selectElement(id);ComponentPresets.tablePanel(State.getElement(id),document.getElementById('prop-section-component'));},await page.evaluate(()=>Object.values(State.get('elements')).find(n=>n.designPreset==='table').id));
  await page.locator('#preset-edit-table').click();
  for(let i=0;i<3;i++)await page.getByRole('button',{name:'Remove row 1',exact:true}).click();
  await page.getByRole('button',{name:'Save table',exact:true}).click();
  assert.equal(await page.evaluate(()=>Object.values(State.get('elements')).find(n=>n.designPreset==='table').children.filter(n=>n.tableCell).length),0);
  assert(await page.evaluate(()=>Object.values(State.get('elements')).find(n=>n.designPreset==='table').responsive.mobile.children.some(n=>n.text==='No team members yet')));
  await page.evaluate(()=>State.undo());
  assert.equal(await page.evaluate(()=>Object.values(State.get('elements')).find(n=>n.designPreset==='table').children.filter(n=>n.tableCell).length),9);

  await page.evaluate(()=>{State.clearCanvasSilent();State.setProtoLinks([]);ComponentPresets.insert('Navbar');ComponentPresets.insert('Button');ComponentPresets.insert('Table');});
  const bytes=await page.evaluate(async()=>Array.from(new Uint8Array(await(await ExportZip.buildZipBlob('html',{scope:'current',flatRoot:true})).arrayBuffer())));
  const zip=new(require('adm-zip'))(Buffer.from(bytes)),origin=new URL(page.url()).origin;
  await page.context().route(origin+'/polished-presets/**',route=>{const name=new URL(route.request().url()).pathname.split('/polished-presets/')[1],entry=zip.getEntry(name);return route.fulfill(entry?{body:zip.readFile(entry),contentType:name.endsWith('.js')?'application/javascript':name.endsWith('.css')?'text/css':'text/html'}:{status:404,body:name});});
  const preview=await page.context().newPage();preview.on('pageerror',e=>errors.push(e.message));
  try{for(const width of [1440,768,390]){
    await preview.setViewportSize({width,height:1000});await preview.goto(origin+'/polished-presets/index.html');
    await preview.getByRole('button',{name:'Get started',exact:true}).waitFor();
    assert.equal(await preview.getByRole('button',{name:'Get started',exact:true}).getByText('Get started',{exact:true}).evaluate(n=>getComputedStyle(n).textAlign),'center','Button label retains its canvas alignment');
    const member=preview.getByText('Alex Morgan',{exact:true});
    assert.equal(await member.evaluate(n=>getComputedStyle(n.closest('[data-more-id]')).justifyContent),'center','Table cells retain vertical alignment');
    const nav=preview.getByRole('navigation',{name:'Primary navigation'}),menu=nav.getByRole('button',{name:'Toggle navigation menu'});
    if(width===390){
      await menu.click();assert.equal(await menu.getAttribute('aria-expanded'),'true');
      assert(await nav.getByRole('region').getByText('Services',{exact:true}).isVisible());
      await menu.press('Space');assert.equal(await menu.getAttribute('aria-expanded'),'false');
      await menu.press('Enter');assert.equal(await menu.getAttribute('aria-expanded'),'true');
      await menu.click();
    }else assert.equal(await menu.isVisible(),false);
    assert.equal(await preview.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'Presets fit '+width);
    await preview.screenshot({path:'/tmp/polished-presets-'+width+'.png',fullPage:true});
  }}finally{await preview.close();}
  assert.deepEqual(errors,[]);
  console.log('Component presets: populated native layers, mobile bounds, editable table data, atomic form undo, labeled fields and search passed');
};
