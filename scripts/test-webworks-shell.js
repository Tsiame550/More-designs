'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'..');
const server = http.createServer((req,res)=>{
  const url = new URL(req.url,'http://localhost');
  res.setHeader('Access-Control-Allow-Origin',req.headers.origin||'*');res.setHeader('Access-Control-Allow-Credentials','true');res.setHeader('Access-Control-Allow-Headers','*');
  if(req.method==='OPTIONS'){res.end();return;}
  if(url.pathname==='/billing/summary'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({plan:'pro',feature_flags:{ai:true}}));return;}
  if(url.pathname==='/ai/messages'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({text:JSON.stringify({action:'suggest',message:'Try a clearer headline and more breathing room around the main section.'})}));return;}

  const filename = path.resolve(root,'.'+decodeURIComponent(url.pathname));
  if(filename.startsWith(root+path.sep)&&fs.existsSync(filename)&&fs.statSync(filename).isFile()){
    res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'})[path.extname(filename)]||'application/octet-stream');
    let bytes=fs.readFileSync(filename);
    if(url.pathname==='/app.html')bytes=bytes.toString().replace('<!-- MORE_EDITOR_SCRIPTS -->',require('./editor-scripts').map(src=>'<script src="/'+src+'"></script>').join('\n'));
    res.end(bytes);return;
  }
  res.setHeader('Content-Type','application/json');res.end(JSON.stringify({ok:true,user:{id:'shell-test',name:'Designer',plan:'pro'},files:[],assets:[],kits:[],notifications:[],templates:[]}));
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
  let browser;
  try{
    browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
    const context=await browser.newContext({viewport:{width:1440,height:1000}});
    await context.addInitScript(()=>{try{localStorage.setItem('more_api_token','shell-test');}catch(_) {}});
    await context.route('**/*',route=>{const u=new URL(route.request().url());if(u.hostname==='localhost'&&u.port==='3001')return route.continue({url:origin+u.pathname+u.search});if(u.origin===origin||['data:','blob:'].includes(u.protocol))return route.continue();return route.abort();});
    const page=await context.newPage();page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(origin+'/app.html',{waitUntil:'domcontentloaded'});
    await page.locator('#ww-device-slot #breakpoint-bar').waitFor();
    await page.waitForFunction(()=>typeof Canvas!=='undefined'&&document.querySelector('#canvas-viewport'));
    const id=await page.evaluate(()=>{const t=State.addElement({type:'text',text:'Spaces for living well.',label:'Hero heading',x:80,y:160,width:580,height:180,fontSize:72,fontFamily:'Georgia',fill:'#29252c'});Canvas.renderAll();Canvas.selectElement(t.id);return t.id;});
    if(process.env.WEBWORKS_AI_ONLY){
      await page.locator('.rail-btn[data-rail-tab=ai]').click();
      await page.waitForFunction(()=>document.body.classList.contains('ai-workspace-open'));
      const canvas=await page.locator('#canvas-wrapper').boundingBox(),chat=await page.locator('#ai-assistant-panel').boundingBox();
      assert.ok(canvas.x+canvas.width<=chat.x+1,'canvas and chat occupy separate columns');
      assert.ok(chat.width>=340&&canvas.width>600);assert.ok(Math.abs(canvas.height-chat.height)<2);
      assert.equal(await page.locator('#sidebar-left').isVisible(),false);assert.equal(await page.locator('#panel-right').isVisible(),false);
      assert.equal(await page.locator('#ai-actions').isVisible(),false,'advanced actions are disclosed on demand');
      await page.locator('.ai-tools-disclosure summary').click();assert.ok(await page.locator('#ai-actions').isVisible());
      await page.locator('.ai-tools-disclosure summary').click();
      await page.locator('#ai-input').fill('How can I improve the visual hierarchy?');await page.locator('#ai-send-btn').click();
      await page.locator('.ai-message--assistant').filter({hasText:'Try a clearer headline'}).waitFor();
      assert.equal(await page.locator('#ai-input').isEnabled(),true);
      const messageCount=await page.locator('.ai-message').count();
      await page.locator('#ai-close-btn').click();assert.ok(await page.locator('#sidebar-left').isVisible());assert.ok(await page.locator('#panel-right').isVisible());
      await page.locator('.rail-btn[data-rail-tab=ai]').click();assert.equal(await page.locator('.ai-message').count(),messageCount,'conversation persists after leaving AI workspace');
      await page.locator('#ai-clear-btn').click();assert.equal(await page.locator('.ai-message').count(),1);
      if(process.env.WEBWORKS_SCREENSHOTS){fs.mkdirSync(process.env.WEBWORKS_SCREENSHOTS,{recursive:true});await page.screenshot({path:path.join(process.env.WEBWORKS_SCREENSHOTS,'ai-workspace-desktop.png')});}
      await page.setViewportSize({width:390,height:844});
      assert.ok(await page.locator('#ai-workspace-views').isVisible());assert.ok(await page.locator('#ai-assistant-panel').isVisible());assert.equal(await page.locator('#canvas-wrapper').isVisible(),false);
      await page.locator('[data-ai-view=canvas]').click();assert.ok(await page.locator('#canvas-wrapper').isVisible());assert.equal(await page.locator('#ai-assistant-panel').isVisible(),false);
      await page.locator('[data-ai-view=chat]').click();assert.ok(await page.locator('#ai-input').isVisible());
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
      const input=await page.locator('#ai-input').boundingBox();assert.ok(input.y+input.height<=844,'composer remains visible on phones');
      if(process.env.WEBWORKS_SCREENSHOTS)await page.screenshot({path:path.join(process.env.WEBWORKS_SCREENSHOTS,'ai-workspace-mobile.png')});
      await page.locator('#ai-close-btn').click();await page.setViewportSize({width:1440,height:1000});
      await page.locator('#view-code').click();await page.locator('.rail-btn[data-rail-tab=ai]').click();
      assert.equal(await page.evaluate(()=>State.get('viewMode')),'design','AI opens alongside a visible canvas even from Code view');
      await page.locator('#view-code').click();assert.equal(await page.locator('#ai-assistant-panel').isVisible(),false,'switching to Code exits AI workspace');
      assert.deepEqual(errors,[]);console.log('AI workspace: two separate columns, contextual tools, real send/response, persistent chat, clear/close, phone views, pinned composer and Code transitions passed');return;
    }
    await page.locator('#ww-inspector-toggle[aria-expanded="true"]').waitFor();
    assert.ok(await page.locator('#panel-right').isVisible());
    assert.ok(await page.locator('#prop-section-content').isVisible());
    assert.equal(await page.locator('#prop-section-typography').isVisible(),false);
    await page.locator('[data-inspector-group=style]').click();assert.ok(await page.locator('#prop-section-typography').isVisible());
    await page.locator('[data-inspector-group=advanced]').click();assert.ok(await page.locator('#prop-section-codegen').isVisible());
    await page.locator('[data-inspector-group=layout]').click();
    await page.locator('#prop-section-layout [data-prop=x]').fill('120');await page.locator('#prop-section-layout [data-prop=x]').press('Tab');
    assert.equal(await page.evaluate(id=>State.getElement(id).x,id),120);
    await page.locator('#ww-focus').focus();
    await page.evaluate(id=>{State.pushHistory();State.updateElementSilent(id,{x:150});Canvas.renderAll();},id);
    await page.locator('#ww-history #btn-undo').click();assert.equal(await page.evaluate(id=>State.getElement(id).x,id),120);
    await page.locator('#ww-device-slot [data-bp=mobile]').click();
    assert.equal(await page.evaluate(()=>State.get('activeBreakpointId')),'mobile');
    await page.locator('#ww-device-slot [data-bp=desktop]').click();
    await page.locator('#ww-responsive-options summary').click();assert.ok(await page.locator('#bp-auto-fit').isVisible());await page.keyboard.press('Escape');
    await page.locator('#ww-insert summary').click();await page.locator('#tool-rect').click();
    assert.equal(await page.evaluate(()=>State.get('tool')),'rect');await page.locator('#tool-select').click();await page.evaluate(id=>Canvas.selectElement(id),id);
    await page.locator('#ww-focus').click();assert.equal(await page.locator('#panel-right').isVisible(),false);assert.equal(await page.locator('#sidebar-panels').isVisible(),false);
    await page.locator('#ww-focus').click();assert.ok(await page.locator('#panel-right').isVisible());
    await page.locator('#rail-avatar-btn').click();assert.ok(await page.locator('#profile-dropdown').isVisible());await page.keyboard.press('Escape');
    await page.locator('#btn-export').click();assert.equal(await page.locator('#export-modal').evaluate(n=>!n.classList.contains('hidden')),true);await page.locator('#btn-close-export').click();
    await page.locator('#view-code').click();assert.ok(await page.locator('#panel-code').isVisible());await page.locator('#view-design').click();
    await page.evaluate(()=>State.selectElement(null));assert.equal(await page.locator('#panel-right').isVisible(),false,'empty inspector gives space to canvas');
    // Live HTML selection uses its own inspector rather than canvas property groups.
    await page.evaluate(()=>{State.set('rawPageHtml','<!doctype html><h1 data-more-id="title">A live website</h1>');HtmlWebEdit.setSelectionFromMessage({editId:'title',tag:'h1',kind:'text',text:'A live website'});});
    await page.waitForFunction(()=>!document.body.classList.contains('ww-no-selection'));
    assert.ok(await page.locator('#prop-section-web').isVisible());assert.equal(await page.locator('.ww-inspector-tabs').isVisible(),false);
    await page.evaluate(()=>{HtmlWebEdit.clearSelection();State.set('rawPageHtml',null);});
    for(const width of [1440,1280,1024,768,390]){
      await page.setViewportSize({width,height:900});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'no page overflow at '+width);
      assert.equal(await page.locator('#topbar').evaluate(n=>n.scrollWidth<=n.clientWidth+1),true,'header fits at '+width);
    }
    if(process.env.WEBWORKS_SCREENSHOTS){
      await page.setViewportSize({width:1440,height:1000});
      await page.evaluate(()=>{State.set('frameWidth',1440);State.set('frameHeight',1050);State.set('frameBg','#f7f4ee');State.addElement({type:'text',text:'FORM & FIELD',label:'Site identity',x:80,y:40,width:400,height:50,fontSize:26,fontFamily:'Georgia',fill:'#262229'});State.addElement({type:'text',text:'Architecture and interiors for modern life.',x:80,y:390,width:500,height:80,fontSize:22,fill:'#6f6668'});State.addElement({type:'image',src:'/template-assets/studio-art/retreat.png',x:720,y:110,width:640,height:700});State.updateElementSilent(State.getLayerOrder()[0],{text:'Spaces for\nliving well.',fontSize:68,lineHeight:1.1,width:600,height:240});Canvas.renderAll();Canvas.selectElement(State.getLayerOrder()[0]);window.moreSwitchRailTab('pages');Canvas.zoomToFit();});
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      fs.mkdirSync(process.env.WEBWORKS_SCREENSHOTS,{recursive:true});await page.screenshot({path:path.join(process.env.WEBWORKS_SCREENSHOTS,'webworks-desktop.png')});
      await page.locator('#ww-focus').click();await page.screenshot({path:path.join(process.env.WEBWORKS_SCREENSHOTS,'webworks-focus.png')});await page.locator('#ww-focus').click();
      await page.setViewportSize({width:390,height:844});await page.locator('.rail-btn[data-rail-tab=pages]').click();await page.evaluate(()=>Canvas.zoomToFit());await page.screenshot({path:path.join(process.env.WEBWORKS_SCREENSHOTS,'webworks-mobile.png')});
    }
    assert.deepEqual(errors,[]);console.log('Webworks: live controls, contextual inspector groups, property edits/undo, responsive switch/settings, insert, focus, profile, export, code, HTML inspector and five viewport sizes passed');
  }finally{if(browser&&process.env.WEBWORKS_SCREENSHOTS){fs.mkdirSync(process.env.WEBWORKS_SCREENSHOTS,{recursive:true});await browser.contexts()[0]?.pages()[0]?.screenshot({path:path.join(process.env.WEBWORKS_SCREENSHOTS,'last-state.png')});}if(browser)await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
