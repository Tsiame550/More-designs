'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const model=require('../js/writer/model');global.WriterModel=model;
const book=require('../js/writer/book');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
  try {
    const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const prose='The house was quiet that morning. Light moved slowly across the kitchen table, and for the first time in weeks, there was nowhere else she needed to be. Outside, the garden had begun to wake. She opened her notebook and wrote the first line. ';
    let doc=book.format(model.ensureDoc({product:'writer',schemaVersion:1,meta:{title:'The Quiet Hours'},content:[model.headingBlock(1,'Chapter One'),{...model.emptyParagraph(),text:prose.repeat(3)}]}),'trade');
    doc.styles.forEach(s=>{s.fontFamily='Georgia, serif';if(s.id==='normal'){s.fontSize=12;s.lineHeight=1.65;}});
    await page.route('**/*',route=>{
      const u=new URL(route.request().url());if(u.hostname!=='localhost')return route.abort();
      if(u.pathname==='/files/quiet-hours'){
        if(route.request().method()==='PUT')doc=JSON.parse(route.request().postData()).data||doc;
        return route.fulfill({contentType:'application/json',body:JSON.stringify({file:{id:'quiet-hours',name:'The Quiet Hours',data:doc}})});
      }
      const file=path.resolve(__dirname,'..','.'+u.pathname);
      return fs.existsSync(file)&&fs.statSync(file).isFile()?route.fulfill({path:file}):route.fulfill({contentType:'application/json',body:'{}'});
    });
    await page.addInitScript(()=>localStorage.setItem('more_api_token','test'));
    await page.goto('http://localhost:3001/writer.html#file=quiet-hours');await page.locator('.w-page').first().waitFor();
    if(process.env.WRITER_MODES_ONLY){await require('./test-writer-modes-browser')(page,errors);return;}
    if(process.env.WRITER_VERSIONS_ONLY){await require('./test-writer-versions-browser')(page,errors);return;}
    assert.equal(await page.locator('#canvas-zoom-label').innerText(),'100%');
    const geometry=()=>page.evaluate(()=>{const page=document.querySelector('.w-page');return {width:page.getBoundingClientRect().width,native:page.offsetWidth,height:page.getBoundingClientRect().height};});
    const original=await geometry();assert(Math.abs(original.width-original.native)<1,'100% means actual size');
    await page.setViewportSize({width:1600,height:800});assert(Math.abs((await geometry()).width-original.width)<1,'window height does not change zoom');
    await page.setViewportSize({width:1600,height:1000});
    assert.equal(await page.locator('[data-book-group=front]').getAttribute('open'),null);
    assert.equal(await page.locator('[data-book-group=back]').getAttribute('open'),null);
    assert.equal(await page.locator('.wr-ribbon-home [data-cmd=paste]').isVisible(),false);
    assert.equal(await page.locator('.wr-ribbon-home').evaluate(n=>n.scrollWidth>n.clientWidth),false);
    await page.screenshot({path:'/tmp/writer-workspace-desktop.png'});
    await page.getByRole('button',{name:'All tools',exact:true}).click();
    assert(await page.locator('.wr-ribbon-home [data-cmd=paste]').isVisible());
    assert.equal(await page.locator('.wr-ribbon-home').evaluate(n=>n.scrollWidth>n.clientWidth),false);
    await page.getByRole('button',{name:'Fewer tools',exact:true}).click();
    // Editing and formatting still target the manuscript after using the toolbar.
    const paragraph=page.locator('.w-page [contenteditable=true]').filter({hasText:prose.slice(0,30)}).first();
    await paragraph.click();await page.keyboard.press('End');await page.keyboard.type(' A new beginning.');
    assert((await paragraph.innerText()).includes('A new beginning.'));
    await page.locator('#canvas-zoom-in').click();assert.equal(await page.locator('#canvas-zoom-label').innerText(),'110%');
    await page.locator('#canvas-zoom-fit').click();assert((await geometry()).height<950);
    await page.locator('#canvas-zoom-reset').click();assert.equal(await page.locator('#canvas-zoom-label').innerText(),'100%');
    await page.locator('[data-book-group=front] summary').click();assert(await page.locator('[aria-label="Add front matter"]').isVisible());
    await page.locator('[data-book-group=front] summary').click();
    await page.locator('#book-toggle').click();assert.equal(await page.locator('#book-sidebar').isVisible(),false);
    await page.locator('#book-toggle').click();assert(await page.locator('#book-sidebar').isVisible());
    await page.setViewportSize({width:1024,height:768});assert.equal(await page.locator('.wr-ribbon-home').evaluate(n=>n.scrollWidth>n.clientWidth),false);
    await page.reload();await page.locator('.w-page').first().waitFor();
    await page.setViewportSize({width:768,height:1000});await page.reload();await page.locator('.w-page').first().waitFor();
    assert.equal(await page.locator('#book-sidebar').isVisible(),false);
    await page.locator('#book-toggle').click();assert(await page.locator('#book-sidebar').isVisible());
    await page.locator('#book-toggle').click();await page.locator('#canvas-zoom-fit').click();
    await page.screenshot({path:'/tmp/writer-workspace-tablet.png'});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await page.setViewportSize({width:390,height:844});await page.reload();await page.locator('.w-page').first().waitFor();
    await page.locator('#canvas-zoom-fit').click();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'phone chrome fits viewport');
    assert.equal(await page.locator('.wr-ribbon-home').evaluate(n=>n.scrollWidth>n.clientWidth),false,'phone tools wrap without a horizontal scrollbar');
    await page.locator('#writer-actions-toggle').click();
    await page.locator('#book-toggle').click();await page.getByRole('button',{name:'Close manuscript navigation'}).click();
    assert.equal(await page.locator('#book-sidebar').isVisible(),false);
    await page.locator('#writer-mobile-tools').click();
    await page.getByRole('button',{name:'All tools',exact:true}).click();
    assert.equal(await page.locator('.wr-ribbon-home').evaluate(n=>n.scrollWidth>n.clientWidth),false,'expanded phone tools fit');
    await page.getByRole('button',{name:'Fewer tools',exact:true}).click();
    await page.screenshot({path:'/tmp/writer-workspace-mobile.png'});
    assert.deepEqual(errors,[]);console.log('Writer workspace: readable actual zoom, fit/reset, compact/full tools, editing, optional matter, sidebar toggle and tablet bounds passed');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
