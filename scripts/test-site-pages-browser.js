'use strict';
const assert=require('node:assert/strict');
module.exports=async(page,errors,hooks)=>{
  const origin=new URL(page.url()).origin;
  await page.evaluate(()=>{ApiBridge.attachFile('site-pages-check','Website test');window._more_API_BASE=location.origin;});
  const initial=await page.evaluate(()=>({id:State.getActivePageId(),count:State.getPages().length,elements:JSON.stringify(State.peekElements())}));
  await page.evaluate(id=>State.renamePage(id,'Home'),initial.id);
  if(!await page.locator('#website-tools summary').isVisible())await page.locator('[data-rail-tab=pages]').click();
  await page.locator('#website-tools summary').click();
  await page.getByRole('button',{name:'Create page designs',exact:true}).click();await page.locator('#website-style').selectOption('orbit');await page.locator('#website-create').click();await page.locator('#website-builder').waitFor({state:'detached'});
  const site=await page.evaluate(()=>State.get('pages').filter(p=>p.siteProjectId).map(p=>({id:p.id,name:p.name,slug:p.slug})));
  assert.equal(site.length,4);assert.equal(await page.evaluate(()=>SitePages.routes().find(p=>p.href==='index.html').id),site.find(p=>p.slug==='home').id,'The newly created website gets the homepage entrypoint');assert.equal(await page.evaluate(()=>State.getPages().length),initial.count+4);
  await page.evaluate(()=>State.undo());assert.equal(await page.evaluate(()=>State.getPages().length),initial.count);assert.equal(await page.evaluate(()=>JSON.stringify(State.peekElements())),initial.elements,'Website creation is a single reversible transaction');
  await page.evaluate(()=>State.redo());assert.equal(await page.evaluate(()=>State.getPages().length),initial.count+4);
  const ids=Object.fromEntries(site.map(p=>[p.slug,p.id]));
  const allNodes=()=>page.evaluate(()=>{State._flushActivePage();return State.get('pages').filter(p=>p.siteProjectId).map(p=>({id:p.id,elements:p.id===State.getActivePageId()?State.peekElements():p.elements}));});
  async function edit(label,text){const id=await page.evaluate(label=>Object.values(State.peekElements()).find(n=>n.label===label).id,label);await page.evaluate(id=>Canvas.selectElement(id),id);await page.locator('#content-text-input').fill(text);await page.locator('#content-text-input').press('Tab');return id;}
  await edit('Brand','ORBIT / TOGETHER');
  assert((await allNodes()).every(p=>Object.values(p.elements).find(n=>n.label==='Brand').text==='ORBIT / TOGETHER'),'Header edits propagate across pages');
  await page.evaluate(id=>SitePages.navigate(id),ids.about);await edit('Hero headline','Our independent story');
  await page.evaluate(id=>SitePages.navigate(id),ids.services);await page.evaluate(()=>State.undo());
  assert.equal(await page.evaluate(()=>State.getActivePageId()),ids.about,'Document Undo follows the edited page');
  assert((await allNodes()).every(p=>Object.values(p.elements).find(n=>n.label==='Brand').text==='ORBIT / TOGETHER'));
  await page.evaluate(()=>State.redo());
  assert.equal(Object.values((await allNodes()).find(p=>p.id===ids.about).elements).find(n=>n.label==='Hero headline').text,'Our independent story');
  const positions=(await allNodes()).map(p=>{const n=Object.values(p.elements).find(n=>n.label==='Footer invitation');return [p.id,n.y,n.responsive.tablet.y,n.responsive.mobile.y];});
  await page.evaluate(id=>SitePages.navigate(id),ids.contact);await edit('Footer invitation','Let’s build a better future.');
  let nodes=await allNodes();assert(nodes.every(p=>Object.values(p.elements).find(n=>n.label==='Footer invitation').text==='Let’s build a better future.'));
  assert.deepEqual(nodes.map(p=>{const n=Object.values(p.elements).find(n=>n.label==='Footer invitation');return[p.id,n.y,n.responsive.tablet.y,n.responsive.mobile.y];}),positions,'Shared footer edits preserve each page’s placement');
  await page.evaluate(()=>State.undo());assert((await allNodes()).every(p=>Object.values(p.elements).find(n=>n.label==='Footer invitation').text!=='Let’s build a better future.'));await page.evaluate(()=>State.redo());
  await page.evaluate(()=>{const n=Object.values(State.peekElements()).find(n=>n.label==='Navigation 2');State.deleteElement(n.id);});assert((await allNodes()).every(p=>!Object.values(p.elements).some(n=>n.label==='Navigation 2')));await page.evaluate(()=>State.undo());assert((await allNodes()).every(p=>Object.values(p.elements).some(n=>n.label==='Navigation 2')));
  const footer=await page.evaluate(()=>Object.values(State.peekElements()).find(n=>n.label==='Footer invitation').id);await page.evaluate(id=>{Canvas.selectElement(id);SitePages.detach();},footer);await edit('Footer invitation','Only on Contact');
  assert.equal((await allNodes()).filter(p=>Object.values(p.elements).find(n=>n.label==='Footer invitation').text==='Only on Contact').length,1);
  await page.evaluate(()=>{State.undo();State.undo();});
  // New manual pages can reuse the existing shared sections.
  const extra=await page.evaluate(()=>{const pg=State.addPage('Extra');SitePages.navigate(pg.id);SitePages.useSection('header');SitePages.useSection('footer');return pg.id;});
  assert.equal(await page.evaluate(()=>Object.values(State.peekElements()).filter(n=>n.siteSection?.kind==='header').length),5);
  await page.evaluate(()=>State.undo());assert.equal(await page.evaluate(()=>Object.values(State.peekElements()).some(n=>n.siteSection?.kind==='footer')),false);await page.evaluate(()=>State.redo());
  await page.evaluate(({home,about})=>{SitePages.navigate(home);State.renamePage(about,'Team & Story');},ids);
  assert.equal(await page.evaluate(id=>SitePages.routes().find(p=>p.id===id).href,ids.about),'about.html','Page rename keeps stable published addresses');
  // A page copy must not overwrite its source in the exported site.
  await page.evaluate(id=>State.duplicatePage(id),ids.services);
  const routes=await page.evaluate(()=>SitePages.routes());assert.equal(new Set(routes.map(r=>r.href)).size,routes.length);
  // Preview page navigation stays within the isolated live preview.
  await page.locator('#btn-preview').click();const preview=page.frameLocator('#lcr-iframe');await preview.getByRole('link',{name:'Services',exact:true}).click();
  await page.waitForFunction(id=>State.getActivePageId()===id,ids.services);await preview.getByText('Good work.',{exact:true}).waitFor();await page.locator('#lcr-close-btn').click();
  // Saved documents retain section references and page targets.
  const document=await page.evaluate(()=>JSON.parse(JSON.stringify(State.captureDocument())));
  for(const p of document.pages){const form=Object.values(p.elements||{}).find(n=>n.type==='form-container');if(form)assert.equal(require('../src/lib/nativeFormSubmission').validate(document,{_more_form:form.formName,name:'Tester',email:'test@example.test',message:'Website test'}),null,'Each page retains a valid form owner');}await page.evaluate(doc=>State.loadSnapshot(doc),document);
  await page.evaluate(id=>SitePages.navigate(id),ids.home);await edit('Brand','ORBIT / SAVED');assert((await allNodes()).every(p=>Object.values(p.elements).find(n=>n.label==='Brand').text==='ORBIT / SAVED'));
  await page.evaluate(()=>CanvasFeatures.setActiveBreakpoint('mobile',{silent:true}));
  const output=await page.evaluate(async()=>{const zip=await ExportZip.buildZipBlob('html',{scope:'full',flatRoot:true});if(!zip)throw Error('Site export failed');return Array.from(new Uint8Array(await zip.arrayBuffer()));});
  const zip=new(require('adm-zip'))(Buffer.from(output));const entries=new Map(zip.getEntries().filter(e=>!e.isDirectory).map(e=>[e.entryName,zip.readFile(e)]));
  for(const name of ['index.html','about.html','services.html','contact.html','services-2.html'])assert(entries.has(name),name+' exported');
  await page.context().route(origin+'/__site-export/**',route=>{const key=decodeURIComponent(new URL(route.request().url()).pathname.slice('/__site-export/'.length)),body=entries.get(key);return body?route.fulfill({contentType:({html:'text/html',css:'text/css',js:'application/javascript',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg'})[key.split('.').at(-1)]||'application/octet-stream',body}):route.fulfill({status:404,body:'Missing exported file'});});
  const exported=await page.context().newPage();
  try{
    for(const width of [1440,768,390]){
      await exported.setViewportSize({width,height:1000});await exported.goto(origin+'/__site-export/index.html');
      for(const [name,file] of [['About','about.html'],['Services','services.html'],['Contact','contact.html']]){
        await exported.getByRole('link',{name,exact:true}).click();await exported.waitForURL('**/'+file);assert(await exported.getByRole('link',{name:'ORBIT / SAVED',exact:true}).isVisible());
        assert.equal(await exported.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'No horizontal overflow at '+width+' on '+file);
      }
      assert.equal(await exported.locator('form[data-more-project-form]').count(),1);
      await exported.getByRole('textbox',{name:'Your name',exact:false}).fill('Website tester');await exported.getByRole('textbox',{name:'Email address',exact:false}).fill('website@example.test');await exported.getByRole('textbox',{name:'Your message',exact:false}).fill('Contact from the exported site.');await exported.getByRole('button',{name:'Send message',exact:true}).click();await exported.locator('.more-form-status[data-state=success]').waitFor();
      const posted=Object.fromEntries(new URLSearchParams(hooks.formSubmissions.at(-1)));assert.equal(require('../src/lib/nativeFormSubmission').validate(document,posted),null);
    }
  }finally{await exported.close();}
  assert.deepEqual(errors,[]);console.log('Website pages: creation Undo/Redo, shared edits/deletion/detach, local bodies, reuse, saved references, stable routes, live navigation and full ZIP at three widths passed');
};
