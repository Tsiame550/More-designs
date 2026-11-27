'use strict';
const assert=require('node:assert/strict');
module.exports=async(page,errors)=>{
  const origin=new URL(page.url()).origin;
  const initial=await page.evaluate(()=>({page:State.getActivePageId(),doc:State.captureDocument()}));
  if(!await page.locator('#website-tools summary').isVisible())await page.locator('[data-rail-tab=pages]').click();
  await page.locator('#website-tools summary').click();await page.getByRole('button',{name:'Manage content',exact:true}).click();
  await page.locator('#site-content [data-create] input').fill('Courses');await page.getByRole('button',{name:'Create collection',exact:true}).click();
  await page.evaluate(()=>{State.renamePage(State.getActivePageId(),'Home');State.getActivePage().siteHome=true;});
  const collection=await page.evaluate(()=>SiteContent.collections()[0].id);
  await page.locator('#site-content [data-item-editor] [name=title]').fill('Creative thinking');
  await page.locator('#site-content [data-item-editor] [name=summary]').fill('Build ideas that matter.');
  await page.locator('#site-content [data-item-editor] [name=body]').fill('A practical introduction to creative thinking.');
  await page.locator('#site-content [data-item-editor] [name=published]').check();await page.getByRole('button',{name:'Save item',exact:true}).click();
  const item=await page.evaluate(()=>SiteContent.collections()[0].items[0].id);
  await page.getByRole('button',{name:'Design detail page',exact:true}).click();await page.locator('#site-content').waitFor({state:'detached'});
  const template=await page.evaluate(()=>State.getActivePageId());
  let detail=await page.evaluate(()=>State.get('pages').find(p=>p.cmsItem));assert(detail);assert.equal(Object.values(detail.elements).find(n=>n.cmsBinding.fieldId==='title').text,'Creative thinking');
  const slug=detail.slug;
  // A manual template design change reaches the generated detail page.
  await page.evaluate(()=>{const n=Object.values(State.peekElements()).find(n=>n.cmsBinding?.fieldId==='title');State.updateElement(n.id,{textColor:'#1949c6',fontSize:64});});
  assert.equal(await page.evaluate(()=>Object.values(State.get('pages').find(p=>p.cmsItem).elements).find(n=>n.cmsBinding.fieldId==='title').textColor),'#1949c6');
  await page.evaluate(({collection,home})=>{SitePages.navigate(home);SiteContent.addList(collection);},{collection,home:initial.page});
  const listSnapshot=await page.evaluate(()=>JSON.stringify(State.captureDocument()));
  await page.evaluate(({collection,item})=>SiteContent.saveItem(collection,item,{title:'Creative practice',summary:'New introduction',body:'Updated course body'},true),{collection,item});
  detail=await page.evaluate(()=>State.get('pages').find(p=>p.cmsItem));assert.equal(detail.slug,slug);assert.equal(detail.name,'Creative practice');assert.equal(Object.values(detail.elements).find(n=>n.cmsBinding.fieldId==='title').textColor,'#1949c6');
  assert(await page.evaluate(()=>Object.values(State.peekElements()).some(n=>n.cmsRole==='title'&&n.text==='Creative practice')));
  await page.evaluate(()=>State.undo());assert.equal(await page.evaluate(()=>SiteContent.collections()[0].items[0].values.title),'Creative thinking');
  assert.equal(await page.evaluate(()=>State.get('pages').find(p=>p.cmsItem).name),'Creative thinking');await page.evaluate(()=>State.redo());
  // Draft transitions remove cards and public detail pages; Undo restores both.
  await page.evaluate(({collection,item})=>SiteContent.saveItem(collection,item,{title:'Private course'},false),{collection,item});
  assert.equal(await page.evaluate(()=>State.get('pages').filter(p=>p.cmsItem).length),0);assert.equal(await page.evaluate(()=>Object.values(State.peekElements()).filter(n=>n.cmsList).length),0);
  await page.evaluate(()=>State.undo());assert.equal(await page.evaluate(()=>State.get('pages').filter(p=>p.cmsItem).length),1);
  // Add a second item, custom field, plain-text injection, and bind an existing canvas text layer.
  const custom=await page.evaluate(id=>SiteContent.addField(id,'Instructor','text'),collection);
  await page.evaluate(({collection,custom})=>SiteContent.saveItem(collection,null,{title:'Design fundamentals',summary:'Learn the essentials',body:'<script>window.cmsInjected=true</script>',[custom]:'Teacher One'},true),{collection,custom});
  const manual=await page.evaluate(()=>State.addElement({type:'text',text:'Connect me',x:40,y:40,width:300,height:60}).id);
  await page.evaluate(({collection,item,id})=>{Canvas.selectElement(id);SiteContent.bind(collection,item,'title');},{collection,item,id:manual});
  assert.equal(await page.evaluate(id=>State.getElement(id).text,manual),'Creative practice');
  // Content images are bundled; long plain-text bodies expand rather than clip.
  const photo='data:image/png;base64,'+require('fs').readFileSync(require('path').join(__dirname,'fixtures/webworks-vision.png')).toString('base64');
  await page.evaluate(({collection,item,photo})=>{const current=SiteContent.collections()[0].items.find(i=>i.id===item);SiteContent.saveItem(collection,item,{...current.values,image:photo,body:'A complete course description with practical exercises. '.repeat(120)},true);},{collection,item,photo});
  const beforeDelete=await page.evaluate(()=>State.get('pages').length);
  await page.evaluate(id=>SiteContent.removeCollection(id),collection);assert.equal(await page.evaluate(()=>SiteContent.collections().length),0);assert.equal(await page.evaluate(()=>State.get('pages').length),1);assert.equal(await page.evaluate(id=>!!State.getElement(id).cmsBinding,manual),false);
  await page.evaluate(()=>State.undo());assert.equal(await page.evaluate(()=>State.get('pages').length),beforeDelete);assert.equal(await page.evaluate(()=>SiteContent.collections().length),1);
  // Saved project retains collections and bindings; opening a different project clears them.
  const document=await page.evaluate(()=>JSON.parse(JSON.stringify(State.captureDocument())));
  assert.equal(document.contentCollections.length,1);await page.evaluate(d=>State.loadSnapshot(d),initial.doc);assert.equal(await page.evaluate(()=>SiteContent.collections().length),0);
  await page.evaluate(d=>State.loadSnapshot(d),document);assert.equal(await page.evaluate(()=>SiteContent.collections()[0].items.length),2);
  await page.evaluate(id=>SiteContent.saveItem(id,null,{title:'Private draft secret 7391',body:'This must never ship'},false),collection);
  // Real ZIP export excludes the design template and includes linked item pages.
  const output=await page.evaluate(async()=>Array.from(new Uint8Array(await(await ExportZip.buildZipBlob('html',{scope:'full',flatRoot:true,includeJS:true})).arrayBuffer())));
  const zip=new(require('adm-zip'))(Buffer.from(output)),entries=new Map(zip.getEntries().filter(e=>!e.isDirectory).map(e=>[e.entryName,zip.readFile(e)]));
  assert(![...entries.values()].some(bytes=>bytes.includes(Buffer.from('Private draft secret 7391'))),'Unpublished content never ships');
  assert(entries.has(slug+'.html'));assert(![...entries.keys()].some(name=>name.includes('detail-design')),'Template stays out of published export');
  await page.context().route(origin+'/__cms-export/**',route=>{const key=decodeURIComponent(new URL(route.request().url()).pathname.slice('/__cms-export/'.length)),body=entries.get(key);return body?route.fulfill({contentType:({html:'text/html',css:'text/css',js:'application/javascript'})[key.split('.').at(-1)]||'application/octet-stream',body}):route.fulfill({status:404,body:'Missing file'});});
  const exported=await page.context().newPage();try{
    for(const width of [1440,768,390]){await exported.setViewportSize({width,height:1100});await exported.goto(origin+'/__cms-export/index.html');await exported.getByRole('link',{name:'Read more →',exact:true}).first().click();await exported.waitForURL('**/'+slug+'.html');assert(await exported.getByText('Creative practice',{exact:true}).isVisible());assert(await exported.locator('img').evaluateAll(images=>images.length>0&&images.every(img=>img.complete&&img.naturalWidth>0)),'Bundled images load');assert.equal(await exported.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'Detail page stays within '+width);}
    const other=await page.evaluate(()=>State.get('pages').find(p=>p.cmsItem&&p.name==='Design fundamentals').slug);
    await exported.goto(origin+'/__cms-export/'+other+'.html');assert.equal(await exported.evaluate(()=>!!window.cmsInjected),false);assert(await exported.getByText('<script>window.cmsInjected=true</script>',{exact:true}).isVisible());
  }finally{await exported.close();}
  assert.deepEqual(errors,[]);console.log('CMS: UI collection/item creation, reusable manual design, connected cards/layers, stable routes, drafts, Undo/Redo, save/load and real responsive HTML export passed.');
};
