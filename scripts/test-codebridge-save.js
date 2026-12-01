'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const requests = [], pending = [], exportedFiles = new Map();
let hold = true, fail = false, active = 0, maximum = 0, stored;
const server = http.createServer(/** Complete http.createServer; run URL and res.setHeader. Accesses filesystem data and writes the HTTP response. */ async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  res.setHeader('Access-Control-Allow-Origin', '*');res.setHeader('Access-Control-Allow-Headers', '*');
  if (req.method === 'OPTIONS') { res.end(); return; }
  if(url.pathname.startsWith('/exported/')){const name=url.pathname.slice('/exported/'.length);res.setHeader('Content-Type',({'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.svg':'image/svg+xml'})[path.extname(name)]||'text/plain');if(!exportedFiles.has(name))res.statusCode=404;res.end(exportedFiles.get(name)||'Not found');return;}
  if (['/files/codebridge-test','/files/other-project'].includes(url.pathname)) {
    res.setHeader('Content-Type', 'application/json');
    if (req.method === 'PUT') {
      let bytes = '';for await (const chunk of req) bytes += chunk;
      const body = JSON.parse(bytes);requests.push(body);active++;maximum = Math.max(maximum, active);
      const finish = /** Compute finish. Writes the HTTP response. */ () => { active--;if (fail) res.statusCode = 503;else stored = body;res.end('{}'); };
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
/** Compute until. */
async function until(check) { for (let i = 0; i < 200; i++) { if (check()) return;await new Promise(/** Connect completion and rejection for the until promise. */ resolve => setTimeout(resolve, 20)); }throw new Error('Timed out waiting for save request'); }
(/** Initialize the test codebridge save module in its private scope. Accesses filesystem data. */ async () => {
  let browser;
  await new Promise(/** Connect completion and rejection for the test codebridge save promise. */ resolve => server.listen(0,'127.0.0.1',resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  try {
    browser = await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || '/usr/bin/chromium',args:['--no-sandbox']});
    const context = await browser.newContext();
    await context.addInitScript(/** Complete context.addInitScript; run localStorage.getItem and localStorage.setItem. Updates browser storage. */ () => { try { if (!localStorage.getItem('more_api_token')) localStorage.setItem('more_api_token','save-test'); } catch (_) {} });
    await context.route('**/*', /** Complete context.route; compute abort. Performs a network request. */ route => {
      const url = new URL(route.request().url());
      if (url.hostname === 'localhost' && url.port === '3001') return route.continue({url:origin+url.pathname+url.search});
      if (url.origin === origin || ['data:','blob:','about:'].includes(url.protocol)) return route.continue();return route.abort();
    });
    const page = await context.newPage();page.setDefaultTimeout(10000);
    const errors=[];page.on('pageerror',/** Handle pageerror for page. */ e=>errors.push(e.message));
    await page.goto(origin+'/codebridge.html#file=codebridge-test');
    const editor=page.locator('.ce-input').first(),status=page.locator('#save-status');await editor.waitFor();
    if(process.env.CODEBRIDGE_DRAGON_ONLY){
      await page.locator('#btn-template').click();
      await page.locator('.template-card').filter({hasText:'Binary dragon'}).click();
      const preview=page.frameLocator('#preview-frame');
      const canvas=preview.locator('#c');await canvas.waitFor();
      await canvas.evaluate(node=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      assert(await canvas.evaluate(node=>{const pixels=node.getContext('2d').getImageData(0,0,node.width,node.height).data;for(let i=0;i<pixels.length;i+=4)if(pixels[i]>80&&pixels[i+1]>40)return true;return false;}),'dragon paints coloured pixels');
      await canvas.hover();assert.equal(await preview.locator('#hint').evaluate(node=>node.style.opacity),'0');
      await page.mouse.down();await page.mouse.up();
      assert.deepEqual(errors,[]);console.log('Binary dragon: real template picker, rendered canvas and pointer interaction passed');return;
    }
    if(process.env.CODEBRIDGE_HISTORY_ONLY){
      hold=false;fail=false;await page.locator('#btn-files').click();await page.locator('#project-file-actions summary').click();
      assert.equal(await page.locator('#project-undo').isDisabled(),true);
      await page.locator('#project-path').fill('pages/about.html');await page.locator('#project-new-page').click();await page.locator('.ce.is-active .ce-input').fill('<h1>Original page</h1><a href="../index.html">Home</a>');
      await page.getByRole('button',{name:'Open index.html',exact:true}).click();await page.locator('.ce.is-active .ce-input').fill('<h1>Home</h1><a href="pages/about.html">About</a>');
      await page.getByRole('button',{name:'Open pages/about.html',exact:true}).click();await page.locator('#project-path').fill('about.html');await page.locator('#project-rename').click();
      await page.locator('.ce.is-active .ce-input').fill('<h1>Edited after rename</h1><a href="index.html">Home</a>');
      await page.locator('#project-undo').click();assert.equal(await page.locator('#extra-file-tab').textContent(),'pages/about.html');assert.match(await page.locator('.ce.is-active .ce-input').inputValue(),/Edited after rename/);assert.match(await page.locator('.ce.is-active .ce-input').inputValue(),/\.\.\/index.html/);
      await page.getByRole('button',{name:'Open index.html',exact:true}).click();assert.match(await page.locator('.ce.is-active .ce-input').inputValue(),/pages\/about.html/);
      await page.locator('#project-redo').click();assert.match(await page.locator('.ce.is-active .ce-input').inputValue(),/href="about.html"/);
      await page.getByRole('button',{name:'Open about.html',exact:true}).click();await page.locator('#project-delete').click();await page.getByRole('alertdialog').locator('.more-dialog-btn-primary').click();assert.equal(await page.getByRole('button',{name:'Open about.html',exact:true}).count(),0);
      await page.locator('#project-undo').click();assert.match(await page.locator('.ce.is-active .ce-input').inputValue(),/Edited after rename/);
      await page.locator('.ce.is-active .ce-input').fill('<h1>Latest restored edits</h1>');await page.locator('#project-redo').click();assert.equal(await page.getByRole('button',{name:'Open about.html',exact:true}).count(),0);await page.locator('#project-undo').click();assert.match(await page.locator('.ce.is-active .ce-input').inputValue(),/Latest restored edits/);
      await page.locator('#tools-menu summary').click();await page.locator('#btn-project-terminal').click();
      /** Submit one project command and wait for its synchronous history/DOM update. */
      async function command(value){await page.locator('#terminal-input').fill(value);await page.locator('#terminal-input').press('Enter');}
      await command('rm about.html');assert.equal(await page.getByRole('button',{name:'Open about.html',exact:true}).count(),0);await command('undo');assert.equal(await page.getByRole('button',{name:'Open about.html',exact:true}).count(),1);assert.equal(await page.locator('#terminal-input').evaluate(/** Check that command output does not steal typing focus. */ n=>document.activeElement===n),true);
      await command('redo');assert.equal(await page.getByRole('button',{name:'Open about.html',exact:true}).count(),0);await command('undo');
      await command('touch branch.txt');assert.equal(await page.locator('#project-redo').isDisabled(),true);await command('undo');assert.equal(await page.getByRole('button',{name:'Open branch.txt',exact:true}).count(),0);await command('redo');assert.equal(await page.getByRole('button',{name:'Open branch.txt',exact:true}).count(),1);
      const beforeError=await page.locator('#project-undo').getAttribute('aria-label');await command('rm index.html');assert.equal(await page.locator('#project-undo').getAttribute('aria-label'),beforeError);
      await page.getByRole('button',{name:'Open about.html',exact:true}).click();await page.locator('#project-path').fill('pages/about-copy.html');await page.locator('#project-duplicate').click();
      assert.equal(await page.locator('#extra-file-tab').textContent(),'pages/about-copy.html');assert.match(await page.locator('.ce.is-active .ce-input').inputValue(),/Latest restored edits/);
      await page.locator('#project-undo').click();assert.equal(await page.getByRole('button',{name:'Open pages/about-copy.html',exact:true}).count(),0);
      await page.locator('#project-redo').click();assert.equal(await page.getByRole('button',{name:'Open pages/about-copy.html',exact:true}).count(),1);
      const folderButton=page.getByRole('button',{name:'Folder pages',exact:true});
      await folderButton.click();assert.equal(await folderButton.getAttribute('aria-expanded'),'false');assert.equal(await page.getByRole('button',{name:'Open pages/about-copy.html',exact:true}).count(),0);
      await page.locator('#project-filter').fill('ABOUT-COPY');assert.equal(await page.getByRole('button',{name:'Open pages/about-copy.html',exact:true}).count(),1);assert.equal(await folderButton.getAttribute('aria-expanded'),'true');assert.equal(await page.getByRole('button',{name:'Open branch.txt',exact:true}).count(),0);
      await page.locator('#project-filter').fill('no-such-file');assert.match(await page.locator('#project-tree').textContent(),/No matching files/);
      await page.locator('#project-filter').fill('');assert.equal(await folderButton.getAttribute('aria-expanded'),'false');await folderButton.click();assert.equal(await page.getByRole('button',{name:'Open pages/about-copy.html',exact:true}).count(),1);
      await page.locator('.project-search summary').filter({hasText:'Search code'}).click();await page.locator('#project-search-query').fill('LATEST RESTORED');await page.locator('#project-search-form button').click();
      assert.match(await page.locator('#project-search-status').textContent(),/2 matching lines/);
      await page.locator('#project-search-results button').filter({hasText:'pages/about-copy.html:1'}).click();assert.equal(await page.locator('#extra-file-tab').textContent(),'pages/about-copy.html');
      assert.equal(await page.locator('.ce.is-active .ce-input').evaluate(/** Search result navigation should focus the code editor. */ node=>document.activeElement===node),true);
      await page.locator('.ce.is-active .ce-input').fill('<h1>Copy changed</h1>');await page.locator('#project-search-results button').filter({hasText:'pages/about-copy.html:1'}).click();assert.match(await page.locator('#project-search-status').textContent(),/result changed/);
      await page.locator('[data-lang="head"]').click();await page.locator('.ce.is-active .ce-input').fill('<meta name="description" content="SearchHeadMarker">');
      await page.locator('#project-search-query').fill('SearchHeadMarker');await page.locator('#project-search-form button').click();await page.locator('#project-search-results button').click();assert.equal(await page.locator('[data-lang="head"]').getAttribute('class'),'filetab is-active');
      await page.locator('#project-search-query').fill('absent-unique-phrase');await page.locator('#project-search-form button').click();assert.match(await page.locator('#project-search-status').textContent(),/0 matching lines/);
      await page.locator('#project-path').fill('imported-site');const pickerPromise=page.waitForEvent('filechooser');await page.locator('#project-import').click();const picker=await pickerPromise;
      await picker.setFiles([{name:'index.html',mimeType:'text/html',buffer:Buffer.from('<link rel="stylesheet" href="theme.css"><h1>Imported site</h1><script src="main.js"></script>')},{name:'theme.css',mimeType:'text/css',buffer:Buffer.from('h1{color:rgb(0,128,0)}')},{name:'main.js',mimeType:'text/javascript',buffer:Buffer.from('document.querySelector("h1").dataset.ready="yes";')}]);
      await page.getByRole('button',{name:'Open imported-site/index.html',exact:true}).waitFor();await page.getByRole('button',{name:'Open imported-site/index.html',exact:true}).click();await page.locator('#btn-run').click();
      const importedHeading=page.frameLocator('#preview-frame').getByRole('heading',{name:'Imported site'});await importedHeading.waitFor();assert.equal(await importedHeading.getAttribute('data-ready'),'yes');assert.equal(await importedHeading.evaluate(/** Verify imported sibling CSS resolves in preview. */ node=>getComputedStyle(node).color),'rgb(0, 128, 0)');
      await page.locator('#project-undo').click();assert.equal(await page.getByRole('button',{name:'Open imported-site/index.html',exact:true}).count(),0);await page.locator('#project-redo').click();await page.getByRole('button',{name:'Open imported-site/index.html',exact:true}).waitFor();
      await page.locator('#project-path').fill('invalid-import');const invalidPickerPromise=page.waitForEvent('filechooser');await page.locator('#project-import').click();await (await invalidPickerPromise).setFiles([{name:'ok.txt',mimeType:'text/plain',buffer:Buffer.from('valid')},{name:'bad.png',mimeType:'image/png',buffer:Buffer.from('not text import')}]);
      await page.waitForFunction(/** Wait for asynchronous validation before checking atomic rejection. */ ()=>document.getElementById('project-file-status').textContent.includes('supported text files'));assert.equal(await page.getByRole('button',{name:'Open invalid-import/ok.txt',exact:true}).count(),0);
      const folderSource=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'codebridge-folder-'));
      try{
        fs.mkdirSync(path.join(folderSource,'pages'));fs.mkdirSync(path.join(folderSource,'assets'));
        fs.writeFileSync(path.join(folderSource,'pages','about.html'),'<link rel="stylesheet" href="../assets/theme.css"><h1>Nested imported page</h1><script src="../assets/main.js"></script>');
        fs.writeFileSync(path.join(folderSource,'assets','theme.css'),'h1{color:rgb(0,128,0)}');fs.writeFileSync(path.join(folderSource,'assets','main.js'),'document.querySelector("h1").dataset.nested="yes";');
        await page.locator('#project-path').fill('folder-site');const folderPickerPromise=page.waitForEvent('filechooser');await page.locator('#project-import-folder').click();await (await folderPickerPromise).setFiles(folderSource);
        await page.getByRole('button',{name:'Open folder-site/pages/about.html',exact:true}).waitFor();await page.getByRole('button',{name:'Open folder-site/pages/about.html',exact:true}).click();await page.locator('#btn-run').click();
        const nestedHeading=page.frameLocator('#preview-frame').getByRole('heading',{name:'Nested imported page'});await nestedHeading.waitFor();assert.equal(await nestedHeading.getAttribute('data-nested'),'yes');assert.equal(await nestedHeading.evaluate(/** Check relative styles survive folder import. */ node=>getComputedStyle(node).color),'rgb(0, 128, 0)');
        await page.locator('#project-undo').click();assert.equal(await page.getByRole('button',{name:'Open folder-site/pages/about.html',exact:true}).count(),0);await page.locator('#project-redo').click();await page.getByRole('button',{name:'Open folder-site/pages/about.html',exact:true}).waitFor();
      }finally{fs.rmSync(folderSource,{recursive:true,force:true});}
      await page.getByRole('button',{name:'Open folder-site/pages/about.html',exact:true}).click();await page.locator('.ce.is-active .ce-input').fill('<h1>Nested imported page</h1>\n<img src="../assets/missing.svg">');
      await page.locator('#tools-menu summary').click();await page.locator('#btn-check-project').click();assert.equal(await page.locator('#project-links').isVisible(),true);
      await page.locator('#project-links-results button').filter({hasText:'folder-site/pages/about.html:2'}).click();assert.equal(await page.locator('#extra-file-tab').textContent(),'folder-site/pages/about.html');
      assert.equal(await page.locator('.ce.is-active .ce-input').evaluate(/** Verify diagnostic navigation selects the expected source line. */ node=>node.value.slice(0,node.selectionStart).split('\n').length),2);
      await page.locator('.ce.is-active .ce-input').fill('<h1>Nested imported page</h1>');await page.locator('#project-links-results button').filter({hasText:'folder-site/pages/about.html:2'}).click();assert.match(await page.locator('#project-links-status').textContent(),/result changed/);
      await page.locator('#tools-menu summary').click();await page.locator('#btn-check-project').click();assert.equal(await page.locator('#project-links-results button').filter({hasText:'folder-site/pages/about.html:2'}).count(),0);
      await page.keyboard.press('Control+s');await page.waitForFunction(/** Wait for the restored project snapshot to be acknowledged by the mock API. */ ()=>document.getElementById('save-status').textContent==='Saved');assert.match(stored.data.files['about.html'],/Latest restored edits/);assert.ok(Object.hasOwn(stored.data.files,'branch.txt'));assert.ok(Object.hasOwn(stored.data.files,'imported-site/index.html'));assert.ok(Object.hasOwn(stored.data.files,'folder-site/pages/about.html'));
      await page.reload();await page.getByRole('button',{name:'Open about.html',exact:true}).waitFor();assert.equal(await page.locator('#project-undo').isDisabled(),true);assert.equal(await page.locator('#project-redo').isDisabled(),true);
      assert.deepEqual(errors,[]);console.log('Codebridge file history: explorer undo/redo, rename edits and references, deletion restoration, terminal history/focus, failure protection and saved reopen passed');return;
    }
    if(process.env.CODEBRIDGE_PROJECT_ONLY){
      hold=false;fail=false;await page.locator('#btn-files').click();await page.locator('#project-file-actions summary').click();
      /** Create kind and name and text. */
      async function create(kind,name,text){await page.locator('#project-path').fill(name);await page.locator('#project-new-'+kind).click();assert.equal(await page.locator('#project-file-status').textContent(),'');if(text!==undefined)await page.locator('.ce.is-active .ce-input').fill(text);}
      await create('file','check.txt','first\nsecond\nthird');
      await page.keyboard.press('Control+p');
      const picker = page.getByRole('dialog', { name: 'Go to file' });
      const query = picker.getByRole('searchbox');
      await query.fill('check.txt:2');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      assert.equal(await page.locator('#extra-file-tab').textContent(), 'check.txt');
      assert.equal(await page.locator('.ce.is-active .ce-input').evaluate(input =>
        input.value.slice(input.selectionStart, input.selectionEnd)), 'second');
      await page.locator('#project-quick-file').click();
      await query.fill(':3');
      await query.press('Enter');
      assert.equal(await page.locator('.ce.is-active .ce-input').evaluate(input =>
        input.value.slice(input.selectionStart, input.selectionEnd)), 'third');
      await create('file','config.json','{"broken": }');
      await page.locator('#problems-list').getByText('Invalid JSON', { exact: false }).waitFor();
      await page.locator('.ce.is-active .ce-input').fill('{"enabled": true}');
      await page.locator('#problems-list').getByText('Invalid JSON', { exact: false }).waitFor({ state: 'detached' });
      await create('file','README.md','# Project notes');
      assert.equal(await page.locator('.ce.is-active .ce-highlight .t-kw').textContent(), '# Project notes');
      await create('folder','assets');
      await create('file','assets/theme.css','h1 { color: rgb(12, 34, 56); }');
      await create('file','assets/about.js','document.querySelector("#status").textContent="JavaScript connected";');
      await create('file','assets/icon.svg','<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="green"/></svg>');
      await create('file','assets/data.json','{"message":"Local JSON connected"}');
      await create('page','pages/about.html','<!doctype html><html><head><link rel="stylesheet" href="../assets/theme.css"></head><body><h1>About our studio</h1><p id="status">Waiting</p><img alt="Project icon" src="../assets/icon.svg"><a href="../index.html">Home</a><script src="../assets/about.js"></script></body></html>');
      await page.locator('#btn-run').click();
      const frame=page.frameLocator('#preview-frame');await frame.getByRole('heading',{name:'About our studio'}).waitFor();await frame.getByText('JavaScript connected').waitFor();
      assert.equal(await frame.locator('h1').evaluate(/** Complete frame.locator.evaluate; select get computed style.color. */ n=>getComputedStyle(n).color),'rgb(12, 34, 56)');
      assert.match(await frame.locator('img').getAttribute('src'),/^data:image\/svg/);
      assert.equal(await frame.locator('body').evaluate(/** Complete frame.locator.evaluate; select message. Performs a network request. */ async()=> (await (await fetch('../assets/data.json')).json()).message),'Local JSON connected');
      await create('file','modules/math.js','export const value=42;');
      await create('file','modules/page.js','import {value} from "./math.js"; document.querySelector("#module-title").textContent="Module value: "+value;');
      await create('page','modules.html','<!doctype html><html><body><h1 id="module-title">Waiting</h1><script type="module" src="./modules/page.js"></script></body></html>');
      await page.locator('#btn-run').click();await frame.getByRole('heading',{name:'Module value: 42'}).waitFor();
      await create('file','assets/error.js','throw new Error("Additional file error");');
      await page.getByRole('button',{name:'Open pages/about.html',exact:true}).click();const originalAbout=await page.locator('.ce.is-active .ce-input').inputValue();
      await page.locator('.ce.is-active .ce-input').fill(originalAbout+'<script src="../assets/error.js"></script>');await page.locator('#btn-run').click();
      const issue=page.locator('.problem').filter({hasText:'Additional file error'});await issue.waitFor();assert.match(await issue.locator('.problem-where').textContent(),/assets\/error.js:1/);await issue.click();assert.equal(await page.locator('#extra-file-tab').textContent(),'assets/error.js');
      await page.getByRole('button',{name:'Open pages/about.html',exact:true}).click();await page.locator('.ce.is-active .ce-input').fill(originalAbout);await page.locator('#btn-run').click();
      await page.getByRole('button',{name:'Open index.html',exact:true}).click();await page.locator('.ce.is-active .ce-input').fill('<h1>Home page</h1><a href="pages/about.html">About us</a>');await page.locator('#btn-run').click();await frame.getByRole('link',{name:'About us'}).click();await frame.getByRole('heading',{name:'About our studio'}).waitFor();assert.equal(await page.locator('#preview-page').inputValue(),'pages/about.html');
      await page.locator('#preview-page-back').click();await frame.getByRole('heading',{name:'Home page'}).waitFor();
      await page.getByRole('button',{name:'Folder assets',exact:true}).click();await page.locator('#project-path').fill('static');await page.locator('#project-rename').click();assert.equal(await page.locator('#project-file-status').textContent(),'');
      await page.getByRole('button',{name:'Open pages/about.html',exact:true}).click();assert.match(await page.locator('.ce.is-active .ce-input').inputValue(),/\.\.\/static\/about.js/);await page.locator('#btn-run').click();await frame.getByText('JavaScript connected').waitFor();
      await page.locator('#project-path').fill('about.html');await page.locator('#project-rename').click();assert.equal(await page.locator('#preview-page').inputValue(),'about.html');
      await page.getByRole('button',{name:'Folder modules',exact:true}).click();await page.locator('#project-path').fill('code');await page.locator('#project-rename').click();assert.equal(await page.locator('#project-file-status').textContent(),'');
      await page.locator('#preview-page').selectOption('modules.html');await frame.getByRole('heading',{name:'Module value: 42'}).waitFor();
      await page.locator('#tools-menu summary').click();await page.locator('#btn-project-terminal').click();
      /** Compute command. */
      async function command(value){await page.locator('#terminal-input').fill(value);await page.locator('#terminal-input').press('Enter');}
      await command('mkdir notes');await command('touch notes/readme.txt');await page.getByRole('button',{name:'Open notes/readme.txt',exact:true}).waitFor();await command('ls notes');assert.match(await page.locator('#terminal-output').textContent(),/readme.txt/);await command('mv notes/readme.txt notes/info.txt');await page.getByRole('button',{name:'Open notes/info.txt',exact:true}).waitFor();await command('rm notes/info.txt');assert.equal(await page.getByRole('button',{name:'Open notes/info.txt',exact:true}).count(),0);await command('npm install');assert.match(await page.locator('#terminal-output').textContent(),/separate runtime/);await page.locator('#terminal-close').click();
      await page.keyboard.press('Control+s');await page.waitForFunction(/** Complete page.waitForFunction; check document.get element by id.text content against Saved. */ ()=>document.getElementById('save-status').textContent==='Saved');assert.ok(stored.data.files['about.html']);assert.ok(stored.data.files['static/about.js']);assert.ok(stored.data.folders.includes('notes'));
      await page.reload();await page.getByRole('button',{name:'Open about.html',exact:true}).waitFor();await page.getByRole('button',{name:'Open about.html',exact:true}).click();await page.locator('#btn-run').click();await frame.getByText('JavaScript connected').waitFor();
      await page.locator('#btn-export').click();const downloadEvent=page.waitForEvent('download');await page.locator('[data-export=zip]').click();const download=await downloadEvent,bytes=fs.readFileSync(await download.path());let offset=0;
      while(offset+30<=bytes.length&&bytes.readUInt32LE(offset)===0x04034b50){const size=bytes.readUInt32LE(offset+18),nameLength=bytes.readUInt16LE(offset+26),extraLength=bytes.readUInt16LE(offset+28),start=offset+30+nameLength+extraLength,name=bytes.subarray(offset+30,offset+30+nameLength).toString();exportedFiles.set(name,bytes.subarray(start,start+size).toString());offset=start+size;}
      assert.ok(exportedFiles.has('about.html'));assert.ok(exportedFiles.has('static/about.js'));assert.match(exportedFiles.get('index.html'),/href="about.html"/);
      const exported=await context.newPage();await exported.goto(origin+'/exported/index.html');await exported.getByRole('link',{name:'About us'}).click();await exported.getByText('JavaScript connected').waitFor();assert.equal(await exported.locator('h1').evaluate(/** Complete exported.locator.evaluate; select get computed style.color. */ n=>getComputedStyle(n).color),'rgb(12, 34, 56)');await exported.goto(origin+'/exported/modules.html');await exported.getByRole('heading',{name:'Module value: 42'}).waitFor();await exported.close();
      assert.deepEqual(errors.filter(/** Exclude message.includes. */ message=>!message.includes('Additional file error')),[]);console.log('Codebridge projects: manual files/folders/pages, relative CSS/JS/SVG/JSON, navigation, rename, project terminal, saving/reopening and working ZIP export passed');return;
    }
    if(process.env.CODEBRIDGE_UI_ONLY){
      await page.locator('#btn-files').click();assert.equal(await page.locator('#project-new-page').isVisible(),false);assert.equal(await page.getByRole('button',{name:'Open index.html',exact:true}).isVisible(),true);
      await page.locator('#project-file-actions summary').focus();await page.keyboard.press('Enter');assert.equal(await page.locator('#project-new-page').isVisible(),true);
      const chrome=await page.locator('#project-explorer').evaluate(/** Verify file settings stay borderless and the action groups use a single column. */ node=>({borders:Array.from(node.querySelectorAll('button,input:not([type=file])')).map(/** Read the computed control border widths. */ control=>getComputedStyle(control).borderTopWidth),columns:Array.from(node.querySelectorAll('.project-actions')).map(/** Read action layout without relying on screenshots alone. */ group=>getComputedStyle(group).flexDirection)}));assert.ok(chrome.borders.every(/** All file-panel controls should be plain text, with no boxes. */ width=>width==='0px'));assert.ok(chrome.columns.every(/** Each action group should remain vertical. */ direction=>direction==='column'));
      if(process.env.CODEBRIDGE_FILES_SCREENSHOT)await page.screenshot({path:process.env.CODEBRIDGE_FILES_SCREENSHOT});
      await page.locator('#project-file-actions summary').click();assert.equal(await page.locator('#project-new-page').isVisible(),false);await page.locator('#btn-files').click();
      const tools=page.locator('#tools-menu');
      if(process.env.CODEBRIDGE_SCREENSHOT)await page.screenshot({path:process.env.CODEBRIDGE_SCREENSHOT});
      const toolbarBorders=await page.locator('.topbar').evaluate(/** Keep toolbar actions flat and borderless. */ node=>Array.from(node.querySelectorAll('button,summary,input')).map(/** Read actual rendered control borders. */ control=>getComputedStyle(control).borderTopWidth));assert.ok(toolbarBorders.every(/** Reject a return to boxed toolbar buttons. */ width=>width==='0px'));
      assert.equal(await page.locator('#preview-frame').evaluate(/** Keep the preview artwork free of a surrounding card border. */ node=>getComputedStyle(node).borderTopWidth),'0px');
      assert.equal(await page.locator('#preview-page').evaluate(/** Keep the page selector visually consistent with plain text controls. */ node=>getComputedStyle(node).borderTopWidth),'0px');
      assert.equal(await page.locator('#dock').evaluate(/** Complete page.locator.evaluate; check whether. */ n=>n.classList.contains('is-collapsed')),true);
      assert.equal(await page.locator('#spine-cb-bar').isVisible(),false);
      assert.equal(await page.locator('#btn-find').isVisible(),false);
      assert.equal(await page.locator('#btn-template').isVisible(),true);assert.equal(await page.locator('#btn-run').isVisible(),true);assert.equal(await page.locator('#btn-export').isVisible(),true);
      await page.locator('#btn-template').click();assert.equal(await page.locator('#btn-template').getAttribute('aria-expanded'),'true');assert.equal(await page.locator('#template-grid .template-card').count(),require('../js/codebridge-templates').length);
      assert.equal(await page.locator('#template-grid').evaluate(/** Templates should form a single text column. */ node=>getComputedStyle(node).flexDirection),'column');assert.equal(await page.locator('#template-grid .template-card').first().evaluate(/** Starter options must not regain card outlines. */ node=>getComputedStyle(node).borderTopWidth),'0px');
      await page.keyboard.press('Escape');assert.equal(await page.locator('#template-modal').isVisible(),false);assert.equal(await page.locator('#btn-template').evaluate(/** Escape should restore focus to the dropdown trigger. */ node=>document.activeElement===node),true);
      await page.locator('#btn-template').click();await page.locator('#doc-title').click();assert.equal(await page.locator('#template-modal').isVisible(),false);
      await page.locator('#btn-template').click();await tools.locator('summary').click();assert.equal(await page.locator('#template-modal').isVisible(),false);await page.keyboard.press('Escape');
      await page.locator('#btn-template').click();await page.locator('#template-grid .template-card').filter({hasText:'Blank slate'}).click();assert.equal(await page.locator('#template-modal').isVisible(),false);
      await page.locator('.ce.is-active .ce-input').fill('<h1>Keep this existing user work while choosing a starter template.</h1>');
      await page.locator('#btn-template').click();await page.locator('#template-grid .template-card').filter({hasText:'Landing page'}).click();await page.getByRole('alertdialog').getByRole('button',{name:'Cancel',exact:true}).click();assert.match(await page.locator('.ce.is-active .ce-input').inputValue(),/Keep this existing user work/);
      await tools.locator('summary').click();await page.locator('#btn-find').click();assert.equal(await page.locator('#findbar').isVisible(),true);assert.equal(await tools.evaluate(/** Complete tools.evaluate; select n.open. */ n=>n.open),false);await page.locator('#find-close').click();
      await tools.locator('summary').click();await page.locator('#btn-brand-tools').click();assert.equal(await page.locator('#spine-cb-bar').isVisible(),true);
      await tools.locator('summary').click();await page.locator('#btn-brand-tools').click();assert.equal(await page.locator('#spine-cb-bar').isVisible(),false);
      await tools.locator('summary').click();await page.locator('[data-workspace-view=code]').click();assert.equal(await page.locator('.preview-col').isVisible(),false);assert.equal(await page.locator('.editor-col').isVisible(),true);
      await page.locator('#btn-return-split').click();assert.equal(await page.locator('.preview-col').isVisible(),true);
      await tools.locator('summary').click();await page.locator('[data-workspace-view=preview]').click();assert.equal(await page.locator('.editor-col').isVisible(),false);await page.locator('#btn-return-split').click();
      await tools.locator('summary').click();await page.keyboard.press('Escape');assert.equal(await tools.evaluate(/** Complete tools.evaluate; select n.open. */ n=>n.open),false);
      await tools.locator('summary').click();await page.locator('#btn-runtime-settings').click();assert.equal(await page.locator('#libs-pane').isVisible(),true);await page.locator('.filetab[data-lang=html]').click();
      await page.locator('#tab-console').click();assert.equal(await page.locator('#btn-clear-console').isVisible(),true);assert.equal(await page.locator('#btn-dock-toggle').getAttribute('aria-expanded'),'true');
      await page.locator('#tab-problems').click();assert.equal(await page.locator('#btn-clear-console').isVisible(),false);await page.locator('#btn-dock-toggle').click();assert.equal(await page.locator('#btn-dock-toggle').getAttribute('aria-expanded'),'false');
      await page.locator('.filetab[data-lang=js]').click();await page.locator('.ce-input').nth(2).fill('function broken( {');await page.waitForFunction(/** Complete page.waitForFunction; exclude document.get element by id.class list.contains. */ ()=>!document.getElementById('dock').classList.contains('is-collapsed'));assert.notEqual(await page.locator('#status-errors').textContent(),'0 errors');
      await page.locator('.ce-input').nth(2).fill('throw new Error("Preview test error");');await page.waitForFunction(/** Complete page.waitForFunction; check document.get element by id.text content against 0 errors. */ ()=>document.getElementById('status-errors').textContent==='0 errors');
      await tools.locator('summary').click();await page.locator('[data-workspace-view=preview]').click();await page.locator('#btn-run').click();await page.waitForFunction(/** Complete page.waitForFunction; check document.body.dataset.workspace view against split. */ ()=>document.body.dataset.workspaceView==='split');assert.equal(await page.locator('#dock').evaluate(/** Complete page.locator.evaluate; check whether. */ n=>n.classList.contains('is-collapsed')),false);
      assert.equal(await page.getByRole('button',{name:'Phone',exact:true}).count(),1);await page.getByRole('button',{name:'Phone',exact:true}).click();
      await page.setViewportSize({width:390,height:844});await tools.locator('summary').click();assert.equal(await page.locator('#btn-find').isVisible(),true);await page.keyboard.press('Escape');
      await page.locator('#btn-template').click();
      const templateBounds = await page.locator('#template-modal').boundingBox();
      assert.ok(templateBounds && templateBounds.x >= 0 && templateBounds.y >= 0 &&
        templateBounds.x + templateBounds.width <= 390 && templateBounds.y + templateBounds.height <= 844,
        'The mobile template picker fits inside the viewport');
      await page.locator('#template-grid .template-card').first().click({ trial: true });
      await page.keyboard.press('Escape');
      assert.ok(await page.evaluate(/** Complete page.evaluate. */ ()=>document.documentElement.scrollWidth<=innerWidth+1),JSON.stringify(await page.evaluate(/** Complete page.evaluate; transform the collection into result values. */ ()=>Array.from(document.querySelectorAll('body *')).filter(/** Complete Array.from.filter; run n.getBoundingClientRect. */ n=>{const r=n.getBoundingClientRect();return r.width&&r.right>innerWidth+1;}).slice(0,10).map(/** Build a result with id, class, right. */ n=>({id:n.id,class:n.className,right:n.getBoundingClientRect().right})))));
      assert.deepEqual(errors.filter(/** Exclude message.includes. */ message=>!message.includes('Preview test error')),[]);
      console.log('Codebridge simplicity: contextual tools, optional palettes, focus views, compact diagnostics, visible errors, menu keyboard access and mobile layout passed');return;
    }
    if(process.env.CODEBRIDGE_DRAFTS_ONLY){
      const draftKeys=/** Compute draft keys. Returns the result of target.evaluate. */ target=>target.evaluate(/** Complete target.evaluate; keep matching collection entries. */ ()=>Object.keys(localStorage).filter(/** Compute starts with. */ key=>key.startsWith('more.codebridge.draft.v1:')));
      hold=false;fail=true;
      await page.locator('#btn-files').click();await page.locator('#project-file-actions summary').click();await page.locator('#project-path').fill('recovered.txt');await page.locator('#project-new-file').click();await page.locator('.ce.is-active .ce-input').fill('Recovered extra file');await page.locator('.filetab[data-lang=html]').click();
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
      assert.ok(await restored.locator('#main').evaluate(/** Complete restored.locator.evaluate; run n.getBoundingClientRect. */ n=>n.getBoundingClientRect().bottom<=innerHeight+1),'recovery banner leaves the workspace inside the viewport');
      await restored.setViewportSize({width:390,height:844});await restored.waitForFunction(/** Complete restored.waitForFunction; run document.getElementById.getBoundingClientRect and document.getElementById. */ ()=>document.getElementById('main').getBoundingClientRect().bottom<=innerHeight+1);await restored.setViewportSize({width:1280,height:720});

      assert.equal(await restored.locator('.ce-input').first().inputValue(),'<h1>Cloud changed</h1>');
      const requestCount=requests.length;
      const other=await context.newPage();await other.goto(origin+'/codebridge.html#file=other-project');await other.locator('.ce-input').first().waitFor();assert.equal(await other.locator('#draft-recovery').isVisible(),false);await other.close();
      await restored.evaluate(/** Complete restored.evaluate; set item. Updates browser storage. */ ()=>localStorage.setItem('more_api_token','another-user'));
      const account=await context.newPage();await account.goto(origin+'/codebridge.html#file=codebridge-test');await account.locator('.ce-input').first().waitFor();assert.equal(await account.locator('#draft-recovery').isVisible(),false);await account.close();
      await restored.evaluate(/** Complete restored.evaluate; set item. Updates browser storage. */ ()=>localStorage.setItem('more_api_token','save-test'));assert.equal(requests.length,requestCount,'loading a draft never saves automatically');
      await restored.locator('#btn-restore-draft').click();await restored.keyboard.press('Control+s');await restored.locator('#btn-retry-save').waitFor({state:'visible'});
      assert.equal(await restored.locator('.ce-input').first().inputValue(),'<h1>Recovered local work</h1>');assert.equal(await restored.locator('.ce-input').nth(1).inputValue(),'body { color: #123456; }');assert.equal(await restored.locator('#doc-title').inputValue(),'Local title');
      assert.equal(await restored.locator('.ce-input').nth(2).inputValue(),'console.log("Recovered draft");');assert.equal(await restored.locator('.ce-input').nth(3).inputValue(),'<meta name="description" content="Local draft">');
      assert.ok((await draftKeys(restored)).length>=2,'source and restored backup survive failed saving');
      fail=false;await restored.locator('#btn-retry-save').click();await restored.waitForFunction(/** Complete restored.waitForFunction; check document.get element by id.text content against Saved. */ ()=>document.getElementById('save-status').textContent==='Saved');assert.equal((await draftKeys(restored)).length,0);assert.equal(stored.data.html,'<h1>Recovered local work</h1>');assert.equal(stored.data.files['recovered.txt'],'Recovered extra file');
      await restored.reload();await restored.locator('.ce-input').first().waitFor();assert.equal(await restored.locator('#draft-recovery').isVisible(),false);
      fail=true;await restored.locator('.ce-input').first().fill('<h1>Discard this draft</h1>');await restored.keyboard.press('Control+s');await restored.locator('#btn-retry-save').waitFor({state:'visible'});await restored.close();
      const discard=await context.newPage();await discard.goto(origin+'/codebridge.html#file=codebridge-test');await discard.locator('#draft-recovery').waitFor({state:'visible'});const beforeDiscard=requests.length;
      await discard.locator('#btn-discard-draft').click();assert.equal(await discard.locator('.ce-input').first().inputValue(),'<h1>Recovered local work</h1>');assert.equal(requests.length,beforeDiscard);assert.equal((await draftKeys(discard)).length,0);
      await discard.evaluate(/** Complete discard.evaluate. */ ()=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=/** Compute storage.prototype.set item. Returns the result of set.call. */ function(key,value){if(key.startsWith('more.codebridge.draft.v1:'))throw new DOMException('Full','QuotaExceededError');return set.call(this,key,value);};});
      await discard.locator('.ce-input').first().fill('<h1>Still editable</h1>');await discard.keyboard.press('Control+s');await discard.locator('#btn-retry-save').waitFor({state:'visible'});assert.equal(await discard.locator('#draft-local-status').textContent(),'Local backup unavailable');assert.equal(await discard.locator('.ce-input').first().inputValue(),'<h1>Still editable</h1>');
      console.log('Codebridge drafts: explicit recovery, changed cloud, account/project isolation, all code panes, failed-save retention, acknowledged cleanup, discard and storage failure passed');return;
    }
    await editor.fill('<h1>Alpha</h1>');await page.keyboard.press('Control+s');await until(/** Complete until; check requests.length against 1. */ ()=>requests.length===1);
    await editor.fill('<h1>Beta</h1>');await page.locator('#doc-title').fill('Latest title');await page.locator('#doc-title').press('Tab');
    assert.equal(requests.length,1);assert.equal(await status.textContent(),'Saving…');
    const leaving=/** Compute leaving. Returns the result of page.evaluate. */ ()=>page.evaluate(/** Complete page.evaluate; select event.default prevented. */ ()=>{const event=new Event('beforeunload',{cancelable:true});window.dispatchEvent(event);return event.defaultPrevented;});
    assert.equal(await leaving(),true);
    pending.shift()();await until(/** Complete until; check requests.length against 2. */ ()=>requests.length===2);
    assert.equal(requests[0].data.html,'<h1>Alpha</h1>');assert.equal(requests[1].data.html,'<h1>Beta</h1>');assert.equal(requests[1].name,'Latest title');assert.equal(maximum,1);
    assert.equal(await status.textContent(),'Saving…');pending.shift()();await page.waitForFunction(/** Complete page.waitForFunction; check document.get element by id.text content against Saved. */ ()=>document.getElementById('save-status').textContent==='Saved');assert.equal(await leaving(),false);
    hold=false;fail=true;
    await editor.fill('<h1>Gamma</h1>');await page.keyboard.press('Control+s');await page.locator('#btn-retry-save').waitFor({state:'visible'});
    assert.equal(await editor.inputValue(),'<h1>Gamma</h1>');assert.equal(stored.data.html,'<h1>Beta</h1>');assert.equal(await leaving(),true);
    fail=false;await page.locator('#btn-retry-save').click();await page.waitForFunction(/** Complete page.waitForFunction; check document.get element by id.text content against Saved. */ ()=>document.getElementById('save-status').textContent==='Saved');assert.equal(stored.data.html,'<h1>Gamma</h1>');
    fail=true;await editor.fill('<h1>Delta</h1>');await page.keyboard.press('Control+s');await page.locator('#btn-retry-save').waitFor({state:'visible'});
    fail=false;await page.evaluate(/** Complete page.evaluate; dispatch event. */ ()=>window.dispatchEvent(new Event('online')));await page.waitForFunction(/** Complete page.waitForFunction; check document.get element by id.text content against Saved. */ ()=>document.getElementById('save-status').textContent==='Saved');assert.equal(stored.data.html,'<h1>Delta</h1>');
    fail=true;await editor.fill('<h1>Keep me</h1>');await page.locator('#btn-back').click();await page.locator('#btn-retry-save').waitFor({state:'visible'});assert.ok(page.url().includes('codebridge.html'));
    fail=false;hold=true;await page.locator('#btn-back').click();await until(/** Complete until; check pending.length against 1. */ ()=>pending.length===1);assert.ok(page.url().includes('codebridge.html'));assert.equal(requests.at(-1).data.html,'<h1>Keep me</h1>');
    assert.deepEqual(errors,[]);pending.shift()();await page.waitForURL('**/dashboard.html#codebridge');assert.equal(stored.data.html,'<h1>Keep me</h1>');
    console.log('Codebridge saves: serialized edits, latest title/code, truthful status, failed save retry, reconnect, unsaved guard and save-before-navigation passed');
  } finally { if(browser) await browser.close();await new Promise(/** Connect completion and rejection for the test codebridge save promise. */ resolve=>server.close(resolve)); }
})().catch(/** Handle a rejected test codebridge save operation. */ error=>{console.error(error);process.exitCode=1;});
