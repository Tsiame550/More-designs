'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const requests = [], pending = [];
let hold = true, fail = false, active = 0, maximum = 0, stored;
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  res.setHeader('Access-Control-Allow-Origin', '*');res.setHeader('Access-Control-Allow-Headers', '*');
  if (req.method === 'OPTIONS') { res.end(); return; }
  if (['/files/codebridge-test','/files/other-project'].includes(url.pathname)) {
    res.setHeader('Content-Type', 'application/json');
    if (req.method === 'PUT') {
      let bytes = '';for await (const chunk of req) bytes += chunk;
      const body = JSON.parse(bytes);requests.push(body);active++;maximum = Math.max(maximum, active);
      const finish = () => { active--;if (fail) res.statusCode = 503;else stored = body;res.end('{}'); };
      if (hold) pending.push(finish);else finish();return;
    }
    res.end(JSON.stringify({file:(url.pathname === '/files/codebridge-test' && stored) || {name:'Save test',data:{product:'codebridge',html:'<h1>Start</h1>',css:'',js:'',settings:{autoRun:false}}}}));return;
  }
  const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
  if (file.startsWith(root + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()) {
    res.setHeader('Content-Type', ({'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml'})[path.extname(file)] || 'application/octet-stream');res.end(fs.readFileSync(file));return;
  }
  res.setHeader('Content-Type','application/json');res.end(JSON.stringify({ok:true,user:{id:'test',name:'Tester'},colors:[],fonts:[],assets:[]}));
});
async function until(check) { for (let i = 0; i < 200; i++) { if (check()) return;await new Promise(resolve => setTimeout(resolve, 20)); }throw new Error('Timed out waiting for save request'); }
(async () => {
  let browser;
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  try {
    browser = await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || '/usr/bin/chromium',args:['--no-sandbox']});
    const context = await browser.newContext();
    await context.addInitScript(() => { try { if (!localStorage.getItem('more_api_token')) localStorage.setItem('more_api_token','save-test'); } catch (_) {} });
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.hostname === 'localhost' && url.port === '3001') return route.continue({url:origin+url.pathname+url.search});
      if (url.origin === origin || ['data:','blob:','about:'].includes(url.protocol)) return route.continue();return route.abort();
    });
    const page = await context.newPage();page.setDefaultTimeout(10000);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(origin+'/codebridge.html#file=codebridge-test');
    const editor=page.locator('.ce-input').first(),status=page.locator('#save-status');await editor.waitFor();
    if(process.env.CODEBRIDGE_UI_ONLY){
      const tools=page.locator('#tools-menu');
      if(process.env.CODEBRIDGE_SCREENSHOT)await page.screenshot({path:process.env.CODEBRIDGE_SCREENSHOT});
      assert.equal(await page.locator('#dock').evaluate(n=>n.classList.contains('is-collapsed')),true);
      assert.equal(await page.locator('#spine-cb-bar').isVisible(),false);
      assert.equal(await page.locator('#btn-find').isVisible(),false);
      assert.equal(await page.locator('#btn-template').isVisible(),true);assert.equal(await page.locator('#btn-run').isVisible(),true);assert.equal(await page.locator('#btn-export').isVisible(),true);
      await tools.locator('summary').click();await page.locator('#btn-find').click();assert.equal(await page.locator('#findbar').isVisible(),true);assert.equal(await tools.evaluate(n=>n.open),false);await page.locator('#find-close').click();
      await tools.locator('summary').click();await page.locator('#btn-brand-tools').click();assert.equal(await page.locator('#spine-cb-bar').isVisible(),true);
      await tools.locator('summary').click();await page.locator('#btn-brand-tools').click();assert.equal(await page.locator('#spine-cb-bar').isVisible(),false);
      await tools.locator('summary').click();await page.locator('[data-workspace-view=code]').click();assert.equal(await page.locator('.preview-col').isVisible(),false);assert.equal(await page.locator('.editor-col').isVisible(),true);
      await page.locator('#btn-return-split').click();assert.equal(await page.locator('.preview-col').isVisible(),true);
      await tools.locator('summary').click();await page.locator('[data-workspace-view=preview]').click();assert.equal(await page.locator('.editor-col').isVisible(),false);await page.locator('#btn-return-split').click();
      await tools.locator('summary').click();await page.keyboard.press('Escape');assert.equal(await tools.evaluate(n=>n.open),false);
      await tools.locator('summary').click();await page.locator('#btn-runtime-settings').click();assert.equal(await page.locator('#libs-pane').isVisible(),true);await page.locator('.filetab[data-lang=html]').click();
      await page.locator('#tab-console').click();assert.equal(await page.locator('#btn-clear-console').isVisible(),true);assert.equal(await page.locator('#btn-dock-toggle').getAttribute('aria-expanded'),'true');
      await page.locator('#tab-problems').click();assert.equal(await page.locator('#btn-clear-console').isVisible(),false);await page.locator('#btn-dock-toggle').click();assert.equal(await page.locator('#btn-dock-toggle').getAttribute('aria-expanded'),'false');
      await page.locator('.filetab[data-lang=js]').click();await page.locator('.ce-input').nth(2).fill('function broken( {');await page.waitForFunction(()=>!document.getElementById('dock').classList.contains('is-collapsed'));assert.notEqual(await page.locator('#status-errors').textContent(),'0 errors');
      await page.locator('.ce-input').nth(2).fill('throw new Error("Preview test error");');await page.waitForFunction(()=>document.getElementById('status-errors').textContent==='0 errors');
      await tools.locator('summary').click();await page.locator('[data-workspace-view=preview]').click();await page.locator('#btn-run').click();await page.waitForFunction(()=>document.body.dataset.workspaceView==='split');assert.equal(await page.locator('#dock').evaluate(n=>n.classList.contains('is-collapsed')),false);
      assert.equal(await page.getByRole('button',{name:'Phone',exact:true}).count(),1);await page.getByRole('button',{name:'Phone',exact:true}).click();
      await page.setViewportSize({width:390,height:844});await tools.locator('summary').click();assert.equal(await page.locator('#btn-find').isVisible(),true);await page.keyboard.press('Escape');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),JSON.stringify(await page.evaluate(()=>Array.from(document.querySelectorAll('body *')).filter(n=>{const r=n.getBoundingClientRect();return r.width&&r.right>innerWidth+1;}).slice(0,10).map(n=>({id:n.id,class:n.className,right:n.getBoundingClientRect().right})))));
      assert.deepEqual(errors.filter(message=>!message.includes('Preview test error')),[]);
      console.log('Codebridge simplicity: contextual tools, optional palettes, focus views, compact diagnostics, visible errors, menu keyboard access and mobile layout passed');return;
    }
    if(process.env.CODEBRIDGE_DRAFTS_ONLY){
      const draftKeys=target=>target.evaluate(()=>Object.keys(localStorage).filter(key=>key.startsWith('more.codebridge.draft.v1:')));
      hold=false;fail=true;
      await editor.fill('<h1>Recovered local work</h1>');
      await page.locator('.filetab[data-lang=css]').click();await page.locator('.ce-input').nth(1).fill('body { color: #123456; }');
      await page.locator('.filetab[data-lang=js]').click();await page.locator('.ce-input').nth(2).fill('console.log("Recovered draft");');
      await page.locator('.filetab[data-lang=head]').click();await page.locator('.ce-input').nth(3).fill('<meta name="description" content="Local draft">');
      await page.locator('#doc-title').fill('Local title');await page.locator('#doc-title').press('Tab');await page.keyboard.press('Control+s');
      await page.locator('#btn-retry-save').waitFor({state:'visible'});assert.equal((await draftKeys(page)).length,1);
      await page.close();
      stored={name:'Remote title',data:{product:'codebridge',html:'<h1>Cloud changed</h1>',css:'',settings:{autoRun:false}}};
      const restored=await context.newPage();await restored.goto(origin+'/codebridge.html#file=codebridge-test');
      await restored.locator('#draft-recovery').waitFor({state:'visible'});
      assert.match(await restored.locator('#draft-recovery-text').textContent(),/cloud version has changed/);
      assert.ok(await restored.locator('#main').evaluate(n=>n.getBoundingClientRect().bottom<=innerHeight+1),'recovery banner leaves the workspace inside the viewport');
      await restored.setViewportSize({width:390,height:844});await restored.waitForFunction(()=>document.getElementById('main').getBoundingClientRect().bottom<=innerHeight+1);await restored.setViewportSize({width:1280,height:720});

      assert.equal(await restored.locator('.ce-input').first().inputValue(),'<h1>Cloud changed</h1>');
      const requestCount=requests.length;
      const other=await context.newPage();await other.goto(origin+'/codebridge.html#file=other-project');await other.locator('.ce-input').first().waitFor();assert.equal(await other.locator('#draft-recovery').isVisible(),false);await other.close();
      await restored.evaluate(()=>localStorage.setItem('more_api_token','another-user'));
      const account=await context.newPage();await account.goto(origin+'/codebridge.html#file=codebridge-test');await account.locator('.ce-input').first().waitFor();assert.equal(await account.locator('#draft-recovery').isVisible(),false);await account.close();
      await restored.evaluate(()=>localStorage.setItem('more_api_token','save-test'));assert.equal(requests.length,requestCount,'loading a draft never saves automatically');
      await restored.locator('#btn-restore-draft').click();await restored.keyboard.press('Control+s');await restored.locator('#btn-retry-save').waitFor({state:'visible'});
      assert.equal(await restored.locator('.ce-input').first().inputValue(),'<h1>Recovered local work</h1>');assert.equal(await restored.locator('.ce-input').nth(1).inputValue(),'body { color: #123456; }');assert.equal(await restored.locator('#doc-title').inputValue(),'Local title');
      assert.equal(await restored.locator('.ce-input').nth(2).inputValue(),'console.log("Recovered draft");');assert.equal(await restored.locator('.ce-input').nth(3).inputValue(),'<meta name="description" content="Local draft">');
      assert.ok((await draftKeys(restored)).length>=2,'source and restored backup survive failed saving');
      fail=false;await restored.locator('#btn-retry-save').click();await restored.waitForFunction(()=>document.getElementById('save-status').textContent==='Saved');assert.equal((await draftKeys(restored)).length,0);assert.equal(stored.data.html,'<h1>Recovered local work</h1>');
      await restored.reload();await restored.locator('.ce-input').first().waitFor();assert.equal(await restored.locator('#draft-recovery').isVisible(),false);
      fail=true;await restored.locator('.ce-input').first().fill('<h1>Discard this draft</h1>');await restored.keyboard.press('Control+s');await restored.locator('#btn-retry-save').waitFor({state:'visible'});await restored.close();
      const discard=await context.newPage();await discard.goto(origin+'/codebridge.html#file=codebridge-test');await discard.locator('#draft-recovery').waitFor({state:'visible'});const beforeDiscard=requests.length;
      await discard.locator('#btn-discard-draft').click();assert.equal(await discard.locator('.ce-input').first().inputValue(),'<h1>Recovered local work</h1>');assert.equal(requests.length,beforeDiscard);assert.equal((await draftKeys(discard)).length,0);
      await discard.evaluate(()=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key.startsWith('more.codebridge.draft.v1:'))throw new DOMException('Full','QuotaExceededError');return set.call(this,key,value);};});
      await discard.locator('.ce-input').first().fill('<h1>Still editable</h1>');await discard.keyboard.press('Control+s');await discard.locator('#btn-retry-save').waitFor({state:'visible'});assert.equal(await discard.locator('#draft-local-status').textContent(),'Local backup unavailable');assert.equal(await discard.locator('.ce-input').first().inputValue(),'<h1>Still editable</h1>');
      console.log('Codebridge drafts: explicit recovery, changed cloud, account/project isolation, all code panes, failed-save retention, acknowledged cleanup, discard and storage failure passed');return;
    }
    await editor.fill('<h1>Alpha</h1>');await page.keyboard.press('Control+s');await until(()=>requests.length===1);
    await editor.fill('<h1>Beta</h1>');await page.locator('#doc-title').fill('Latest title');await page.locator('#doc-title').press('Tab');
    assert.equal(requests.length,1);assert.equal(await status.textContent(),'Saving…');
    const leaving=()=>page.evaluate(()=>{const event=new Event('beforeunload',{cancelable:true});window.dispatchEvent(event);return event.defaultPrevented;});
    assert.equal(await leaving(),true);
    pending.shift()();await until(()=>requests.length===2);
    assert.equal(requests[0].data.html,'<h1>Alpha</h1>');assert.equal(requests[1].data.html,'<h1>Beta</h1>');assert.equal(requests[1].name,'Latest title');assert.equal(maximum,1);
    assert.equal(await status.textContent(),'Saving…');pending.shift()();await page.waitForFunction(()=>document.getElementById('save-status').textContent==='Saved');assert.equal(await leaving(),false);
    hold=false;fail=true;
    await editor.fill('<h1>Gamma</h1>');await page.keyboard.press('Control+s');await page.locator('#btn-retry-save').waitFor({state:'visible'});
    assert.equal(await editor.inputValue(),'<h1>Gamma</h1>');assert.equal(stored.data.html,'<h1>Beta</h1>');assert.equal(await leaving(),true);
    fail=false;await page.locator('#btn-retry-save').click();await page.waitForFunction(()=>document.getElementById('save-status').textContent==='Saved');assert.equal(stored.data.html,'<h1>Gamma</h1>');
    fail=true;await editor.fill('<h1>Delta</h1>');await page.keyboard.press('Control+s');await page.locator('#btn-retry-save').waitFor({state:'visible'});
    fail=false;await page.evaluate(()=>window.dispatchEvent(new Event('online')));await page.waitForFunction(()=>document.getElementById('save-status').textContent==='Saved');assert.equal(stored.data.html,'<h1>Delta</h1>');
    fail=true;await editor.fill('<h1>Keep me</h1>');await page.locator('#btn-back').click();await page.locator('#btn-retry-save').waitFor({state:'visible'});assert.ok(page.url().includes('codebridge.html'));
    fail=false;hold=true;await page.locator('#btn-back').click();await until(()=>pending.length===1);assert.ok(page.url().includes('codebridge.html'));assert.equal(requests.at(-1).data.html,'<h1>Keep me</h1>');
    assert.deepEqual(errors,[]);pending.shift()();await page.waitForURL('**/dashboard.html#codebridge');assert.equal(stored.data.html,'<h1>Keep me</h1>');
    console.log('Codebridge saves: serialized edits, latest title/code, truthful status, failed save retry, reconnect, unsaved guard and save-before-navigation passed');
  } finally { if(browser) await browser.close();await new Promise(resolve=>server.close(resolve)); }
})().catch(error=>{console.error(error);process.exitCode=1;});
