'use strict';
const assert=require('node:assert/strict');
module.exports=async(page,errors)=>{
  await page.evaluate(()=>{Components.renderComponentsSidebar();document.getElementById('panel-components').style.display='block';});
  // Use the same card handlers as the visible library, independent of rail state.
  const click=async name=>page.evaluate(name=>document.querySelector('#panel-components .comp-card[data-comp="'+name+'"]').click(),name);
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
  assert.deepEqual(errors,[]);
  console.log('Component presets: populated native layers, mobile bounds, editable table data, atomic form undo, labeled fields and search passed');
};
