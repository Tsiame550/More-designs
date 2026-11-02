'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
  try {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1500, height: 1050 } }), page = await context.newPage(), errors = [], providers = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', message => { if (message.type() === 'error') console.error(message.text()); });
    await context.route('**/*', route => { const u = new URL(route.request().url()); if (/\/intel\/|\/ai\/|generativelanguage|api.openai/.test(u.href)) providers.push(u.href); if (u.hostname !== 'localhost') return route.abort(); const file = path.join(__dirname, '..', u.pathname); return fs.existsSync(file) && fs.statSync(file).isFile() ? route.fulfill({ path: file }) : route.fulfill({ contentType: 'application/json', body: '{}' }); });
    await page.goto('http://localhost:3001/writer.html#project=new'); await page.locator('[data-project-select]').first().waitFor();
    await page.evaluate(async () => {
      const P = WriterProject, W = WriterWriting, T = WriterPlanning, check = (ok, message) => { if (!ok) throw Error(message); };
      let p = await P.create('Author tools evidence'), id = p.nodes[1].id, record = await P.get('scenes', id);
      record.doc.content[0].text = 'mara  saw teh teh Zorblax. she could of waited.';
      p = (await P.saveScene(p.id, id, record.doc, record.revision)).project;
      let report = await W.scan(record.doc, p, { style: false });
      check(report.hits.some(h => h.rule === 'spelling' && h.word === 'teh' && h.suggestions.includes('the')), 'English spelling suggestions');
      for (const kind of ['spacing','repeat','capitalization','grammar']) check(report.hits.some(h => h.rule === kind), 'grammar rule ' + kind);
      p = await P.update(p, n => { n.writing = { dictionary: ['Zorblax'] }; n.bible = [{ id:'mara',name:'Mara',type:'Character',fields:{Aliases:'The keeper'},sceneIds:[],relations:[{targetId:'elias',type:'friend'}] },{id:'elias',name:'Elias',type:'Character',fields:{Aliases:'The keeper'},sceneIds:[]}]; return n; });
      report = await W.scan(record.doc, p, { style: false }); check(!report.hits.some(h => h.rule === 'spelling' && ['mara','Zorblax'].includes(h.word)), 'custom dictionary and Bible names accepted');
      const hit = report.hits.find(h => h.rule === 'spacing'); p = (await P.correctWriting(p,id,{hit,replacement:' '})).project;
      check((await P.all('snapshots',p.id)).some(s => s.label === 'Before writing correction'), 'manual fix snapshots original');
      const stale = report.hits.find(h => h.rule === 'repeat'), revision = p.revision;
      try { await P.correctWriting(p,id,{hit:stale,replacement:'teh'}); throw Error('Overwrote newer passage'); } catch(e) { check(/changed/.test(e.message),'stale proof correction rejected'); }
      check((await P.get('projects',p.id)).revision === revision,'stale correction leaves transaction unchanged');
      const smart = P.documentFor('Punctuation'), text = 'He said "hello"... It\'s 1--2 -- fine. x--y'; smart.content[0].text = text;
      const from = text.indexOf('fine'); smart.bookComments = [{node_id:smart.content[0].id,pin_x:from,pin_y:from+4,quote:'fine'}]; smart.content[0].marks = [{type:'bold',from:text.indexOf('hello'),to:text.indexOf('hello')+5},{type:'code',from:text.indexOf('x--y'),to:text.length}];
      const converted = W.smartCopy(smart); check(smart.content[0].text === text, 'preview does not mutate source');
      check(converted.doc.content[0].text.includes('“hello”… It’s 1–2 — fine. x--y'), 'smart punctuation conversion and protected code');
      check(converted.doc.bookComments[0].quote === 'fine' && converted.doc.content[0].text.slice(converted.doc.bookComments[0].pin_x,converted.doc.bookComments[0].pin_y)==='fine','comment ranges track punctuation edits');
      check(converted.doc.content[0].marks.some(m=>m.type==='bold' && converted.doc.content[0].text.slice(m.from,m.to)==='hello'),'punctuation retains rich marks');
      check(W.typing({...smart.content[0],marks:[{type:'code',from:0,to:text.length}]},3,'"') === null,'live code punctuation skipped');
      check(W.dictionary('Zorblax\nzorblax\nMára').length===2,'dictionary normalized and deduplicated');
      try { W.dictionary('not a word'); throw Error('Accepted invalid dictionary'); } catch(e) { check(/one per line/.test(e.message),'dictionary validation'); }
      const made = await P.add(p,'scene','Earlier scene',p.nodes[0].id); p = made.project;
      p = await P.update(p,n=>{Object.assign(n.nodes.find(i=>i.id===id),{pov:'Mara',label:'plot',date:'2026-11-03',endDate:'2026-11-02',timelineOrder:1}); Object.assign(n.nodes.find(i=>i.id===made.id),{pov:'Ghost',date:'2026-11-01',timelineOrder:2}); n.collections=[{id:'plot-view',name:'Mara scenes',filter:{kind:'scene',pov:'mara',label:'plot'}}]; return n;});
      check(T.timeline(p)[0].id===made.id && T.timeline(p,{},'manual')[0].id===id,'timeline calendar and manual order');
      check(T.iso('2026-02-30') === null && T.iso('0044-02-29') !== null,'strict dates and ancient leap years');
      check(p.nodes.filter(n=>T.matches(n,p.collections[0].filter,T.included(p))).length===1,'saved metadata filter');
      const consistency = await T.consistency(p); for(const kind of ['alias','pov','date','appearance','capitalization']) check(consistency.issues.some(i=>i.kind===kind),'consistency '+kind);
      const canvas=document.createElement('canvas');canvas.width=180;canvas.height=120;const ctx=canvas.getContext('2d');ctx.fillStyle='#315b86';ctx.fillRect(0,0,180,120);const file=new File([await(await fetch(canvas.toDataURL())).blob()],'reference.png',{type:'image/png'});const image=await T.image(file);
      p = await P.referenceImage(p, { ...p.bible[0], sceneIds: [id] }, image); check(!p.bible.find(e=>e.id==='mara').image, 'images do not inflate per-keystroke project metadata');
      const restored = await P.restore(await P.archive(p)); check(restored.writing.dictionary.includes('Zorblax') && restored.collections[0].filter.pov==='mara','dictionary and saved views survive ZIP restore');
      const restoredMara=restored.bible.find(e=>e.id==='mara'); check(!!await T.imageSource(restored, restoredMara) && restoredMara.imageAttachmentId !== p.bible.find(e=>e.id==='mara').imageAttachmentId && restoredMara.relations[0].targetId==='elias' && restored.nodes.some(n=>n.id===restoredMara.sceneIds[0]),'reference image, relationships and scene links survive restore');
    });
    // Preferences, live punctuation and its literal-text undo escape hatch.
    await page.locator('[data-project-action=writing-tools]').first().click();
    const prefs=page.locator('#author-preferences-form'); await prefs.locator('textarea[name=dictionary]').fill('Zorblax\nMara');
    for(const key of ['smartPunctuation','paragraphFocus','typewriter']) await prefs.locator('[name='+key+']').check(); await prefs.locator('[name=nativeSpelling]').uncheck();
    await prefs.locator('.book-primary').click(); await page.locator('.author-preferences').waitFor({state:'detached'});
    const prose=page.locator('[data-block][contenteditable=true]').first(); await prose.fill(''); await prose.pressSequentially('He said "hello"...', {delay:5});
    await page.waitForFunction(()=>document.querySelector('[data-block][contenteditable=true]').textContent==='He said “hello”…');
    await prose.press('Control+z'); await page.waitForFunction(()=>document.querySelector('[data-block][contenteditable=true]').textContent==='He said “hello”...');
    assert.strictEqual(await prose.getAttribute('spellcheck'),'false'); assert.strictEqual(await page.locator('body').getAttribute('data-book-paragraph-focus'),'true');
    await prose.fill('Mara said "hello"... She  saw teh teh Zorblax.');
    await page.locator('[data-project-mode=revision]').click(); await page.locator('[data-project-action=writing-report]').click(); await page.locator('.author-review-row').first().waitFor();
    assert.strictEqual(await page.getByRole('button',{name:'Add “Zorblax” to dictionary',exact:true}).count(),0);
    const spacing=page.locator('.author-review-row').filter({has:page.getByText('Extra internal spacing',{exact:true})}).first(); await spacing.getByRole('button',{name:'Apply correction',exact:true}).click(); await page.waitForFunction(()=>!document.querySelector('.book-sidebar').inert); await page.keyboard.press('Control+z'); await page.waitForFunction(async()=>{const id=new URLSearchParams(location.hash.slice(1)).get('project');return(await WriterProject.all('scenes',id)).some(s=>s.text.includes('She  saw'));}); await page.keyboard.press('Control+y'); await page.waitForFunction(async()=>{const id=new URLSearchParams(location.hash.slice(1)).get('project');return(await WriterProject.all('scenes',id)).some(s=>s.text.includes('She saw'));});
    await page.locator('[data-project-action=writing-report]').click(); const spelling=page.locator('.author-review-row').filter({has:page.getByRole('button',{name:'Add “teh” to dictionary',exact:true})}).first(); await spelling.locator('[data-author-replacement]').fill('the'); await spelling.getByRole('button',{name:'Apply correction',exact:true}).click();
    await page.evaluate(()=>{MoreDialog.confirm=async()=>true;}); await page.locator('[data-project-action=punctuation-preview]').click();
    await page.waitForFunction(async()=>{const id=new URLSearchParams(location.hash.slice(1)).get('project');return(await WriterProject.all('scenes',id)).some(s=>s.text.includes('“hello”… She saw the teh'));});
    await page.locator('[data-project-action=writing-report]').click(); await page.screenshot({path:'/workspace/more-onboarding/book-writing-tools.png'}); await page.locator('[data-author-go]').first().click(); await page.locator('#writer-app .w-proof-hit').first().waitFor({state:'visible'});
    // Reference images, structured relationships and preserving unsaved form fields.
    await page.locator('[data-project-mode=bible]').click(); let form=page.locator('form[data-project-form=bible]');await form.locator('[name=name]').fill('Mara');await form.locator('[name=description]').fill('A mapmaker.');await form.locator('.book-primary').click();await page.locator('#author-bible-image').waitFor();
    await page.locator('form[data-project-form=bible] [name=description]').fill('Mara carries a blue notebook.');
    const imageData=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=180;c.height=120;const x=c.getContext('2d');x.fillStyle='#8ca5c2';x.fillRect(0,0,180,120);x.fillStyle='#315b86';x.fillRect(55,20,70,85);return c.toDataURL().split(',')[1];});
    await page.locator('#author-bible-image').setInputFiles({name:'mara.png',mimeType:'image/png',buffer:Buffer.from(imageData,'base64')}); await page.locator('.author-reference-image').waitFor();
    assert.strictEqual(await page.locator('form[data-project-form=bible] [name=description]').inputValue(),'Mara carries a blue notebook.');
    await page.locator('[data-project-action=new-bible]').click();await page.waitForFunction(()=>!document.querySelector('.book-sidebar').inert);form=page.locator('form[data-project-form=bible]');await form.locator('[name=name]').fill('Elias');await form.locator('[name=description]').fill('A navigator.');await form.locator('.book-primary').click();await page.waitForFunction(()=>!document.querySelector('.book-sidebar').inert);
    await page.getByRole('button',{name:'Character Mara',exact:true}).click();let relation=page.locator('form[data-project-form=bible-relation]');await relation.locator('[name=targetId]').selectOption({label:'Elias · Character'});await relation.locator('[name=relationship]').fill('sister');await relation.getByRole('button',{name:'Add relationship'}).click();
    await page.getByRole('button',{name:'Character Elias',exact:true}).click();await page.getByRole('heading',{name:'Linked from',exact:true}).waitFor();
    const originalScene=await page.evaluate(()=>document.querySelector('.project-tree-row.is-active').dataset.projectNode);
    await page.locator('#project-inspect details').first().locator('summary').click(); let item=page.locator('form[data-project-form=node]');await item.locator('[name=pov]').fill('Mara');await item.locator('[name=label]').fill('plot');await item.locator('.book-primary').click();
    await page.evaluate(()=>{MoreDialog.prompt=async()=> 'Other perspective';});await page.waitForFunction(()=>!document.querySelector('.book-sidebar').inert);await page.locator('#project-add').selectOption('scene');await page.getByRole('button',{name:/Other perspective scene/}).waitFor();
    const otherScene=await page.evaluate(()=>document.querySelector('.project-tree-row.is-active').dataset.projectNode);await page.locator('[data-block][contenteditable=true]').first().fill('Elsewhere in the city.');
    await page.locator('[data-project-select="'+originalScene+'"]').click();await page.locator('[data-project-mode=plan]').click();
    await page.locator('.author-filter-details summary').click();const filter=page.locator('form[data-project-form=planning-filter]');await filter.locator('[name=kind]').selectOption('scene');await filter.locator('[name=pov]').fill('Mara');await page.evaluate(()=>{MoreDialog.prompt=async()=> 'Mara scenes';});await page.locator('[data-project-action=save-collection]').click();
    await page.waitForFunction(()=>!document.querySelector('.book-sidebar').inert && document.querySelector('#project-collection option:checked').textContent==='Mara scenes');
    assert.strictEqual(await page.locator('#project-collection option:checked').textContent(),'Mara scenes');assert.strictEqual(await page.locator('.project-card').count(),1);
    await page.locator('[data-project-action=timeline]').click();await page.locator('[data-project-action=schedule-current]').click();let timeline=page.locator('form[data-project-form=timeline]');await timeline.locator('[name=date]').fill('2026-11-03');await timeline.locator('[name=endDate]').fill('2026-11-04');await timeline.locator('[name=timelineOrder]').fill('2');await timeline.locator('[name=timelineNote]').fill('The visit.');await timeline.locator('.book-primary').click();await page.getByText('2026-11-03 → 2026-11-04',{exact:true}).waitFor();
    await page.getByRole('button',{name:'Show all items',exact:true}).click();await page.locator('[data-project-select="'+otherScene+'"]').click();
    await page.locator('#project-inspect details').first().locator('summary').click();item=page.locator('form[data-project-form=node]');await item.locator('[name=pov]').fill('Ghost');await item.locator('.book-primary').click();
    await page.locator('[data-project-mode=plan]').click();await page.locator('[data-project-action=schedule-current]').click();timeline=page.locator('form[data-project-form=timeline]');await timeline.locator('[name=date]').fill('2026-11-01');await timeline.locator('[name=endDate]').fill('2026-10-30');await timeline.locator('[name=timelineOrder]').fill('1');await timeline.locator('.book-primary').click();
    await page.waitForFunction(()=>!document.querySelector('.book-sidebar').inert && document.querySelector('.author-timeline-rows article')?.textContent.includes('Other perspective'));
    assert.match(await page.locator('.author-timeline-rows article').first().textContent(),/Other perspective/);await page.screenshot({path:'/workspace/more-onboarding/book-story-timeline.png'});
    const before=await page.evaluate(async()=>{const p=new URLSearchParams(location.hash.slice(1)).get('project');return(await WriterProject.all('scenes',p)).map(s=>s.text).join('|');});
    await page.locator('[data-project-action=consistency]').click();await page.locator('[data-project-action=run-consistency]').click();await page.getByText(/ends before it starts/).waitFor();await page.locator('[data-author-link-appearance]').first().click();await page.locator('[data-project-action=run-consistency]').click();
    const after=await page.evaluate(async()=>{const p=new URLSearchParams(location.hash.slice(1)).get('project');return(await WriterProject.all('scenes',p)).map(s=>s.text).join('|');});assert.strictEqual(after,before,'planning reports do not edit prose');
    await page.locator('[data-project-mode=bible]').click();await page.getByRole('button',{name:'Character Mara',exact:true}).click();await page.locator('.author-reference-image').waitFor();await page.screenshot({path:'/workspace/more-onboarding/book-reference-links.png'});
    // Focus remains reversible and preferences survive reload.
    await page.locator('[data-project-action=writing-tools]').first().click();await page.locator('#author-preferences-form [name=focus]').check();await page.locator('#author-preferences-form .book-primary').click();await page.waitForFunction(()=>document.body.classList.contains('wr-focus'));await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.body.classList.contains('wr-focus'));
    await page.locator('[data-project-action=writing-tools]').first().click();await page.locator('#author-preferences-form .book-primary').click();await page.locator('.author-preferences').waitFor({state:'detached'});await page.reload();await page.locator('[data-project-select]').first().waitFor();
    assert.ok(await page.locator('#project-collection option').filter({hasText:'Mara scenes'}).count());assert.strictEqual(await page.locator('[data-block][contenteditable=true]').first().getAttribute('spellcheck'),'false');
    assert.deepStrictEqual(errors,[]);assert.deepStrictEqual(providers,[],'author tools make no AI provider requests');
    console.log('Author tools: local English/custom dictionary, grammar, guarded fixes/snapshots, rich marks/comment-safe punctuation, live undo, focus, reference images/relationships, saved views, timeline/consistency and ZIP restore passed');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
