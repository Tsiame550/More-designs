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
  if (url.pathname === '/files/codebridge-test') {
    res.setHeader('Content-Type', 'application/json');
    if (req.method === 'PUT') {
      let bytes = '';for await (const chunk of req) bytes += chunk;
      const body = JSON.parse(bytes);requests.push(body);active++;maximum = Math.max(maximum, active);
      const finish = () => { active--;if (fail) res.statusCode = 503;else stored = body;res.end('{}'); };
      if (hold) pending.push(finish);else finish();return;
    }
    res.end(JSON.stringify({file:{name:'Save test',data:{product:'codebridge',html:'<h1>Start</h1>',css:'',js:'',settings:{autoRun:false}}}}));return;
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
    await context.addInitScript(() => { try { localStorage.setItem('more_api_token','save-test'); } catch (_) {} });
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.hostname === 'localhost' && url.port === '3001') return route.continue({url:origin+url.pathname+url.search});
      if (url.origin === origin || ['data:','blob:','about:'].includes(url.protocol)) return route.continue();return route.abort();
    });
    const page = await context.newPage();page.setDefaultTimeout(10000);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(origin+'/codebridge.html#file=codebridge-test');
    const editor=page.locator('.ce-input').first(),status=page.locator('#save-status');await editor.waitFor();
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
