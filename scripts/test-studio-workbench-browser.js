'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium, firefox, webkit } = require('playwright');
const catalog = require('../js/studio-catalog');
const root = path.resolve(__dirname, '..');
const files = new Map(), assets = new Map(), kits = [], versions = new Map();
const initial = catalog.create('blank'); initial.pages[0].width = 600; initial.pages[0].height = 600;
initial.pages[0].blocks = ['a','b','c'].map(/** Build a result with id, type, layerName, text, x, y. */ (id, index) => ({ id, type: 'headline', layerName: id.toUpperCase(), text: ['Alpha','Beta','Gamma'][index], x: [40,170,340][index], y: 60, width: 90, height: 42, fontSize: 20, fontWeight: 400, fontFamily: 'Arial, sans-serif', lineHeight: 1.2, color: '#20211e', zIndex: index + 1 }));
if (process.env.STUDIO_STACK_ONLY) {
  initial.pages[0].width = 1200;
  const [heading, body, photo] = initial.pages[0].blocks;
  heading.width = 150;
  Object.assign(body, { type: 'body', y: 140 });
  Object.assign(photo, { type: 'image', y: 220, src: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg"/%3E' });
  initial.pages[0].blocks.push({ ...heading, id: 'off-edge', layerName: 'Off-edge label', x: 1180, y: 400, zIndex: 4 });
}
if (process.env.STUDIO_CANVAS_ACTIONS_ONLY) {
  initial.pages[0].blocks[1].locked = true;
  initial.pages[0].blocks[2].layerHidden = true;
  initial.pages.push({ ...initial.pages[0], id: 'other-page', name: 'Other page', blocks: [
    { ...initial.pages[0].blocks[0], id: 'other-layer' },
  ] });
}
if (process.env.STUDIO_COPY_STYLE_ONLY) {
  const [source, first, second] = initial.pages[0].blocks;
  Object.assign(source, { text: 'R19', fontFamily: 'Georgia, serif', fontSize: 30, fontWeight: 700, color: '#aa2244', letterSpacing: 2 });
  first.text = 'R29';
  second.text = 'R39';
  initial.pages[0].blocks.push({ ...second, id: 'd', layerName: 'Locked price', text: 'R49', y: 170, locked: true });
  initial.pages[0].blocks.push(...['e','f','g','h'].map((id, index) => ({
    id, type: 'shape', shapeKind: 'rect', layerName: 'Button ' + id, text: ['Buy now', 'Learn more', 'View offer', 'Locked'][index],
    x: 25 + 135 * index, y: 260, width: 75 + index * 10, height: 40 + index * 10,
    fill: index === 0 ? '#332288' : '#eeeeee', stroke: index === 0 ? '#221144' : '#777777',
    strokeWidth: index === 0 ? 3 : 1, borderRadius: index === 0 ? 12 : 3, zIndex: 10 + index,
    gradientFill: index === 0 ? { from: '#332288', to: '#8844aa', angle: 45 } : null, locked: index === 3,
  })));
}
if (process.env.STUDIO_LINKED_SHAPES_ONLY) {
  initial.pages.push({ ...initial.pages[0], id: 'story', name: 'Story', blocks: [] }, { ...initial.pages[0], id: 'flyer', name: 'Flyer', blocks: [] });
  initial.pages.forEach((page, index) => page.blocks.push({
    id: 'button-' + index, type: 'shape', shapeKind: 'rect', layerName: 'CTA', text: ['Shop now', 'Tap to shop', 'Visit us'][index],
    x: 75 + index * 30, y: 190, width: 140 + index * 25, height: 50, borderRadius: 10,
    fill: '#332288', gradientFill: { from: '#332288', to: '#8844aa', angle: 45 }, zIndex: 10,
  }));
}
if (process.env.STUDIO_LINKED_TYPOGRAPHY_ONLY) {
  const base = initial.pages[0];
  initial.pages = ['Feed', 'Story', 'Flyer'].map((name, index) => {
    const text = ['Save today', 'Shop this weekend', 'Visit our store'][index];
    return { ...base, id: 'type-page-' + index, name, blocks: [{
      ...base.blocks[0], id: 'copy-' + index, text, x: 40 + index * 15, width: 110, height: 42,
      textHeightMode: index === 1 ? 'auto' : 'fixed',
      inlineText: { source: text, runs: [{ start: 0, end: 4, weight: 700, color: '#aa2244' }] },
    }] };
  });
}
if (process.env.STUDIO_STORY_GUIDE_ONLY) {
  const story = initial.pages[0];
  Object.assign(story, { width: 1080, height: 1920, name: 'Story' });
  story.blocks = [
    { id: 'backdrop', type: 'shape', shapeKind: 'rect', x: 0, y: 0, width: 1080, height: 1920, fill: '#eeeeee', zIndex: 1 },
    { id: 'cta', type: 'shape', shapeKind: 'rect', layerName: 'CTA', text: 'Shop now', x: 320, y: 1300, width: 440, height: 100, fill: '#334488', zIndex: 2 },
  ];
}
if(process.env.STUDIO_TYPING_ONLY){
  for(let i=0;i<120;i++)initial.pages[0].blocks.push({...initial.pages[0].blocks[0],id:'extra-'+i,text:'Supporting copy '+i,y:220+i*45});
  for(let i=1;i<6;i++)initial.pages.push(JSON.parse(JSON.stringify({...initial.pages[0],id:'page-'+i})));
}
files.set('project', { id: 'project', name: 'Workbench test', kind: 'studio', data: initial, revision: 1 });
let sequence = 0, forceConflict = false;
const mediaRequests=[];const mediaSvg=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><rect width="600" height="800" fill="#d9c8ae"/><circle cx="300" cy="280" r="120" fill="#7b9180"/></svg>');
const copy = /** Copy value. Returns the parsed JSON value. */ value => JSON.parse(JSON.stringify(value));
const server = http.createServer(/** Complete http.createServer; run URL and res.setHeader. Accesses filesystem data and writes the HTTP response. */ async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*'); res.setHeader('Access-Control-Allow-Credentials', 'true'); res.setHeader('Access-Control-Allow-Headers', '*'); res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  const json = /** Compute json. Writes the HTTP response. */ value => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(value)); };
  const body = /** Compute body. Returns the value selected by the condition. */ async () => { let value = ''; for await (const chunk of req) value += chunk; return value ? JSON.parse(value) : {}; };
  if (req.method === 'OPTIONS') { res.end(); return; }
  if (url.pathname === '/studio/arrange' && req.method === 'POST') {
    const { propose } = require('../src/private/studio-arrange');
    json({ options: propose(await body()) }); return;
  }
  if(url.pathname==='/media/categories'){json({categories:[{id:'photos',label:'Photos'},{id:'icons',label:'Icons'},{id:'textures',label:'Textures'},{id:'backgrounds',label:'Backgrounds'},{id:'videos',label:'Videos'}]});return;}
  if(url.pathname==='/media/items'){mediaRequests.push(req.url);if(url.searchParams.get('q')==='fail'){res.statusCode=503;json({error:'Library is temporarily unavailable'});return;}const category=url.searchParams.get('category')||'photos';json({page:1,hasMore:false,items:[{id:'sample-'+category,name:category==='textures'?'Linen texture':'Reference artwork',category,width:600,height:800,credit:'More Library / Test artist',meta:{sourceUrl:'https://example.test/original',license:'cc0',licenseUrl:'https://creativecommons.org/publicdomain/zero/1.0/'},src:'/media/file/'+category+'/sample'}]});return;}
  if(url.pathname.startsWith('/media/file/')){mediaRequests.push(req.url);res.setHeader('Content-Type','image/svg+xml');res.end(mediaSvg);return;}
  if(url.pathname==='/assets'&&req.method==='GET'){json({assets:[...assets.entries()].filter(/** Compute starts with. */ ([,a])=>a.mime.startsWith('image/')).map(/** Build a result with id, name, url, mime_type. */ ([src,a])=>({id:src,name:a.name||'Uploaded image',url:'http://127.0.0.1:'+server.address().port+src,mime_type:a.mime}))});return;}
  if (assets.has(url.pathname)) { const asset = assets.get(url.pathname); res.setHeader('Content-Type', asset.mime); res.end(asset.bytes); return; }
  if(url.pathname==='/studio/templates'||url.pathname.startsWith('/studio/templates/')){const catalog=require('../js/studio-catalog');const rows=catalog.TEMPLATES.filter(/** Exclude t.id against blank. */ t=>t.id!=='blank').map(/** Build a result with id, slug, name, category, description, format. */ t=>({id:t.id,slug:t.id,name:t.label,category:t.category,description:t.desc,format:t.format,published:true,marketing_purpose:t.id==='product-campaign'?'product':t.id==='event-campaign'?'event':'social',document:catalog.create(t.id),images:{},text:{}}));if(process.env.STUDIO_SHELL_ONLY)rows.unshift(...require('../src/data/studio-art-pack').map(/** Build a result with id, slug, name, category, preview_url, document. */ t=>({id:t.slug,slug:t.slug,name:t.name,category:t.category,preview_url:t.preview_url,document:t.content.document,images:t.content.images,text:t.content.text})));if(url.pathname==='/studio/templates')json({templates:rows.map(/** Reuse item. */ ({document,...item})=>item)});else{const t=rows.find(/** Match t.id to decode uri component. */ t=>t.id===decodeURIComponent(url.pathname.split('/').pop()));if(!t){res.statusCode=404;json({error:'Template not published'});}else json({template:t});}return;}
  if (url.pathname === '/assets' && req.method === 'POST') {
    const chunks = []; for await (const chunk of req) chunks.push(chunk); const value = Buffer.concat(chunks), start = value.indexOf(Buffer.from('\r\n\r\n')) + 4;
    const boundary = /boundary=(.+)/.exec(req.headers['content-type'])[1], end = value.lastIndexOf(Buffer.from('\r\n--' + boundary));
    const header = value.subarray(0, start).toString(), mime = /Content-Type: ([^\r\n]+)/i.exec(header)?.[1] || 'application/octet-stream';
    const ext = /filename="([^"]+)"/.exec(header)?.[1].split('.').pop() || 'png'; const key = '/fixture-assets/' + (++sequence) + '.' + ext;
    assets.set(key, { mime, bytes: value.subarray(start, end), name:/filename="([^"]+)"/.exec(header)?.[1]||'Upload' }); json({ asset: { id: String(sequence), url: 'http://127.0.0.1:' + server.address().port + key } }); return;
  }
  if (url.pathname === '/library') {
    if (req.method === 'POST') { const value = await body(), item = { ...value, id: 'kit-' + (++sequence) }; kits.push(item); json({ item }); }
    else json({ items: kits }); return;
  }
  const match = url.pathname.match(/^\/files\/([^/]+)(?:\/versions(?:\/([^/]+))?)?$/);
  if (match) {
    const file = files.get(match[1]); if (!file) { res.statusCode = 404; json({ error: 'Missing fixture' }); return; }
    if (url.pathname.includes('/versions')) {
      const list = versions.get(file.id) || [];
      if (req.method === 'POST') { const input = await body(), version = { id: 'version-' + (++sequence), file_id: file.id, label: input.label, data: copy(file.data), created_at: new Date().toISOString() }; list.push(version); versions.set(file.id, list); json({ version }); }
      else if (match[2]) json({ version: list.find(/** Match version.id to match. */ version => version.id === match[2]) });
      else json({ versions: list.map(/** Reuse metadata. */ ({ data, ...metadata }) => metadata) }); return;
    }
    if (req.method === 'PUT') {
      const input = await body();
      if (process.env.STUDIO_PERFORMANCE_ONLY) await new Promise(resolve => setTimeout(resolve, 1200));
      if (forceConflict) { forceConflict = false; file.revision++; res.statusCode = 409; json({ error: 'Revision conflict', revision: file.revision }); return; }
      if (input.revision !== file.revision) { res.statusCode = 409; json({ error: 'Revision conflict', revision: file.revision }); return; }
      Object.assign(file, input); file.revision++;
    }
    json({ file: { ...file, updated_at: new Date().toISOString() }, revision: file.revision }); return;
  }
  if (url.pathname === '/files' && req.method === 'POST') { const file = { ...await body(), id: 'copy-' + (++sequence), revision: 1 }; files.set(file.id, file); json({ file }); return; }
  const filename = url.pathname.startsWith('/vendor/studio-onnx/1.22.0/') ? path.join(root,'node_modules/onnxruntime-web/dist',path.basename(url.pathname)) : path.resolve(root, '.' + decodeURIComponent(url.pathname));
  if (filename.startsWith(root + path.sep) && fs.existsSync(filename) && fs.statSync(filename).isFile()) { res.setHeader('Content-Type', ({ '.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.mjs':'application/javascript','.wasm':'application/wasm' })[path.extname(filename)] || 'application/octet-stream'); res.end(fs.readFileSync(filename)); return; }
  json({ user: { id: 'test-user', name: 'Feature Test', plan: 'pro' }, assets: [], files: [] });
});
(/** Initialize the test studio workbench browser module in its private scope. Accesses filesystem data. */ async () => {
  await new Promise(/** Connect completion and rejection for the test studio workbench browser promise. */ resolve => server.listen(0, '127.0.0.1', resolve)); const origin = 'http://127.0.0.1:' + server.address().port;
  if(process.env.STUDIO_MARKETING_ONLY){assets.set('/fixture-assets/brand.svg',{mime:'image/svg+xml',bytes:mediaSvg,name:'Brand logo'});assets.set('/fixture-assets/guide-font.ttf',{mime:'font/ttf',bytes:fs.readFileSync('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'),name:'Guided font'});kits.push({id:'guided-kit',kind:'studio-brand-kit',name:'Saved brand',payload:{brand:{name:'Saved brand',color:'#7253c9',font:'"StudioGuidedFixture", sans-serif',logo:origin+'/fixture-assets/brand.svg'},fonts:[{id:'guide-font',family:'StudioGuidedFixture',label:'Guided font',stack:'"StudioGuidedFixture", sans-serif',dataUrl:origin+'/fixture-assets/guide-font.ttf'}]}});}
  let browser;
  try {
    const engine=process.env.STUDIO_TEST_BROWSER||'chromium';browser = await ({chromium,firefox,webkit}[engine]).launch(engine==='chromium'?{headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),args:['--no-sandbox']}:{headless:true});
    const context = await browser.newContext(process.env.STUDIO_MOBILE?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}:{viewport:{width:1440,height:1000}});
    if(process.env.STUDIO_TRACE){fs.mkdirSync(path.dirname(process.env.STUDIO_TRACE),{recursive:true});await context.tracing.start({screenshots:true,snapshots:true,sources:true});}
    await context.addInitScript(/** Complete context.addInitScript; run localStorage.setItem. Updates browser storage. */ () => { try { localStorage.setItem('more_api_token', 'isolated-workbench-test'); } catch (_) {} });
    await context.route('**/*', /** Complete context.route; run URL and route.request.url. Performs a network request. */ async route => { const url = new URL(route.request().url()); if (url.hostname === 'localhost' && url.port === '3001') await route.continue({ url: origin + url.pathname + url.search }); else if (url.origin === origin || ['data:','blob:'].includes(url.protocol)) await route.continue(); else await route.abort(); });
    const page = await context.newPage(); page.setDefaultTimeout(15000); const errors = []; page.on('pageerror', /** Handle pageerror for page. */ error => errors.push(error.message));
    if (process.env.STUDIO_PERFORMANCE_ONLY) {
      const png = await page.evaluate(() => {
        const canvas = document.createElement('canvas'); canvas.width = canvas.height = 4096;
        const ctx = canvas.getContext('2d'), gradient = ctx.createLinearGradient(0, 0, 4096, 4096);
        gradient.addColorStop(0, '#c9b9aa'); gradient.addColorStop(1, '#495c52');
        ctx.fillStyle = gradient; ctx.fillRect(0, 0, 4096, 4096); return canvas.toDataURL();
      });
      assets.set('/fixture-assets/benchmark.png', { mime: 'image/png', bytes: Buffer.from(png.split(',')[1], 'base64') });
      files.get('project').data.pages = Array.from({ length: 20 }, (_, i) => ({
        id: 'bench-' + i, name: 'Campaign ' + (i + 1), width: 1080, height: 1080, background: '#fff',
        blocks: Array.from({ length: 200 }, (_, j) => {
          const type = j % 10 === 0 ? 'image' : j % 3 === 0 ? 'headline' : 'shape';
          const text = 'Layer ' + j;
          return {
            id: 'bench-' + i + '-' + j, type, shapeKind: 'rect', text,
            x: 20 + j % 10 * 100, y: 20 + Math.floor(j / 10) * 50, width: 80, height: 40,
            fontSize: 12, fontFamily: 'Arial, sans-serif', color: '#222222', fill: '#e7e2da', zIndex: j + 1,
            ...(type === 'headline' ? { inlineText: { source: text, runs: [{ start: 0, end: 5, weight: 700, color: '#aa2244' }] } } : {}),
            ...(type === 'image' ? { src: origin + '/fixture-assets/benchmark.png', sourceWidth: 4096, sourceHeight: 4096,
              ...(j % 20 === 0 ? { layerMask: { width: 80, height: 40, baseHidden: false, strokes: [{ polygon: true, reveal: false, points: [[0,0],[.2,0],[0,.2]] }], revision: 1 } } : {}),
            } : {}),
          };
        }),
      }));
      const layers = page.locator('#page-stage .block[data-id]');
      const opened = Date.now();
      await page.goto(origin + '/studio.html#file=project');
      await layers.first().waitFor();
      await page.waitForFunction(() => document.querySelectorAll('#page-list > button').length === 20);
      const loadMs = Date.now() - opened;
      const results = await page.evaluate(async design => {
        const timings = {};
        for (const [name, run] of [
          ['layerResolutionMs', () => design.pages.forEach(page => StudioLayers.effectiveBlocks(page.blocks))],
          ['productionChecksMs', () => StudioFeatures.productionChecks(design)],
          ['pageSwitchMs', index => document.querySelector('#page-list [data-page="bench-' + (index % 2 ? 0 : 1) + '"]').click()],
        ]) {
          const times = [];
          for (let i = 0; i < 5; i++) {
            await new Promise(requestAnimationFrame);
            const start = performance.now();
            run(i);
            times.push(performance.now() - start);
          }
          timings[name] = Number(times.sort((a, b) => a - b)[2].toFixed(1));
        }
        return timings;
      }, files.get('project').data);
      const target = page.locator('#page-stage [data-id="bench-1-1"]');
      await target.click();
      const saving = page.waitForRequest(request => request.method() === 'PUT' && request.url().endsWith('/files/project'));
      await page.locator('#page-stage').focus();
      await page.keyboard.press('ArrowRight');
      await saving;
      const box = await target.boundingBox();
      const x = box.x + box.width / 2, y = box.y + box.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      const moving = Date.now();
      await page.mouse.move(x + 42, y + 28, { steps: 8 });
      await page.mouse.up();
      const dragMs = Date.now() - moving;
      await page.waitForFunction(() => document.getElementById('save-status').textContent === 'Saved');
      assert.ok(loadMs < 12000, 'large project opens within the smoke-test budget');
      assert.ok(results.pageSwitchMs < 1000, 'page switching stays within the smoke-test budget');
      assert.ok(dragMs < 3000, 'dragging remains responsive while a save is pending');
      assert.equal(files.get('project').data.pages.length, 20);
      assert.ok(files.get('project').data.pages[1].blocks[1].y > 20, 'drag during an earlier save survives the next save');
      await page.waitForFunction(() => document.querySelectorAll('#page-list > button > .preview-inner').length === 20);
      const thumbnail = await page.locator('#page-list [data-page="bench-19"] .preview-inner').elementHandle();
      await page.locator('#page-stage').focus();
      await page.keyboard.press('ArrowRight');
      assert.equal(await thumbnail.evaluate(node => node.isConnected), true, 'editing one page keeps unrelated previews');
      await page.waitForFunction(() => document.getElementById('save-status').textContent === 'Saved');

      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ loadMs, ...results, dragMs }));
      return;
    }
    await page.goto(origin + '/studio.html#file=project'); await page.locator('#page-stage .block[data-id]').first().waitFor();
    const waitSaved = /** Compute wait saved. Returns the result of page.waitForFunction. */ () => page.waitForFunction(/** Complete page.waitForFunction; check document.get element by id.text content against Saved. */ () => document.getElementById('save-status').textContent === 'Saved');
    const selectLayer = /** Select layer. */ async (id, additive) => { await page.locator('[data-tab="layers"]').click(); await page.locator('#layer-list [data-id="' + id + '"] .layer-label').click(additive ? { modifiers:['Control'] } : {}); };
    const x = /** Compute x. Returns the result of page.locator.evaluate. */ id => page.locator('#page-stage [data-id="' + id + '"]').evaluate(/** Complete page.locator.evaluate; parse float. */ node => parseFloat(node.style.left));
    if (process.env.STUDIO_STACK_ONLY) {
      await selectLayer('a');
      await selectLayer('b', true);
      await selectLayer('c', true);
      await page.getByRole('button', { name: 'Stack vertically' }).click();
      await waitSaved();
      const stage = page.locator('#page-stage');
      const geometry = () => stage.locator('.block[data-id]').evaluateAll(nodes =>
        Object.fromEntries(nodes.map(node => [node.dataset.id, {
          y: parseFloat(node.style.top), height: parseFloat(node.style.height),
        }])));
      const initialGeometry = await geometry();
      const handle = stage.locator('.studio-stack-gap');
      assert.equal(await handle.innerText(), '24 px');
      const box = await handle.boundingBox();
      const scale = await stage.locator('[data-id="a"]').evaluate(node =>
        node.getBoundingClientRect().height / parseFloat(node.style.height));
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 16 * scale);
      await handle.dispatchEvent('pointercancel');
      await page.mouse.up();
      assert.deepEqual(await geometry(), initialGeometry);
      assert.equal(await handle.innerText(), '24 px');
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 16 * scale, { steps: 5 });
      assert.equal(await handle.innerText(), '40 px');
      await page.mouse.up();
      const before = await geometry();
      assert.equal(before.b.y - before.a.y - before.a.height, 40);
      assert.equal(before.c.y - before.b.y - before.b.height, 40);
      await page.locator('#btn-undo').click();
      assert.deepEqual(await geometry(), initialGeometry);
      await page.locator('#btn-redo').click();
      assert.deepEqual(await geometry(), before);
      const exactGap = page.getByRole('spinbutton', { name: 'Stack gap (px)' });
      await exactGap.fill('32');
      await exactGap.press('Tab');
      assert.equal(await handle.innerText(), '32 px');
      await page.locator('#btn-undo').click();
      assert.deepEqual(await geometry(), before);
      await selectLayer('a');
      const field = page.locator('#prop-text');
      const headline = 'Alpha grows into a much longer headline and wraps over several lines';
      await field.fill(headline);
      await page.waitForFunction(y => parseFloat(document.querySelector('#page-stage [data-id="b"]').style.top) > y, before.b.y);
      assert(await field.evaluate(node => node === document.activeElement));
      const after = await geometry();
      assert.equal(after.b.y - after.a.y - after.a.height, 40);
      assert.equal(after.c.y - after.b.y - after.b.height, 40);
      await waitSaved();
      await page.locator('#btn-undo').click();
      assert.deepEqual(await geometry(), before);
      assert.equal(await field.inputValue(), 'Alpha');
      await page.locator('#btn-redo').click();
      assert.deepEqual(await geometry(), after);
      await waitSaved();
      await page.reload();
      await stage.locator('[data-id="a"]').waitFor();
      assert.deepEqual(await geometry(), after);
      const original = structuredClone(files.get('project').data.pages[0]);
      await page.locator('[data-tab="resize"]').click();
      await page.locator('#studio-adapt-story').click();
      const adaptation = page.getByRole('dialog', { name: 'Preview adapted artboard' });
      await adaptation.locator('[data-adapted] .block').first().waitFor();
      assert.match(await adaptation.innerText(), /1080 × 1920/);
      assert.match(await adaptation.innerText(), /Off-edge label: extends beyond the artboard/);
      const warning = adaptation.getByRole('button', { name: /Off-edge label: extends beyond/ });
      await warning.focus();
      await warning.press('Enter');
      assert.equal(await warning.getAttribute('aria-pressed'), 'true');
      assert.equal(await adaptation.locator('[data-adapted] .studio-adapt-highlight').getAttribute('data-id'), 'off-edge');
      assert.equal(await adaptation.locator('[data-original] .studio-adapt-highlight').count(), 0);
      await warning.click();
      assert.equal(await adaptation.locator('.studio-adapt-highlight').count(), 0);
      assert.equal(files.get('project').data.pages.length, 1);
      await adaptation.getByRole('button', { name: 'Create adapted copy' }).click();
      await waitSaved();
      const [preserved, story] = files.get('project').data.pages;
      const artboardContent = artboard => [artboard.id, artboard.width, artboard.height, artboard.blocks.map(({ id, x, y, width, height, text }) => ({ id, x, y, width, height, text }))];
      assert.deepEqual(artboardContent(preserved), artboardContent(original));
      assert.equal(story.width, 1080);
      assert.equal(story.height, 1920);
      const heading = story.blocks.find(layer => layer.type === 'headline');
      const body = story.blocks.find(layer => layer.type === 'body');
      const photo = story.blocks.find(layer => layer.type === 'image');
      assert(Math.abs(photo.width / photo.height - 90 / 42) < 1e-9);
      assert.equal(body.y - heading.y - heading.height, 40);
      assert.equal(photo.y - body.y - body.height, 40);
      await selectLayer(heading.id);
      await page.locator('#prop-text').fill(headline.repeat(3));
      await waitSaved();
      const edited = files.get('project').data.pages[1];
      assert(edited.blocks.find(layer => layer.id === body.id).y > body.y);
      await page.locator('#btn-undo').click();
      await page.locator('#btn-undo').click();
      await waitSaved();
      assert.equal(files.get('project').data.pages.length, 1);
      assert.deepEqual(errors, []);
      console.log('Studio vertical stack: drag and exact gap, live text reflow, focus, undo/redo and reopen passed');
      return;
    }
    if (process.env.STUDIO_ARRANGE_ONLY) {
      await selectLayer('a');
      await selectLayer('b', true);
      await selectLayer('c', true);
      const stage = page.locator('#page-stage');
      const positions = () => stage.locator('.block[data-id]').evaluateAll(nodes =>
        nodes.map(node => [node.dataset.id, node.style.left, node.style.top, node.style.width]));
      const before = await positions();
      const originalFile = structuredClone(files.get('project').data.pages[0].blocks);
      const arrange = page.getByRole('button', { name: 'Arrange', exact: true });
      await arrange.click();
      const modal = page.getByRole('dialog', { name: 'Arrange layers' });
      await modal.getByRole('button', { name: 'Vertical' }).click();
      assert.deepEqual(await positions(), before, 'preview leaves the canvas unchanged');
      await modal.getByText('Keep layers in place').click();
      await modal.getByLabel('C', { exact: true }).check();
      const gap = modal.getByRole('slider');
      await gap.fill('30');
      await modal.getByRole('button', { name: 'Vertical' }).click();
      assert.equal(await modal.locator('[data-preview] [data-id="c"]').evaluate(node => node.style.left), before[2][1]);
      await modal.getByRole('button', { name: 'Apply layout' }).click();
      const after = await positions();
      assert.notDeepEqual(after, before);
      assert.deepEqual(after[2], before[2]);
      assert.equal(parseFloat(after[1][2]) - parseFloat(after[0][2]), 72);
      await waitSaved();
      await page.locator('#btn-undo').click();
      assert.deepEqual(await positions(), before);
      await page.locator('#btn-redo').click();
      assert.deepEqual(await positions(), after);
      await waitSaved();
      await page.reload();
      await stage.locator('[data-id="a"]').waitFor();
      assert.deepEqual(await positions(), after);
      await selectLayer('a');
      await selectLayer('b', true);
      await arrange.click();
      await modal.getByRole('button', { name: 'Horizontal' }).click();
      await modal.getByRole('button', { name: 'Save as artboard' }).click();
      await waitSaved();
      const pages = files.get('project').data.pages;
      assert.equal(pages.length, 2);
      assert.equal(pages[0].blocks[0].x, parseFloat(after[0][1]));
      assert.equal(pages[1].blocks[0].text, originalFile[0].text);
      assert.notEqual(pages[1].blocks[0].id, originalFile[0].id);
      assert.deepEqual(errors, []);
      console.log('Studio Arrange: preview, pinned layer, spacing, editable frames, undo/redo, persistence and artboard copy passed');
      return;
    }
    if (process.env.STUDIO_CANVAS_ACTIONS_ONLY) {
      const stage = page.locator('#page-stage');
      const menu = page.getByRole('menu', { name: 'Canvas actions' });
      const activeIds = () => stage.locator('.block.selected').evaluateAll(nodes => nodes.map(node => node.dataset.id));
      const blank = () => stage.click({ button: 'right', position: { x: 250, y: 250 } });
      const layer = stage.locator('[data-id="a"]');
      await layer.click();
      await page.keyboard.press('Control+a');
      assert.deepEqual(await activeIds(), ['a']);
      assert.equal(await page.evaluate(() => window.getSelection().toString()), '');
      await page.keyboard.press('Meta+a');
      assert.deepEqual(await activeIds(), ['a']);
      await layer.dblclick();
      const inline = stage.locator('[contenteditable="true"]');
      await inline.waitFor();
      const floating = page.getByRole('group', { name: 'Format selected text' });
      assert.equal(await floating.isVisible(), false);
      await page.keyboard.press('Control+a');
      assert.equal(await page.evaluate(() => window.getSelection().toString()), 'Alpha');
      await floating.waitFor();
      await page.keyboard.press('ArrowRight');
      await floating.waitFor({ state: 'hidden' });
      await inline.evaluate(editor => {
        const range = document.createRange();
        range.setStart(editor.firstChild, 0);
        range.setEnd(editor.firstChild, 2);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      });
      await floating.getByRole('button', { name: 'Bold selected text' }).click();
      await floating.getByRole('button', { name: 'Italicize selected text' }).click();
      await page.keyboard.press('Control+Enter');
      await floating.waitFor({ state: 'detached' });
      await waitSaved();
      const [run] = files.get('project').data.pages[0].blocks[0].inlineText.runs;
      assert.deepEqual({ start: run.start, end: run.end, weight: run.weight, style: run.style },
        { start: 0, end: 2, weight: 700, style: 'italic' });
      await page.reload();
      await layer.locator('span[style*="font-style:italic"]').filter({ hasText: 'Al' }).waitFor();

      await layer.click({ button: 'right' });
      await menu.getByRole('menuitem', { name: 'Copy', exact: true }).click();
      await blank();
      await menu.getByRole('menuitem', { name: 'Paste', exact: true }).click();
      assert.equal(await stage.locator('.block[data-id]').count(), 3);
      await page.keyboard.press('Shift+F10');
      await menu.getByRole('menuitem', { name: 'Duplicate' }).waitFor();
      await page.keyboard.press('End');
      assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Delete');
      await page.keyboard.press('Escape');
      assert.equal(await menu.isVisible(), false);
      assert.equal(await stage.evaluate(node => node === document.activeElement), true);

      await page.locator('#page-list [data-page="other-page"]').click();
      await blank();
      await menu.getByRole('menuitem', { name: 'Add shape' }).click();
      await page.keyboard.press('Control+a');
      const otherIds = await activeIds();
      assert.equal(otherIds.length, 2);
      assert.ok(otherIds.includes('other-layer'));
      assert.ok(!otherIds.includes('a'));
      assert.deepEqual(errors, []);
      console.log('Studio canvas actions: active-page selection, inline text, right-click actions, and keyboard menu passed');
      return;
    }
    if (process.env.STUDIO_COPY_STYLE_ONLY) {
      const blocks = () => files.get('project').data.pages[0].blocks;
      const before = copy(blocks());
      const copyStyle = page.getByRole('button', { name: 'Copy style', exact: true });
      const applyStyle = page.getByRole('button', { name: 'Apply style', exact: true });
      await selectLayer('a');
      assert.equal(await applyStyle.isEnabled(), false);
      await copyStyle.click();
      await page.getByText('Style copied. Select text layers and choose Apply style.').waitFor();
      await selectLayer('b');
      await selectLayer('c', true);
      await selectLayer('d', true);
      await applyStyle.click();
      await page.getByText('Style applied to 2 layers.').waitFor();
      await waitSaved();
      for (const index of [1, 2]) {
        for (const key of ['text','x','y','width','height']) assert.equal(blocks()[index][key], before[index][key], key);
        for (const key of ['fontFamily','fontSize','fontWeight','color','letterSpacing']) assert.equal(blocks()[index][key], before[0][key], key);
      }
      assert.equal(blocks()[3].color, before[3].color, 'locked prices keep their style');
      await page.locator('#btn-undo').click();
      await waitSaved();
      assert.equal(blocks()[1].fontSize, before[1].fontSize);
      assert.equal(blocks()[2].color, before[2].color);
      await page.locator('#btn-redo').click();
      await waitSaved();
      await page.reload();
      await page.locator('#page-stage [data-id="b"]').waitFor();
      assert.equal(await page.locator('#page-stage [data-id="b"]').evaluate(layer => layer.style.color), 'rgb(170, 34, 68)');
      assert.deepEqual(errors, []);
      console.log('Copy style: two prices updated, text and coordinates preserved, locked layer skipped, undo/redo and reopen passed');
      const shape = id => blocks().find(block => block.id === id);
      const initialShapes = ['e','f','g','h'].map(id => copy(shape(id)));
      await selectLayer('e');
      await copyStyle.click();
      await selectLayer('a');
      assert.equal(await applyStyle.isEnabled(), false, 'a shape style cannot be applied to text');
      await selectLayer('f');
      await selectLayer('g', true);
      await selectLayer('h', true);
      await applyStyle.click();
      await page.getByText('Style applied to 2 layers.').waitFor();
      await waitSaved();
      for (const index of [1, 2]) {
        const target = shape(initialShapes[index].id);
        for (const key of ['text','x','y','width','height','shapeKind']) assert.equal(target[key], initialShapes[index][key], key);
        for (const key of ['fill','gradientFill','stroke','strokeWidth','borderRadius']) assert.deepEqual(target[key], initialShapes[0][key], key);
      }
      assert.deepEqual(shape('h'), initialShapes[3], 'the locked shape stays unchanged');
      await page.locator('#btn-undo').click();
      await waitSaved();
      for (const index of [1, 2]) assert.deepEqual(shape(initialShapes[index].id), initialShapes[index]);
      await page.locator('#btn-redo').click();
      await waitSaved();
      await page.reload();
      const buttonShape = page.locator('#page-stage [data-id="f"] .shape-svg rect');
      await buttonShape.waitFor();
      assert.equal(await buttonShape.getAttribute('rx'), '12');
      assert.match(await buttonShape.getAttribute('fill'), /^url\(#sg_/);
      assert.deepEqual(errors, []);
      console.log('Copy shape style: gradient, outline, corners, size and labels, locked layer, undo/redo and reopen passed');

      return;
    }
    if (process.env.STUDIO_LINKED_TYPOGRAPHY_ONLY) {
      const headlines = () => files.get('project').data.pages.map(entry => entry.blocks[0]);
      const initialHeadlines = copy(headlines());
      const settings = page.locator('[data-linked-text-styles]');
      async function pickHeadline(index) {
        await page.locator('#page-list button').nth(index).click();
        await selectLayer('copy-' + index);
        await settings.evaluate(section => { section.open = true; });
      }
      await pickHeadline(0);
      await settings.getByRole('button', { name: 'Create style' }).click();
      const dialog = page.getByRole('dialog', { name: 'Name the typography style' });
      await dialog.getByRole('textbox').fill('Promo headline');
      await dialog.getByRole('button', { name: 'Create style' }).click();
      await waitSaved();
      const id = headlines()[0].typographyStyleId;
      assert.ok(id);
      for (const index of [1, 2]) {
        await pickHeadline(index);
        await settings.getByLabel('Typography style').selectOption(id);
        await settings.getByRole('button', { name: 'Link style' }).click();
        await waitSaved();
      }
      const heights = headlines().map(layer => layer.height);
      await page.getByRole('spinbutton', { name: 'Font size', exact: true }).fill('42');
      await page.getByRole('spinbutton', { name: 'Font size', exact: true }).dispatchEvent('change');
      await waitSaved();
      assert.deepEqual(headlines().map(layer => layer.fontSize), [42, 42, 42]);
      assert.ok(headlines()[1].height > heights[1]);
      assert.equal(headlines()[2].height, heights[2]);
      await page.getByText('Text clipped', { exact: true }).waitFor();
      headlines().forEach((layer, index) => {
        for (const key of ['text','x','y','width','inlineText']) assert.deepEqual(layer[key], initialHeadlines[index][key]);
      });
      await page.locator('#btn-undo').click();
      await waitSaved();
      assert.deepEqual(headlines().map(layer => layer.fontSize), [20, 20, 20]);
      assert.deepEqual(headlines().map(layer => layer.height), heights);
      await settings.getByRole('button', { name: 'Unlink style' }).click();
      await waitSaved();
      await pickHeadline(0);
      await page.getByRole('spinbutton', { name: 'Font size', exact: true }).fill('34');
      await page.getByRole('spinbutton', { name: 'Font size', exact: true }).dispatchEvent('change');
      await waitSaved();
      assert.deepEqual(headlines().map(layer => layer.fontSize), [34, 34, 20]);
      await page.reload();
      await pickHeadline(1);
      assert.equal(await settings.getByLabel('Typography style').inputValue(), id);
      assert.deepEqual(errors, []);
      console.log('Linked typography: three formats, preserved copy and character styles, auto height, fixed height warning, undo, unlink and reopen passed');
      await page.getByRole('button', { name: 'Styles', exact: true }).click();
      const styles = page.locator('[data-panel="styles"]');
      await styles.getByLabel('Project style').selectOption({ label: 'Promo headline' });
      await styles.getByLabel('Font size').fill('48');
      await styles.getByRole('button', { name: 'Save style' }).click();
      await waitSaved();
      assert.deepEqual(headlines().map(layer => layer.fontSize), [48, 48, 20]);
      assert.ok(headlines()[1].height >= 48);
      await page.locator('#btn-undo').click();
      await waitSaved();
      assert.deepEqual(headlines().map(layer => layer.fontSize), [34, 34, 20]);
      assert.deepEqual(errors, []);
      console.log('Styles panel: direct typography edit, auto-height and undo passed');

      return;
    }
    if (process.env.STUDIO_LINKED_SHAPES_ONLY) {
      const buttons = () => files.get('project').data.pages.map((entry, index) => entry.blocks.find(layer => layer.id === 'button-' + index));
      const before = copy(buttons());
      const settings = page.locator('[data-linked-shape-styles]');
      async function selectButton(index) {
        if (index) await page.locator('#page-list button').nth(index).click();
        await selectLayer('button-' + index);
        await settings.evaluate(section => { section.open = true; });
      }
      await selectButton(0);
      await settings.getByRole('button', { name: 'Create style' }).click();
      const nameDialog = page.getByRole('dialog', { name: 'Name the shape style' });
      await nameDialog.getByRole('textbox').fill('Primary CTA');
      await nameDialog.getByRole('button', { name: 'Create style' }).click();
      await waitSaved();
      const id = buttons()[0].shapeStyleId;
      assert.ok(id);
      for (const index of [1, 2]) {
        await selectButton(index);
        await settings.getByLabel('Shape style').selectOption(id);
        await settings.getByRole('button', { name: 'Link style' }).click();
        await waitSaved();
      }
      const gradient = page.locator('#props [data-gradient-angle]');
      await gradient.evaluate(input => { input.closest('details').open = true; });
      await gradient.fill('90');
      await gradient.dispatchEvent('change');
      await waitSaved();
      assert.deepEqual(buttons().map(button => button.gradientFill.angle), [90, 90, 90]);
      assert.deepEqual(buttons().map(({ text, x, y, width, height }) => ({ text, x, y, width, height })),
        before.map(({ text, x, y, width, height }) => ({ text, x, y, width, height })));
      await page.locator('#btn-undo').click();
      await waitSaved();
      assert.deepEqual(buttons().map(button => button.gradientFill.angle), [45, 45, 45]);
      await settings.getByRole('button', { name: 'Unlink style' }).click();
      await waitSaved();
      assert.equal(buttons()[2].shapeStyleId, undefined);
      assert.equal(buttons()[2].gradientFill.angle, 45);
      await selectButton(1);
      await gradient.evaluate(input => { input.closest('details').open = true; });
      await gradient.fill('180');
      await gradient.dispatchEvent('change');
      await waitSaved();
      assert.deepEqual(buttons().map(button => button.gradientFill.angle), [180, 180, 45]);
      await page.reload();
      await selectButton(1);
      assert.equal(await settings.getByLabel('Shape style').inputValue(), id);
      assert.deepEqual(errors, []);
      console.log('Linked shape styles: three pages, shared gradient, independent geometry, one-step undo, unlink and reopen passed');
      await page.getByRole('button', { name: 'Styles', exact: true }).click();
      const styles = page.locator('[data-panel="styles"]');
      await styles.getByText('Used by 2 layers', { exact: true }).waitFor();
      await styles.getByLabel('Project style').selectOption({ label: 'Primary CTA' });
      await styles.getByLabel('Gradient angle').fill('225');
      assert.match(await styles.getByLabel('Style preview').evaluate(node => node.style.background), /225deg/);
      await styles.getByRole('button', { name: 'Save style' }).click();
      await waitSaved();
      assert.deepEqual(buttons().map(button => button.gradientFill.angle), [225, 225, 45]);
      await styles.getByRole('button', { name: 'Story · CTA' }).click();
      assert.equal(await page.locator('#page-stage .selected[data-id="button-1"]').count(), 1);
      await page.locator('#btn-undo').click();
      await waitSaved();
      assert.deepEqual(buttons().map(button => button.gradientFill.angle), [180, 180, 45]);
      assert.deepEqual(errors, []);
      console.log('Styles panel: usage count, live gradient preview, direct edit, jump to layer and one-step undo passed');

      return;
    }
    if (process.env.STUDIO_STORY_GUIDE_ONLY) {
      const model = () => files.get('project').data;
      const cta = page.locator('#page-stage [data-id="cta"]');
      await page.getByRole('button', { name: 'Resize', exact: true }).click();
      const guideToggle = page.getByRole('checkbox', { name: 'Story safe zone' });
      await guideToggle.check();
      await waitSaved();
      const guide = page.locator('#page-stage .studio-story-guide');
      await guide.waitFor();
      assert.equal(await page.locator('#page-stage [data-story-unsafe]').count(), 0, 'a full bleed backdrop stays exempt');
      const stage = await page.locator('#page-stage').boundingBox();
      const move = async (distance, expected) => {
        const box = await cta.boundingBox();
        const x = box.x + box.width / 2, y = box.y + box.height / 2;
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x, y + distance * stage.width / 1080, { steps: 5 });
        await guide.getByText(expected, { exact: true }).waitFor();
        await page.mouse.up();
        await waitSaved();
      };
      await move(290, '1 layer overlaps a Story interface area');
      assert.equal(await cta.getAttribute('data-story-unsafe'), '');
      const findings = await page.evaluate(doc => StudioFeatures.productionChecks(doc), model());
      assert.deepEqual(findings.filter(issue => issue.code === 'story-safe-zone').map(issue => issue.block), ['cta']);
      await move(-290, 'Story safe zone');
      assert.equal(await cta.getAttribute('data-story-unsafe'), null);
      const serverHtml = require('../src/lib/studioExport').buildDocumentHtml(model(), 'Story');
      const browserHtml = await page.evaluate(doc => StudioExport.buildDocumentHtml(doc, 'Story'), model());
      for (const html of [serverHtml, browserHtml]) assert.doesNotMatch(html, /studio-story-guide|data-story-unsafe|Story interface area/);
      await page.reload();
      await guide.waitFor();
      assert.deepEqual(errors, []);
      console.log('Story safe zone: live drag warning and clear, background exemption, export isolation and reopen passed');
      return;
    }
    if(process.env.STUDIO_ALT_DRAG_ONLY){
      const project=()=>files.get('project').data;
      const dragTarget=()=>page.locator('#page-stage .block[data-id="a"]');
      const startCopy=async(dx=70,dy=45)=>{
        const box=await dragTarget().boundingBox();await page.keyboard.down('Alt');
        await page.mouse.move(box.x+box.width*.5,box.y+box.height*.5);await page.mouse.down();
        await page.mouse.move(box.x+box.width*.5+dx,box.y+box.height*.5+dy,{steps:5});
      };
      await selectLayer('a');
      const initialX=page.locator('[data-prop="x"]');await initialX.evaluate(node=>{node.closest('details').open=true;});await initialX.fill('40');await initialX.dispatchEvent('change');await waitSaved();
      const baseline=JSON.stringify(project()), original=copy(project().pages[0].blocks.find(b=>b.id==='a'));
      const box=await dragTarget().boundingBox();await page.keyboard.down('Alt');
      await page.mouse.click(box.x+box.width*.5,box.y+box.height*.5);await page.keyboard.up('Alt');
      assert.equal(await page.locator('#page-stage .block').count(),3,'Alt click does not duplicate');
      await startCopy();await page.mouse.up();await page.keyboard.up('Alt');await waitSaved();
      assert.equal(project().pages[0].blocks.length,4);assert.deepEqual(project().pages[0].blocks.find(b=>b.id==='a'),original);
      let cloned=project().pages[0].blocks.find(b=>!['a','b','c'].includes(b.id));
      assert.ok(cloned.x>original.x && cloned.y>original.y);assert.equal(cloned.text,original.text);
      await page.locator('#btn-undo').click();await waitSaved();assert.equal(JSON.stringify(project()),baseline,'one undo removes the entire copy gesture');
      await page.locator('#btn-redo').click();await waitSaved();assert.equal(project().pages[0].blocks.length,4);
      await page.locator('#btn-undo').click();await waitSaved();
      await selectLayer('a');await startCopy();
      assert.equal(await page.locator('#page-stage .block').count(),4,'copy previews after the drag threshold');
      await page.locator('#page-stage').dispatchEvent('keydown',{key:'s',ctrlKey:true,bubbles:true});
      await page.waitForTimeout(1100);assert.equal(JSON.stringify(project()),baseline,'unfinished copies cannot be saved');
      await page.keyboard.press('Escape');await page.mouse.up();await page.keyboard.up('Alt');
      assert.equal(await page.locator('#page-stage .block').count(),3);assert.equal(JSON.stringify(project()),baseline,'Escape cancels copy placement without changing originals');
      await startCopy();await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.mouse.up();await page.keyboard.up('Alt');
      assert.equal(await page.locator('#page-stage .block').count(),3,'losing window focus cancels the copy');
      await selectLayer('a');await selectLayer('b',true);await selectLayer('c',true);await page.locator('#btn-layer-group').click();await waitSaved();
      const group=project().pages[0].blocks.find(b=>b.type==='group');
      await page.locator('#layer-list [data-id="b"] [data-layer="visible"]').click();await waitSaved();
      await page.locator('#layer-list [data-id="c"] .layer-label').click();await page.locator('#tool-lock').click();await waitSaved();
      const beforeGroup=copy(project()),groupOriginal=beforeGroup.pages[0].blocks.find(b=>b.id===group.id);
      await selectLayer(group.id);
      const groupChild=page.locator('#page-stage .block[data-id="a"]');const gb=await groupChild.boundingBox();
      await page.keyboard.down('Alt');await page.mouse.move(gb.x+gb.width/2,gb.y+gb.height/2);await page.mouse.down();
      await page.mouse.move(gb.x+gb.width/2+55,gb.y+gb.height/2+60,{steps:5});await page.mouse.up();await page.keyboard.up('Alt');await waitSaved();
      const originals=new Set(beforeGroup.pages[0].blocks.map(b=>b.id)),newBlocks=project().pages[0].blocks.filter(b=>!originals.has(b.id));
      assert.equal(newBlocks.length,4,'a selected group copies as one subtree when dragged through an unlocked child');
      const newGroup=newBlocks.find(b=>b.type==='group'),dx=newGroup.x-groupOriginal.x,dy=newGroup.y-groupOriginal.y;
      for(const child of newBlocks.filter(b=>b.type!=='group')){
        const source=beforeGroup.pages[0].blocks.find(b=>b.text===child.text);
        assert.equal(child.parentId,newGroup.id);assert.equal(child.x-source.x,dx);assert.equal(child.y-source.y,dy);
        assert.equal(child.locked,source.locked);assert.equal(child.layerHidden,source.layerHidden);
      }
      for(const source of beforeGroup.pages[0].blocks)assert.deepEqual(project().pages[0].blocks.find(b=>b.id===source.id),source,'copying a group preserves original layers');
      await page.locator('#btn-undo').click();await waitSaved();assert.deepEqual(project(),beforeGroup);
      const clipDoc=copy(project());clipDoc.pages[0].blocks=[
        {id:'clip-frame',type:'shape',shapeKind:'rect',x:80,y:150,width:140,height:140,fill:'transparent',zIndex:1},
        {id:'clip-photo',type:'image',x:80,y:150,width:140,height:140,src:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="red"/></svg>'),sourceWidth:100,sourceHeight:100,objectFit:'contain',clipTo:'clip-frame',zIndex:2,
          layerMask:{width:140,height:140,strokes:[{polygon:true,reveal:false,points:[[0,0],[.2,0],[.2,1],[0,1]]}],feather:0},creativeEffects:{shadow:true,x:4,y:6,softness:8,color:'#00000066'}}
      ];
      files.get('project').data=clipDoc;files.get('project').revision++;
      await page.reload();await page.locator('#page-stage .block[data-id="clip-photo"]').waitFor();
      await selectLayer('clip-photo');
      const clipX=page.locator('[data-prop="x"]');await clipX.evaluate(node=>{node.closest('details').open=true;});await clipX.fill('80');await clipX.dispatchEvent('change');await waitSaved();
      const clipOriginal=copy(project());
      await selectLayer('clip-frame');await selectLayer('clip-photo',true);
      const clipBox=await page.locator('#page-stage .block[data-id="clip-photo"]').boundingBox();
      await page.keyboard.down('Alt');await page.mouse.move(clipBox.x+clipBox.width*.65,clipBox.y+clipBox.height*.5);await page.mouse.down();
      await page.mouse.move(clipBox.x+clipBox.width*.65+80,clipBox.y+clipBox.height*.5+60,{steps:5});await page.mouse.up();await page.keyboard.up('Alt');await waitSaved();
      const clipCopies=project().pages[0].blocks.filter(b=>!['clip-frame','clip-photo'].includes(b.id)),copiedPhoto=clipCopies.find(b=>b.type==='image'),copiedFrame=clipCopies.find(b=>b.type==='shape');
      assert.equal(clipCopies.length,2);assert.equal(copiedPhoto.clipTo,copiedFrame.id,'copied photo clips to the copied frame');
      const sourcePhoto=clipOriginal.pages[0].blocks.find(b=>b.id==='clip-photo');
      assert.deepEqual(copiedPhoto.layerMask,sourcePhoto.layerMask);assert.deepEqual(copiedPhoto.creativeEffects,sourcePhoto.creativeEffects);
      assert.notEqual(copiedPhoto.layerMask,project().pages[0].blocks.find(b=>b.id==='clip-photo').layerMask);
      assert.notEqual(copiedPhoto.creativeEffects,project().pages[0].blocks.find(b=>b.id==='clip-photo').creativeEffects);
      assert.equal(copiedPhoto.x-copiedFrame.x,sourcePhoto.x-clipOriginal.pages[0].blocks.find(b=>b.id==='clip-frame').x);
      assert.equal(copiedPhoto.y-copiedFrame.y,sourcePhoto.y-clipOriginal.pages[0].blocks.find(b=>b.id==='clip-frame').y);
      for(const source of clipOriginal.pages[0].blocks)assert.deepEqual(project().pages[0].blocks.find(b=>b.id===source.id),source);
      await page.locator('#btn-undo').click();await waitSaved();assert.deepEqual(project(),clipOriginal);
      assert.deepEqual(errors,[]);console.log('Alt drag: threshold, in-place originals, one-step undo/redo, save guard, Escape/blur cancellation, protected group children and remapped clipping/masks/effects passed');return;
    }
    if(process.env.STUDIO_ROTATION_PROPERTIES_ONLY){
      await selectLayer('a');
      const rotation=page.locator('[data-prop="rotation"]');
      await rotation.evaluate(node=>{node.closest('details').open=true;});
      assert.equal(await rotation.getAttribute('step'),'0.1');
      await rotation.fill('12.3');await rotation.dispatchEvent('change');await waitSaved();
      assert.equal(files.get('project').data.pages[0].blocks.find(block=>block.id==='a').rotation,12.3);
      assert.equal(await rotation.evaluate(node=>node.closest('label').querySelector('output').textContent),'12.3','the inspector retains fine rotation rather than rounding it away');
      await page.locator('#btn-undo').click();await waitSaved();assert.equal(files.get('project').data.pages[0].blocks.find(block=>block.id==='a').rotation||0,0);
      await page.locator('#btn-redo').click();await waitSaved();assert.equal(files.get('project').data.pages[0].blocks.find(block=>block.id==='a').rotation,12.3);
      await page.reload();await page.locator('#page-stage .block[data-id="a"]').waitFor();await selectLayer('a');
      assert.equal(await page.locator('[data-prop="rotation"]').inputValue(),'12.3');
      assert.deepEqual(errors,[]);console.log('Rotation inspector: decimal angles, matching readout, save/reload and undo/redo passed');return;
    }
    if(process.env.STUDIO_ORDER_ONLY){
      const layerOrder=parent=>files.get('project').data.pages[0].blocks.filter(block=>(block.parentId||null)===(parent||null)).sort((a,b)=>(a.zIndex||0)-(b.zIndex||0)).map(block=>block.id);
      const orderKey=async key=>{await page.locator('#page-stage').focus();await page.keyboard.press(key);await waitSaved();};
      await selectLayer('a');await orderKey('Control+BracketRight');assert.deepEqual(layerOrder(),['b','a','c']);
      await page.locator('#btn-undo').click();await waitSaved();assert.deepEqual(layerOrder(),['a','b','c'],'one undo restores one ordering step');
      await page.locator('#btn-redo').click();await waitSaved();assert.deepEqual(layerOrder(),['b','a','c']);
      await orderKey('Control+Shift+BracketRight');assert.deepEqual(layerOrder(),['b','c','a'],'Shift brings the layer to the front');
      const topDoc=JSON.stringify(files.get('project').data);
      await orderKey('Control+Shift+BracketRight');assert.equal(JSON.stringify(files.get('project').data),topDoc,'front at boundary is a no-op');
      await orderKey('Control+Shift+BracketLeft');assert.deepEqual(layerOrder(),['a','b','c']);
      await page.locator('#btn-undo').click();await waitSaved();assert.deepEqual(layerOrder(),['b','c','a']);
      await page.locator('#btn-redo').click();await waitSaved();assert.deepEqual(layerOrder(),['a','b','c']);
      await selectLayer('b',true);await orderKey('Control+BracketRight');assert.deepEqual(layerOrder(),['c','a','b'],'selected siblings move together without reversing order');
      await page.locator('#btn-undo').click();await waitSaved();assert.deepEqual(layerOrder(),['a','b','c']);
      await selectLayer('b');await page.locator('#tool-lock').click();await waitSaved();
      await selectLayer('a');const lockedBarrier=JSON.stringify(files.get('project').data);
      await orderKey('Control+Shift+BracketRight');assert.equal(JSON.stringify(files.get('project').data),lockedBarrier,'ordering cannot cross a locked neighbor');
      await selectLayer('b');await orderKey('Control+BracketRight');assert.equal(JSON.stringify(files.get('project').data),lockedBarrier,'locked selected layers do not move');
      await page.locator('#btn-undo').click();await waitSaved();
      await page.locator('#layer-list [data-id="b"] [data-layer="visible"]').click();await waitSaved();
      await selectLayer('a');await orderKey('Control+BracketRight');assert.deepEqual(layerOrder(),['b','a','c'],'hidden siblings are not a new ordering barrier');
      await page.locator('#btn-undo').click();await waitSaved();await page.locator('#btn-undo').click();await waitSaved();
      await selectLayer('a');await selectLayer('b',true);await page.locator('#btn-layer-group').click();await waitSaved();
      const groupId=files.get('project').data.pages[0].blocks.find(block=>block.type==='group').id;
      const rootsBefore=layerOrder();await selectLayer('a');await orderKey('Control+Shift+BracketRight');
      assert.deepEqual(layerOrder(groupId),['b','a']);assert.deepEqual(layerOrder(),rootsBefore,'child ordering stays inside its group');
      assert.equal(files.get('project').data.pages[0].blocks.find(block=>block.id==='a').parentId,groupId);
      await orderKey('Control+Shift+BracketLeft');assert.deepEqual(layerOrder(groupId),['a','b']);
      await selectLayer(groupId);await selectLayer('a',true);await orderKey('Control+Shift+BracketLeft');
      assert.deepEqual(layerOrder(),[groupId,'c']);assert.deepEqual(layerOrder(groupId),['a','b'],'selected child is not moved twice with its selected parent');
      await page.locator('#btn-undo').click();await waitSaved();assert.deepEqual(layerOrder(),rootsBefore);
      await selectLayer('a');await page.locator('#prop-text').focus();const typedOrder=layerOrder(groupId);
      await page.keyboard.press('Control+BracketRight');assert.deepEqual(layerOrder(groupId),typedOrder,'native text editing does not reorder layers');
      const imageSource=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=40;return c.toDataURL();});
      await page.locator('[data-tab="uploads"]').click();await page.locator('#image-upload').setInputFiles({name:'order-mask.png',mimeType:'image/png',buffer:Buffer.from(imageSource.split(',')[1],'base64')});
      await page.locator('#prop-img-selection').waitFor();await waitSaved();await page.locator('#prop-img-selection').click();
      const mask=page.getByRole('region',{name:'Edit layer mask'}),overlay=page.locator('#page-stage .creative-mask-overlay');await overlay.focus();
      const maskDoc=JSON.stringify(files.get('project').data);await page.keyboard.press('BracketRight');assert.equal(await mask.locator('[data-mask-size]').inputValue(),'55');
      await page.keyboard.press('Control+BracketRight');assert.equal(JSON.stringify(files.get('project').data),maskDoc,'mask shortcuts cannot accidentally reorder artwork');
      await mask.locator('[data-close]').click();
      assert.deepEqual(errors,[]);console.log('Layer ordering: step/front/back, batch siblings, boundaries, lock protection, hidden neighbors, group roots, typing, mask shortcuts and undo/redo passed');return;
    }
    if(process.env.STUDIO_ZOOM_ONLY){
      const selectionInView=async ids=>{
        const state=await page.evaluate(ids=>{
          const viewport=document.getElementById('canvas-scroll'),view=viewport.getBoundingClientRect();
          const rects=ids.map(id=>[...document.querySelectorAll('#page-stage .block')].find(node=>node.dataset.id===id)).filter(Boolean).map(node=>(node.querySelector('.image-selection-bounds')||node).getBoundingClientRect());
          return {left:Math.min(...rects.map(r=>r.left)),top:Math.min(...rects.map(r=>r.top)),right:Math.max(...rects.map(r=>r.right)),bottom:Math.max(...rects.map(r=>r.bottom)),vx:view.left+viewport.clientLeft,vy:view.top+viewport.clientTop,vw:viewport.clientWidth,vh:viewport.clientHeight};
        },ids);
        assert.ok(state.left>=state.vx-2 && state.top>=state.vy-2 && state.right<=state.vx+state.vw+2 && state.bottom<=state.vy+state.vh+2,'selected artwork is visible inside the viewport '+JSON.stringify(state));
        assert.ok(Math.abs((state.left+state.right)/2-state.vx-state.vw/2)<3 && Math.abs((state.top+state.bottom)/2-state.vy-state.vh/2)<3,'selected artwork is centered '+JSON.stringify(state));
      };
      await selectLayer('a');await waitSaved();
      const originalZoomDoc=JSON.stringify(files.get('project').data),undoBefore=await page.locator('#btn-undo').isDisabled();
      await page.locator('#tool-zoom-selection').click();await selectionInView(['a']);
      await page.locator('#btn-zoom-out').click();await page.locator('#page-stage').focus();await page.keyboard.press('Shift+Digit2');await selectionInView(['a']);
      assert.equal(JSON.stringify(files.get('project').data),originalZoomDoc,'zoom does not alter or save the document');
      assert.equal(await page.locator('#btn-undo').isDisabled(),undoBefore,'zoom is not a document undo step');
      assert.ok(parseInt(await page.locator('#zoom-label').textContent(),10)<=400,'zoom respects the maximum');
      await selectLayer('c',true);await page.locator('#tool-zoom-selection').click();await selectionInView(['a','c']);
      await selectLayer('a');
      for(const [key,value] of Object.entries({x:-260,y:-190,rotation:35})){
        const input=page.locator('[data-prop="'+key+'"]');await input.evaluate(node=>{node.closest('details').open=true;});await input.fill(String(value));await input.dispatchEvent('change');
      }
      await waitSaved();const offPageDoc=JSON.stringify(files.get('project').data);
      await page.locator('#tool-zoom-selection').click();await selectionInView(['a']);
      assert.equal(JSON.stringify(files.get('project').data),offPageDoc,'rotated off-page artwork is framed without moving it');
      const marginBefore=await page.locator('#stage-wrap').evaluate(node=>node.style.margin);
      await page.locator('#btn-zoom-out').click();
      assert.notEqual(await page.locator('#stage-wrap').evaluate(node=>node.style.margin),marginBefore,'view padding follows manual zoom');
      await page.locator('#tool-zoom-selection').click();await selectionInView(['a']);
      await page.locator('#tool-lock').click();await waitSaved();
      assert.equal(await page.locator('#tool-zoom-selection').isEnabled(),true,'visible locked layers can still be inspected');
      await page.locator('#tool-zoom-selection').click();await selectionInView(['a']);await page.locator('#btn-undo').click();await waitSaved();
      await page.locator('#layer-list [data-id="a"] [data-layer="visible"]').click();await waitSaved();
      assert.equal(await page.locator('#tool-zoom-selection').isDisabled(),true,'hidden-only selection cannot trigger empty framing');
      const hiddenMargin=await page.locator('#stage-wrap').evaluate(node=>node.style.margin);
      await page.locator('#page-stage').focus();await page.keyboard.press('Shift+Digit2');
      assert.equal(await page.locator('#stage-wrap').evaluate(node=>node.style.margin),hiddenMargin);
      await page.locator('#btn-undo').click();await waitSaved();
      await page.locator('#btn-fit').click();assert.equal(await page.locator('#stage-wrap').evaluate(node=>node.style.margin),'','Fit page restores normal canvas space');
      const wideSource=await page.evaluate(()=>{const canvas=document.createElement('canvas');canvas.width=240;canvas.height=120;const ctx=canvas.getContext('2d');ctx.fillStyle='red';ctx.fillRect(0,0,240,120);return canvas.toDataURL();});
      await page.locator('[data-tab="uploads"]').click();await page.locator('#image-upload').setInputFiles({name:'zoom-photo.png',mimeType:'image/png',buffer:Buffer.from(wideSource.split(',')[1],'base64')});
      await page.locator('#studio-fit-page').waitFor();await page.locator('#studio-fit-page').click();await waitSaved();
      const photo=files.get('project').data.pages[0].blocks.find(block=>block.type==='image'),fittedDoc=JSON.stringify(files.get('project').data);
      await page.locator('#tool-zoom-selection').click();await selectionInView([photo.id]);
      assert.ok(parseInt(await page.locator('#zoom-label').textContent(),10)>100,'photo framing uses visible bounds instead of letterbox margins');
      assert.equal(JSON.stringify(files.get('project').data),fittedDoc);
      await page.locator('#btn-add-page').click();await waitSaved();
      assert.equal(await page.locator('#stage-wrap').evaluate(node=>node.style.margin),'','new pages do not inherit selection framing offsets');
      assert.deepEqual(errors,[]);console.log('Zoom selection: single/multiple, rotated off-page bounds, locked/hidden layers, fitted photos, manual zoom, Fit/page reset and unchanged document passed');return;
    }
    if(process.env.STUDIO_SHELL_ONLY){
      await selectLayer('a');
      assert.ok(await page.locator('#prop-text').isVisible(),'content is immediately editable');
      assert.equal(await page.locator('[data-prop="opacity"]').isVisible(),false,'secondary settings start collapsed');
      await page.locator('#props summary').filter({hasText:'Appearance'}).click();
      await page.locator('[data-prop="opacity"]').fill('75');await page.locator('[data-prop="opacity"]').dispatchEvent('change');await waitSaved();
      assert.equal(files.get('project').data.pages[0].blocks.find(/** Check b.id against a. */ b=>b.id==='a').opacity,.75);
      assert.equal(await page.locator('#workspace-status #studio-checks').count(),1,'checks have their own status area');
      const normalWidth=await page.locator('.studio-workspace').evaluate(/** Complete page.locator.evaluate; select n.client width. */ n=>n.clientWidth);
      await page.locator('#btn-toggle-panel').click();
      assert.equal(await page.locator('.studio-sidebar').isVisible(),false);
      assert.ok(await page.locator('.studio-workspace').evaluate(/** Complete page.locator.evaluate; select n.client width. */ n=>n.clientWidth)>normalWidth,'collapsing tools returns room to canvas');
      await page.locator('#btn-toggle-panel').click();assert.ok(await page.locator('.studio-sidebar').isVisible());
      await page.locator('#btn-focus-canvas').focus();await page.keyboard.press('Enter');
      assert.equal(await page.locator('.studio-properties').isVisible(),false);
      assert.equal(await page.locator('.studio-sidebar').isVisible(),false);
      assert.equal(await page.locator('#btn-focus-canvas').getAttribute('aria-pressed'),'true');
      await page.locator('#btn-focus-canvas').press('Enter');assert.ok(await page.locator('.studio-properties').isVisible());
      await page.locator('[data-tab="text"]').click();
      await page.locator('.studio-sidebar section:not([hidden]) .panel-close').click();
      assert.equal(await page.locator('#btn-toggle-panel').getAttribute('aria-expanded'),'false');
      await page.locator('[data-tab="templates"]').click();assert.ok(await page.locator('.studio-sidebar').isVisible());
      for(const width of [1440,1280,900,768,390]){
        await page.setViewportSize({width,height:900});
        assert.equal(await page.evaluate(/** Complete page.evaluate. */ ()=>document.documentElement.scrollWidth<=innerWidth+1),true,'no horizontal page overflow at '+width);
        assert.equal(await page.locator('.canvas-toolbar').evaluate(/** Complete page.locator.evaluate. */ n=>n.scrollWidth<=n.clientWidth+1),true,'context tools wrap at '+width);
      }
      assert.equal(await page.locator('.studio-properties').isVisible(),false,'mobile leaves the canvas visible until settings are requested');
      await page.locator('.studio-sidebar section:not([hidden]) .panel-close').click();
      await page.locator('#btn-toggle-properties').click();assert.ok(await page.locator('.studio-properties').isVisible());
      await page.locator('#btn-toggle-properties').click();assert.equal(await page.locator('.studio-properties').isVisible(),false);
      await page.setViewportSize({width:1440,height:1000});
      await page.locator('[data-tab="templates"]').click();
      if(process.env.STUDIO_SHELL_SCREENSHOTS){
        const dir=process.env.STUDIO_SHELL_SCREENSHOTS;fs.mkdirSync(dir,{recursive:true});
        const artwork=require('../src/data/studio-art-pack')[0];files.get('project').data=copy(artwork.content.document);files.get('project').name='Kinetic / Movement campaign';
        await page.reload();await page.locator('#page-stage .block').first().waitFor();
        await selectLayer(artwork.content.document.pages[0].blocks.find(/** Check b.text against F L O W. */ b=>b.text==='F\nL\nO\nW').id);await page.locator('[data-tab="templates"]').click();
        await page.screenshot({path:path.join(dir,'studio-desktop.png')});
        await page.locator('#btn-focus-canvas').click();await page.screenshot({path:path.join(dir,'studio-focus.png')});
        await page.locator('#btn-focus-canvas').click();await page.setViewportSize({width:390,height:844});
        if(await page.locator('.studio-sidebar').isVisible())await page.locator('.studio-sidebar section:not([hidden]) .panel-close').click();
        await page.screenshot({path:path.join(dir,'studio-mobile.png')});
      }
      assert.deepEqual(errors,[]);console.log('Studio shell: contextual settings, saved edits, panel collapse, keyboard focus mode, reopening tools and responsive toolbar at five viewport sizes passed');return;
    }
    if(process.env.STUDIO_TYPING_ONLY){
      await selectLayer('a');
      const field=page.locator('#prop-text');await field.focus();
      await page.evaluate(/** Complete page.evaluate; run document.querySelector. */ ()=>{window.typingField=document.querySelector('#prop-text');window.typingNeighbor=document.querySelector('#page-stage [data-id="b"]');});
      await field.fill('Immediate text');
      await page.waitForFunction(/** Complete page.waitForFunction; check membership in document.query selector.text content. */ ()=>document.querySelector('#page-stage [data-id="a"]').textContent.includes('Immediate text'));
      assert.equal(await page.evaluate(/** Complete page.evaluate; match document.active element to window.typing field and match window.typing neighbor to document.query selector. */ ()=>document.activeElement===window.typingField&&window.typingNeighbor===document.querySelector('#page-stage [data-id="b"]')),true,'typing retains focus and other canvas layers');
      await field.pressSequentially(' updates',{delay:15});
      await page.waitForFunction(/** Complete page.waitForFunction; check membership in document.query selector.text content. */ ()=>document.querySelector('#page-stage [data-id="a"]').textContent.includes('Immediate text updates'));
      await field.blur();await waitSaved();
      const savedText=/** Compute saved text. Returns text from files.get.data.pages.blocks.find. */ ()=>files.get('project').data.pages[0].blocks.find(/** Check b.id against a. */ b=>b.id==='a').text;
      assert.equal(savedText(),'Immediate text updates');
      await page.locator('#btn-undo').click();await waitSaved();assert.equal(savedText(),'Alpha');
      await page.locator('#btn-redo').click();await waitSaved();assert.equal(savedText(),'Immediate text updates');
      await selectLayer('a');await page.locator('#prop-text').focus();
      await page.evaluate(/** Complete page.evaluate; run document.querySelector and f.dispatchEvent. */ ()=>{const f=document.querySelector('#prop-text');f.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));f.value='日本語';f.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true}));});
      assert.equal(await page.locator('#page-stage [data-id="a"] .text-flow').textContent(),'Immediate text updates');
      await page.evaluate(/** Complete page.evaluate; dispatch event. */ ()=>document.querySelector('#prop-text').dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})));
      await page.waitForFunction(/** Complete page.waitForFunction; check membership in document.query selector.text content. */ ()=>document.querySelector('#page-stage [data-id="a"]').textContent.includes('日本語'));
      await page.locator('#prop-text').press('Control+s');await waitSaved();assert.equal(savedText(),'日本語');
      await page.locator('#page-stage [data-id="a"]').dblclick();
      await page.locator('.inline-editor').fill('Cancelled');await page.locator('.inline-editor').press('Escape');
      assert.equal(await page.locator('#page-stage [data-id="a"] .text-flow').textContent(),'日本語');
      await page.locator('#page-stage [data-id="a"]').dblclick();
      await page.locator('.inline-editor').fill('Inline saved');await page.locator('.inline-editor').press('Control+Enter');await waitSaved();assert.equal(savedText(),'Inline saved');
      await page.locator('#btn-undo').click();await waitSaved();assert.equal(savedText(),'日本語','inline typing creates one undo step');
      await page.reload();await page.locator('#page-stage [data-id="a"]').waitFor();assert.equal(await page.locator('#page-stage [data-id="a"] .text-flow').textContent(),'日本語');
      assert.deepEqual(errors,[]);console.log('Typing: live canvas updates in a 738-layer document, retained focus and neighboring nodes, grouped undo/redo, IME composition, immediate save, inline cancel/commit and reload passed');return;
    }
    if(process.env.STUDIO_MOBILE){
      const a=page.locator('#page-stage [data-id="a"]'),rect=await a.boundingBox(),startX=rect.x+rect.width/2,startY=rect.y+rect.height/2,before=await x('a');const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:startX,y:startY}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:startX+24,y:startY+20}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await waitSaved();assert.ok(await x('a')>before,'real touch input drags artwork');await page.locator('#btn-undo').click();await waitSaved();assert.equal(await x('a'),before);
      await page.locator('#btn-close-properties').click();await page.locator('[data-tab="templates"]').click();await page.locator('#workflow-start-guide').click();const guide=page.getByRole('dialog',{name:'Create a marketing campaign'});assert.ok(await guide.isVisible());const bounds=await guide.boundingBox();assert.ok(bounds.x>=0&&bounds.x+bounds.width<=391);assert.equal(await page.evaluate(/** Complete page.evaluate. */ ()=>document.documentElement.scrollWidth<=window.innerWidth+1),true,'phone layout has no horizontal document overflow');await guide.locator('[data-guide-next]').tap();await guide.locator('[data-guide-headline]').fill('Touch friendly');await guide.locator('[data-guide-back]').tap();await guide.locator('[data-guide-next]').tap();assert.equal(await guide.locator('[data-guide-headline]').inputValue(),'Touch friendly');if(process.env.STUDIO_MOBILE_SCREENSHOT)await page.screenshot({path:process.env.STUDIO_MOBILE_SCREENSHOT});assert.deepEqual(errors,[]);console.log('Mobile: real touch drag/undo, responsive guide, preserved fields, and viewport bounds passed');return;
    }
    let recoveryId='project';
    if(!process.env.STUDIO_MARKETING_ONLY){
    await selectLayer('a'); await selectLayer('b', true); await selectLayer('c', true);
    await page.locator('#studio-align-reference').selectOption('page'); await page.locator('[data-studio-align="left"]').click();
    assert.equal(await x('a'), 0); assert.equal(await x('c'), 0); await page.locator('#btn-undo').click();
    await page.locator('[data-distribute="x"]').click(); assert.equal(await x('b'), 190); await page.locator('#btn-undo').click();
    console.log('Workbench: page alignment and equal spacing are undoable');
    await selectLayer('a');await page.locator('[data-material-browse]').locator('..').evaluate(/** Complete page.locator.locator.evaluate. */ node=>node.open=true);await page.locator('[data-material-browse]').click();let materials=page.getByRole('dialog',{name:'Text effects'});assert.equal(await materials.locator('[data-material-id]').count(),50);await materials.locator('[data-material-category]').selectOption('Nature');assert.equal(await materials.locator('[data-material-id]').count(),5);await materials.locator('[data-material-search]').fill('fur');assert.equal(await materials.locator('[data-material-id]').count(),1);await materials.locator('[data-material-id="fur"]').click();await waitSaved();assert.equal(files.get('project').data.pages[0].blocks.find(/** Check b.id against a. */ b=>b.id==='a').textMaterial.id,'fur');assert.equal(files.get('project').data.pages[0].blocks.find(/** Check b.id against a. */ b=>b.id==='a').text,'Alpha');
    await page.locator('[data-material-scale]').locator('..').evaluate(/** Complete page.locator.locator.evaluate; run node.closest. */ node=>node.closest('details').open=true);await page.locator('[data-material-scale]').fill('95');await page.locator('[data-material-scale]').dispatchEvent('change');await waitSaved();assert.equal(files.get('project').data.pages[0].blocks.find(/** Check b.id against a. */ b=>b.id==='a').textMaterial.scale,95);await page.locator('#btn-undo').click();await waitSaved();assert.equal(files.get('project').data.pages[0].blocks.find(/** Check b.id against a. */ b=>b.id==='a').textMaterial.scale,140);await page.locator('#btn-redo').click();await waitSaved();
    await page.reload();await page.locator('#page-stage [data-id="a"] .studio-text-material[data-material="fur"]').waitFor();await selectLayer('a');await page.locator('[data-material-reset]').locator('..').evaluate(/** Complete page.locator.locator.evaluate. */ node=>node.open=true);await page.locator('[data-material-reset]').click();await waitSaved();assert.equal(files.get('project').data.pages[0].blocks.find(/** Check b.id against a. */ b=>b.id==='a').textMaterial,null);assert.equal(files.get('project').data.pages[0].blocks.find(/** Check b.id against a. */ b=>b.id==='a').text,'Alpha');console.log('Text effects: 50 searchable materials, category filters, live text, adjustable texture, save/reload, remove and undo/redo passed');
    await selectLayer('a'); await page.locator('[data-tab="text"]').click();
    await page.locator('#studio-text-styles [data-style-index="0"]').click();
    await page.locator('#page-stage .studio-overflow-warning').first().waitFor(); await page.locator('#btn-undo').click();
    const fontFile = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';
    assert.ok(fs.existsSync(fontFile), 'the test requires an installed sample font');
    await page.locator('#studio-font-file').setInputFiles(fontFile);
    await page.waitForFunction(/** Complete page.waitForFunction; compute some. */ () => [...document.querySelectorAll('#tool-font option')].some(/** Check membership in option.text. */ option => option.text.includes('DejaVuSans')));
    await waitSaved(); assert.ok(files.get('project').data.customFonts[0].dataUrl.includes('/fixture-assets/'));
    console.log('Workbench: text styles, overflow warnings and a real uploaded font work');
    await page.locator('[data-tab="elements"]').click(); await page.locator('#studio-add-menu').click();
    await page.locator('#studio-menu-rows').fill('Tea | Freshly brewed | R20\nCoffee | House blend | R35\nCake | Baked daily | R40\nLunch | Seasonal special | R80');
    await page.locator('#studio-update-menu').click();
    assert.equal(await page.locator('#page-stage .studio-menu-rows>div').count(), 4);
    await waitSaved(); assert.equal(files.get('project').data.pages[0].blocks.find(/** Select block.menu table. */ block => block.menuTable).tableData[1][2], 'R35');
    console.log('Workbench: menu rows edit and grow without manual price alignment');
    const source = await page.evaluate(/** Complete page.evaluate; convert to data url. */ () => { const canvas=document.createElement('canvas');canvas.width=200;canvas.height=100;const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,200,100);ctx.fillStyle='#d93f36';ctx.fillRect(60,20,80,60);return canvas.toDataURL(); });
    await page.locator('[data-tab="uploads"]').click();
    await page.locator('#image-upload').setInputFiles({ name:'photo.png',mimeType:'image/png',buffer:Buffer.from(source.split(',')[1],'base64') });
    await page.locator('#studio-reposition').waitFor(); await page.locator('#studio-reposition').click();
    const cropDialog = page.getByRole('dialog', { name:'Reposition photo' });
    await cropDialog.locator('[data-crop-zoom]').fill('2'); await cropDialog.locator('[data-crop-zoom]').dispatchEvent('input'); await cropDialog.locator('[data-crop-apply]').click();
    await waitSaved();
    const framingPhoto=()=>files.get('project').data.pages[0].blocks.find(block=>block.type==='image');
    const originalFrame=JSON.parse(JSON.stringify(framingPhoto()));
    const corner=page.locator('#page-stage .block.selected [data-handle="se"]');
    let cornerBox=await corner.boundingBox();
    await page.mouse.move(cornerBox.x+cornerBox.width/2,cornerBox.y+cornerBox.height/2);await page.mouse.down();
    await page.mouse.move(cornerBox.x+cornerBox.width/2+50,cornerBox.y+cornerBox.height/2+10,{steps:4});await page.mouse.up();await waitSaved();
    assert.ok(Math.abs(framingPhoto().width/framingPhoto().height-originalFrame.width/originalFrame.height)<.001,'corner dragging preserves the photo proportions');
    await page.locator('#btn-undo').click();await waitSaved();
    await page.locator('#tool-image-fit').selectOption('contain');await waitSaved();
    assert.equal(framingPhoto().crop,null,'Fit image discards a previous zoom crop');
    assert.equal(await page.locator('#page-stage .block.selected .img-crop-wrap').count(),0);
    await page.locator('#btn-undo').click();await waitSaved();
    await page.locator('#studio-fit-page').click();await waitSaved();
    assert.deepEqual([framingPhoto().x,framingPhoto().y,framingPhoto().width,framingPhoto().height],[0,0,600,600]);
    assert.equal(framingPhoto().objectFit,'contain');assert.equal(framingPhoto().crop,null);assert.equal(framingPhoto().src,originalFrame.src);
    const portraitSelection=await page.evaluate(() => {
      const block={id:'portrait-selection',type:'image',src:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="600"/>'),x:0,y:0,width:800,height:600,sourceWidth:300,sourceHeight:600,objectFit:'contain',locked:true};
      const host=document.createElement('div');host.innerHTML=StudioEditor.renderBlockHtml(block,{selectedId:block.id});
      const outline=host.querySelector('.image-selection-bounds');
      return {bounds:[outline.style.left,outline.style.top,outline.style.width,outline.style.height],handles:host.querySelectorAll('[data-handle]').length};
    });
    assert.deepEqual(portraitSelection,{bounds:['249.5px','0px','299px','598px'],handles:0},'portrait outline excludes blank sides and locked photos have no resize handles');
    const fittedOutline=page.locator('#page-stage .block.selected .image-selection-bounds');
    const outlineGeometry=await fittedOutline.evaluate(node=>[parseFloat(node.style.left),parseFloat(node.style.top),parseFloat(node.style.width),parseFloat(node.style.height)]);
    assert.deepEqual(outlineGeometry,[0,149.5,598,299],'selection outline follows the visible wide photo rather than its square frame');
    const selectedBeforeDrag=JSON.stringify(framingPhoto()), visibleBefore=await fittedOutline.boundingBox();
    await selectLayer('a');await selectLayer(originalFrame.id);await waitSaved();
    assert.equal(JSON.stringify(framingPhoto()),selectedBeforeDrag,'selecting the photo does not rewrite its geometry or crop');
    const visibleCorner=await page.locator('#page-stage .block.selected [data-handle="se"]').boundingBox();

    await page.mouse.move(visibleCorner.x+visibleCorner.width/2,visibleCorner.y+visibleCorner.height/2);await page.mouse.down();
    await page.mouse.move(visibleCorner.x+visibleCorner.width/2+30,visibleCorner.y+visibleCorner.height/2,{steps:4});await page.mouse.up();await waitSaved();
    const visibleAfter=await fittedOutline.boundingBox();
    assert.ok(Math.abs(visibleAfter.x-visibleBefore.x)<2 && Math.abs(visibleAfter.y-visibleBefore.y)<2,'resizing holds the opposite visible corner in place');
    assert.ok(Math.abs(visibleAfter.width-visibleBefore.width-30)<3,'resize handle follows the pointer at the visible image edge');
    await page.locator('#btn-undo').click();await waitSaved();

    await page.locator('#btn-undo').click();await waitSaved();assert.deepEqual(framingPhoto().crop,originalFrame.crop);
    await page.locator('#studio-fill-page').click();await waitSaved();assert.equal(framingPhoto().objectFit,'cover');assert.equal(framingPhoto().crop,null);
    await page.locator('#btn-undo').click();await waitSaved();
    assert.deepEqual(framingPhoto().crop,originalFrame.crop);
    console.log('Photo framing: proportional corner resize, uncropped Fit image, whole-photo page fit, explicit page fill and undo passed');
    if (process.env.STUDIO_FRAMING_ONLY) {
      await page.locator('#studio-photo-mask').selectOption('circle');
      await waitSaved();
      const beforeSwap = structuredClone(framingPhoto());
      await page.locator('#studio-replace-file').setInputFiles(path.join(root, 'scripts/fixtures/studio-subject-astronaut.png'));
      await page.waitForFunction(source => document.querySelector('#page-stage .block.selected img')?.getAttribute('src') !== source, beforeSwap.src);
      await waitSaved();
      const swapped = framingPhoto();
      assert.notEqual(swapped.src, beforeSwap.src);
      for (const key of ['x', 'y', 'width', 'height', 'rotation', 'imageMask', 'objectFit']) assert.equal(swapped[key], beforeSwap[key], key);
      assert.equal(swapped.crop, null);
      await page.locator('#btn-undo').click();
      await waitSaved();
      assert.equal(framingPhoto().src, beforeSwap.src);
      assert.deepEqual(framingPhoto().crop, beforeSwap.crop);
      const photoNode = page.locator('#page-stage .block[data-id="' + beforeSwap.id + '"]');
      const preview = page.getByLabel('Reposition photo on canvas');
      await page.getByRole('button', { name: 'Crop on canvas' }).click();
      await preview.waitFor();
      await page.getByLabel('Crop zoom').fill('3');
      await preview.press('Escape');
      await preview.waitFor({ state: 'detached' });
      assert.deepEqual(framingPhoto().crop, beforeSwap.crop);
      await photoNode.dblclick();
      await preview.waitFor();
      await page.getByLabel('Crop zoom').fill('3');
      const cropBox = await preview.boundingBox();
      const cx = cropBox.x + cropBox.width / 2, cy = cropBox.y + cropBox.height / 2;
      await page.mouse.move(cx, cy);
      await page.mouse.down();
      await page.mouse.move(cx + 25, cy + 18, { steps: 4 });
      await page.mouse.up();
      await preview.press('Enter');
      await waitSaved();
      assert.ok(framingPhoto().crop.w < beforeSwap.crop.w);
      assert.notEqual(framingPhoto().crop.x, (1 - framingPhoto().crop.w) / 2);
      for (const key of ['x', 'y', 'width', 'height', 'rotation']) assert.equal(framingPhoto()[key], beforeSwap[key]);
      const canvasCropStyle = await photoNode.locator('img').evaluate(img =>
        [img.style.left, img.style.top, img.style.width, img.style.height]);
      const output = await browser.newPage();
      try {
        await output.route('**/*', route => route.abort());
        await output.setContent(require('../src/lib/studioExport').buildDocumentHtml(files.get('project').data, 'Crop test'));
        const exported = await output.locator('[data-studio-export-block="' + beforeSwap.id + '"] img').evaluate(img =>
          [img.style.left, img.style.top, img.style.width, img.style.height]);
        assert.deepEqual(exported, canvasCropStyle);
      } finally { await output.close(); }
      await page.locator('#btn-undo').click();
      await waitSaved();
      assert.deepEqual(framingPhoto().crop, beforeSwap.crop);
      console.log('Canvas crop: double-click, zoom and pan, Escape, Enter, one-step undo and export parity passed');
      assert.deepEqual(errors, []);
      console.log('Photo replacement: frame and shape mask preserved, crop reset, and one-step undo passed');
      return;
    }
    await page.locator('#studio-photo-mask').selectOption('circle'); await waitSaved();
    const photo = files.get('project').data.pages[0].blocks.find(/** Check block.type against image. */ block => block.type === 'image'); assert.ok(photo.crop.w < 1); assert.equal(photo.imageMask,'circle');
    const unchangedSource = photo.src; await page.locator('#studio-remove-background').click();
    await page.waitForFunction(/** Complete page.waitForFunction; run document.querySelector. */ src => document.querySelector('#page-stage .block.selected img')?.getAttribute('src') !== src, unchangedSource);
    await waitSaved(); assert.notEqual(files.get('project').data.pages[0].blocks.find(/** Check block.type against image. */ block => block.type === 'image').src, unchangedSource);
    console.log('Workbench: photo crop, zoom, masks and background removal work');
    // Contextual compositing, saved source preservation, and host undo/redo.
    await page.locator('[data-creative-blend]').locator('..').locator('..').locator('summary').click();
    await page.locator('[data-creative-blend]').selectOption('multiply');
    await page.locator('[data-effect="shadow"]').check();
    await page.locator('[data-creative="softness"]').fill('24'); await page.locator('[data-creative="softness"]').dispatchEvent('change');
    await page.locator('[data-flip="flipX"]').click(); await waitSaved();
    let creativePhoto=files.get('project').data.pages[0].blocks.find(/** Match block.id to photo.id. */ block=>block.id===photo.id);
    assert.equal(creativePhoto.blendMode,'multiply'); assert.equal(creativePhoto.creativeEffects.softness,24); assert.equal(creativePhoto.flipX,true);
    // Opening/closing a details section rerenders only after an actual edit.
    await page.locator('[data-edit-mask]').locator('..').evaluate(/** Complete page.locator.locator.evaluate. */ node=>{node.open=true;});
    await page.locator('[data-edit-mask]').click();
    let maskDialog=page.getByRole('region',{name:'Edit layer mask'});
    assert.equal(await page.locator('dialog[open], iframe[title="PhotoLab photo editor"]').count(),0,'mask editing does not open another editor');
    assert.equal(await page.locator('#page-stage .creative-mask-stage').count(),1,'selection lives on the existing design canvas');

    const beforeCancel = JSON.stringify(files.get('project').data.pages[0].blocks.find(block => block.id === photo.id));
    await maskDialog.locator('[data-mask-hidden]').click();
    await maskDialog.locator('[data-close]').click();
    assert.equal(await page.locator('#page-stage .creative-mask-stage').count(),0,'cancel removes the temporary overlay');
    assert.equal(JSON.stringify(files.get('project').data.pages[0].blocks.find(block => block.id === photo.id)),beforeCancel,'cancel leaves the saved image untouched');
    await page.locator('#prop-img-selection').click();
    await maskDialog.waitFor();
    assert.equal(await page.locator('dialog[open], iframe[title="PhotoLab photo editor"]').count(),0,'primary photo action also edits in place');
    const brushOverlay=page.locator('#page-stage .creative-mask-overlay'), brushPreviewBox=await brushOverlay.boundingBox();
    await page.mouse.move(brushPreviewBox.x+brushPreviewBox.width*.5,brushPreviewBox.y+brushPreviewBox.height*.5);
    await brushOverlay.focus();
    const cursor=brushOverlay.locator('[data-mask-brush-cursor]');
    assert.equal(await cursor.count(),1,'brush footprint appears directly over the image');
    const initialRadius=Number(await cursor.locator('ellipse').first().getAttribute('rx'));
    await page.keyboard.press(']');assert.equal(await maskDialog.locator('[data-mask-size]').inputValue(),'55');
    assert.ok(Number(await cursor.locator('ellipse').first().getAttribute('rx'))>initialRadius,'cursor tracks the changed brush size');
    await page.keyboard.press('[');assert.equal(await maskDialog.locator('[data-mask-size]').inputValue(),'50');
    assert.equal(await maskDialog.locator('[data-mask-undo]').isDisabled(),true,'brush preferences do not create image edits');
    await page.keyboard.press('x');assert.equal(await maskDialog.locator('[data-mask-action]').inputValue(),'reveal');
    await page.keyboard.press('x');assert.equal(await maskDialog.locator('[data-mask-action]').inputValue(),'hide');
    await page.keyboard.down('Alt');assert.equal(await cursor.getAttribute('data-action'),'reveal');
    await page.mouse.down();await page.mouse.move(brushPreviewBox.x+brushPreviewBox.width*.6,brushPreviewBox.y+brushPreviewBox.height*.5,{steps:4});await page.mouse.up();
    await page.keyboard.up('Alt');assert.equal(await cursor.getAttribute('data-action'),'hide');
    assert.equal(await maskDialog.locator('[data-mask-action]').inputValue(),'hide','temporary reversal leaves the chosen action unchanged');
    await maskDialog.locator('[data-mask-apply]').click();await waitSaved();
    const reversedBrush=files.get('project').data.pages[0].blocks.find(block=>block.id===photo.id).layerMask.strokes[0];
    assert.equal(reversedBrush.reveal,true,'Alt paints a real reveal stroke');assert.equal(reversedBrush.size,50);
    await page.locator('#btn-undo').click();await waitSaved();
    assert.equal(files.get('project').data.pages[0].blocks.find(block=>block.id===photo.id).layerMask,undefined);
    await page.locator('#prop-img-selection').click();
    assert.equal(await page.locator('#page-stage [data-mask-brush-cursor]').count(),0,'a new editing session has no stale cursor');
    console.log('Brush controls: live footprint, bracket sizing, X action toggle, temporary Alt reversal, saved stroke behavior and undo passed');
    if(process.env.STUDIO_BRUSH_ONLY){assert.deepEqual(errors,[]);return;}
    let brushRect=await page.locator('#page-stage .creative-mask-overlay').boundingBox();
    await page.mouse.move(brushRect.x+brushRect.width*.3,brushRect.y+brushRect.height*.5);await page.mouse.down();await page.mouse.move(brushRect.x+brushRect.width*.7,brushRect.y+brushRect.height*.5,{steps:5});await page.mouse.up();
    assert.ok((await maskDialog.locator('[data-mask-status]').textContent()).startsWith('1 mask edits'));
    await maskDialog.locator('[data-mask-undo]').click();assert.ok((await maskDialog.locator('[data-mask-status]').textContent()).startsWith('0 mask edits'));
    await maskDialog.locator('[data-mask-redo]').click();assert.ok((await maskDialog.locator('[data-mask-status]').textContent()).startsWith('1 mask edits'));
    await maskDialog.locator('[data-close]').click();await waitSaved();assert.equal(files.get('project').data.pages[0].blocks.find(/** Match block.id to photo.id. */ block=>block.id===photo.id).layerMask,undefined);
    // A lasso stays on the canvas, rejects empty gestures and supports local keyboard history.
    await page.locator('#prop-img-selection').click();
    await maskDialog.locator('[data-mask-tool]').selectOption('lasso');
    const lasso = page.locator('#page-stage .creative-mask-overlay');
    // Exercise the canvas transform without changing the document's undo history.
    await lasso.evaluate(node => { node.closest('.block').style.transform = 'rotate(23deg)'; });
    const lassoPoint = async (x,y) => lasso.evaluate((node,coords) => {
      const p = new DOMPoint(coords[0]*1000,coords[1]*1000).matrixTransform(node.getScreenCTM());
      return {x:p.x,y:p.y};
    },[x,y]);
    const moveLasso = async (x,y) => { const p=await lassoPoint(x,y); await page.mouse.move(p.x,p.y,{steps:3}); };
    await moveLasso(.2,.2); await page.mouse.down(); await page.mouse.up();
    assert.ok((await maskDialog.locator('[data-mask-status]').textContent()).startsWith('0 mask edits'),'a lasso click does not modify the mask');
    await moveLasso(.2,.2); await page.mouse.down(); await moveLasso(.8,.8);
    await lasso.dispatchEvent('pointercancel',{pointerId:1}); await page.mouse.up();
    assert.ok((await maskDialog.locator('[data-mask-status]').textContent()).startsWith('0 mask edits'),'interrupted lasso gestures are discarded');
    await moveLasso(.2,.2); await page.mouse.down();
    for (const [x,y] of [[.8,.2],[.8,.8],[.2,.8],[.2,.2]]) await moveLasso(x,y);
    await page.mouse.up();
    assert.ok((await maskDialog.locator('[data-mask-status]').textContent()).startsWith('1 mask edits'));
    await page.keyboard.press('Control+z');
    assert.ok((await maskDialog.locator('[data-mask-status]').textContent()).startsWith('0 mask edits'),'undo stays inside the active mask edit');
    await page.keyboard.press('Backspace');
    await page.keyboard.press('Delete');
    await page.keyboard.press('ArrowRight');
    assert.equal(await maskDialog.count(),1,'selection keys cannot delete or nudge the underlying image');
    await page.keyboard.press('Control+Shift+z');
    assert.ok((await maskDialog.locator('[data-mask-status]').textContent()).startsWith('1 mask edits'));
    await maskDialog.locator('[data-mask-tool]').selectOption('polygon');
    for (const [x,y] of [[.25,.25],[.75,.25],[.75,.75],[.25,.75]]) { const p=await lassoPoint(x,y); await page.mouse.click(p.x,p.y); }
    await page.keyboard.press('Backspace'); await page.keyboard.press('Enter');
    assert.ok((await maskDialog.locator('[data-mask-status]').textContent()).startsWith('2 mask edits'),'polygon keyboard finish creates one closed selection');
    await maskDialog.locator('[data-mask-apply]').click(); await waitSaved();
    const selectedImage = files.get('project').data.pages[0].blocks.find(block=>block.id===photo.id);
    assert.equal(selectedImage.src,creativePhoto.src,'region selection preserves the source photo');
    assert.ok(selectedImage.layerMask.strokes[0].polygon);
    const firstLassoPoint = selectedImage.layerMask.strokes[0].points[0];
    assert.ok(Math.abs(firstLassoPoint[0]-.2)<.02 && Math.abs(firstLassoPoint[1]-.2)<.02,'rotated and zoomed canvas coordinates map back to the image');
    assert.ok(selectedImage.layerMask.strokes[0].points.length>4,'lasso stores the freehand outline');
    assert.equal(selectedImage.layerMask.strokes[1].points.length,3,'Backspace removes the last polygon point');
    await page.locator('#btn-undo').click(); await waitSaved();
    assert.equal(files.get('project').data.pages[0].blocks.find(block=>block.id===photo.id).layerMask,undefined,'the applied selection is a single document undo step');
    await page.locator('[data-edit-mask]').locator('..').evaluate(node=>{node.open=true;});
    console.log('Selections: rotated freehand lasso, cancelled gestures, local keyboard history, polygon shortcuts, source preservation and document undo passed');
    // Every mask operation participates in local history, including destructive reset buttons.
    await page.locator('#prop-img-selection').click();
    await maskDialog.locator('[data-mask-tool]').selectOption('rectangle');
    const historyBox=await page.locator('#page-stage .creative-mask-overlay').boundingBox();
    await page.mouse.move(historyBox.x+historyBox.width*.2,historyBox.y+historyBox.height*.2);await page.mouse.down();
    await page.mouse.move(historyBox.x+historyBox.width*.8,historyBox.y+historyBox.height*.8);await page.mouse.up();
    await maskDialog.locator('[data-mask-feather]').fill('7');
    await maskDialog.locator('[data-mask-feather]').fill('12');
    await maskDialog.locator('[data-mask-density]').fill('40');
    await maskDialog.locator('[data-mask-density]').dispatchEvent('input');
    await maskDialog.locator('[data-mask-fade]').selectOption('right');
    await maskDialog.locator('[data-mask-invert]').click();
    await maskDialog.locator('[data-mask-hidden]').click();
    await maskDialog.locator('[data-mask-undo]').click();
    assert.ok((await maskDialog.locator('[data-mask-status]').textContent()).startsWith('1 mask edits'),'undo restores geometry cleared by Hide all');
    assert.equal(await maskDialog.locator('[data-mask-invert]').getAttribute('aria-pressed'),'true');
    assert.equal(await maskDialog.locator('[data-mask-fade]').inputValue(),'right');
    for (let step=0;step<5;step++) await maskDialog.locator('[data-mask-undo]').click();
    assert.equal(await maskDialog.locator('[data-mask-feather]').inputValue(),'0','one undo restores a complete feather adjustment');
    assert.equal(await maskDialog.locator('[data-mask-density]').inputValue(),'100');
    assert.ok((await maskDialog.locator('[data-mask-status]').textContent()).startsWith('0 mask edits'));
    assert.equal(await maskDialog.locator('[data-mask-undo]').isDisabled(),true);
    for (let step=0;step<6;step++) await maskDialog.locator('[data-mask-redo]').click();
    await maskDialog.locator('[data-mask-undo]').click();
    assert.equal(await maskDialog.locator('[data-mask-feather]').inputValue(),'12');
    await maskDialog.locator('[data-mask-density]').fill('70');await maskDialog.locator('[data-mask-density]').dispatchEvent('input');
    assert.equal(await maskDialog.locator('[data-mask-redo]').isDisabled(),true,'new edits discard the obsolete redo branch');
    await maskDialog.locator('[data-mask-apply]').click();await waitSaved();
    const historyMask=files.get('project').data.pages[0].blocks.find(block=>block.id===photo.id).layerMask;
    assert.equal(historyMask.strokes.length,1);assert.equal(historyMask.feather,12);assert.equal(historyMask.density,.7);assert.equal(historyMask.fade,'right');assert.equal(historyMask.inverted,true);
    await page.locator('#prop-img-selection').click();
    assert.equal(await maskDialog.locator('[data-mask-undo]').isDisabled(),true,'opening a mask does not make saved strokes into new undo steps');
    await maskDialog.locator('[data-mask-visible]').click();await maskDialog.locator('[data-mask-undo]').click();
    assert.ok((await maskDialog.locator('[data-mask-status]').textContent()).startsWith('1 mask edits'),'undo can restore an existing saved mask');
    await maskDialog.locator('[data-close]').click();
    assert.deepEqual(files.get('project').data.pages[0].blocks.find(block=>block.id===photo.id).layerMask,historyMask,'cancel preserves the saved mask');
    await page.locator('#btn-undo').click();await waitSaved();
    assert.equal(files.get('project').data.pages[0].blocks.find(block=>block.id===photo.id).layerMask,undefined);
    await page.locator('[data-edit-mask]').locator('..').evaluate(node=>{node.open=true;});
    console.log('Mask history: strokes, coalesced feather/density edits, inversion, fades, resets, redo branches, saved masks and cancel passed');
    await page.locator('#prop-img-selection').click();
    await maskDialog.locator('[data-mask-action]').selectOption('keep');
    assert.equal(await maskDialog.locator('[data-mask-tool]').inputValue(),'lasso','Keep selected area offers a closed selection tool automatically');
    assert.equal(await maskDialog.locator('option[value=brush]').evaluate(node=>node.disabled),true);
    await maskDialog.locator('[data-mask-action]').selectOption('hide');
    await maskDialog.locator('[data-mask-tool]').selectOption('rectangle');
    const cutoutBox=await page.locator('#page-stage .creative-mask-overlay').boundingBox();
    const cutoutPoint=(x,y)=>({x:cutoutBox.x+cutoutBox.width*x,y:cutoutBox.y+cutoutBox.height*y});
    const drawCutout = async tool => {
      await maskDialog.locator('[data-mask-tool]').selectOption(tool);
      const start=cutoutPoint(.2,.2);await page.mouse.move(start.x,start.y);
      if(tool==='polygon') {
        for(const [x,y] of [[.2,.2],[.8,.2],[.8,.8],[.2,.8]]){const p=cutoutPoint(x,y);await page.mouse.click(p.x,p.y);}
        await page.keyboard.press('Enter');
      } else {
        await page.mouse.down();
        for(const [x,y] of (tool==='lasso'?[[.8,.2],[.8,.8],[.2,.8],[.2,.2]]:[[.8,.8]])){const p=cutoutPoint(x,y);await page.mouse.move(p.x,p.y,{steps:3});}
        await page.mouse.up();
      }
    };
    await drawCutout('rectangle');
    await maskDialog.locator('[data-mask-feather]').fill('4');
    await maskDialog.locator('[data-mask-density]').fill('45');await maskDialog.locator('[data-mask-density]').dispatchEvent('input');
    await maskDialog.locator('[data-mask-fade]').selectOption('left');await maskDialog.locator('[data-mask-invert]').click();
    await maskDialog.locator('[data-mask-action]').selectOption('keep');
    for(const tool of ['rectangle','lasso','polygon','ellipse']) {
      await drawCutout(tool);
      assert.equal(await maskDialog.locator('[data-mask-density]').inputValue(),'100');
      assert.equal(await maskDialog.locator('[data-mask-fade]').inputValue(),'');
      assert.equal(await maskDialog.locator('[data-mask-invert]').getAttribute('aria-pressed'),'false');
      await maskDialog.locator('[data-mask-undo]').click();
      assert.equal(await maskDialog.locator('[data-mask-density]').inputValue(),'45','undo restores settings replaced by the cutout');
      assert.equal(await maskDialog.locator('[data-mask-fade]').inputValue(),'left');
      assert.equal(await maskDialog.locator('[data-mask-invert]').getAttribute('aria-pressed'),'true');
    }
    await maskDialog.locator('[data-mask-redo]').click();await maskDialog.locator('[data-mask-apply]').click();await waitSaved();
    const cutoutPhoto=files.get('project').data.pages[0].blocks.find(block=>block.id===photo.id);
    assert.equal(cutoutPhoto.src,creativePhoto.src);assert.equal(cutoutPhoto.layerMask.baseHidden,true);
    assert.equal(cutoutPhoto.layerMask.strokes.length,1);assert.equal(cutoutPhoto.layerMask.strokes[0].reveal,true);
    assert.equal(cutoutPhoto.layerMask.strokes[0].points.length,64);assert.equal(cutoutPhoto.layerMask.feather,4);
    await page.locator('#btn-undo').click();await waitSaved();
    assert.equal(files.get('project').data.pages[0].blocks.find(block=>block.id===photo.id).layerMask,undefined,'cutout apply is one document undo step');
    await page.locator('[data-edit-mask]').locator('..').evaluate(node=>{node.open=true;});
    console.log('Cutouts: keep inside rectangle/lasso/polygon/ellipse, automatic tool choice, clean visibility, restored settings, source preservation and undo passed');
    await page.locator('#studio-photo-mask').selectOption('');await waitSaved();
    for(const scenario of [
      {tool:'rectangle',center:false},{tool:'ellipse',center:false},
      {tool:'rectangle',center:true},{tool:'ellipse',center:true},
      {tool:'ellipse',center:true,edge:true}
    ]) {
      await page.locator('#prop-img-selection').click();
      await maskDialog.locator('[data-mask-action]').selectOption('keep');
      await maskDialog.locator('[data-mask-tool]').selectOption(scenario.tool);
      const shapeOverlay=page.locator('#page-stage .creative-mask-overlay');
      const shapePoint=async (x,y)=>shapeOverlay.evaluate((node,p)=>{
        const v=new DOMPoint(p[0]*1000,p[1]*1000).matrixTransform(node.getScreenCTM());return {x:v.x,y:v.y};
      },[x,y]);
      const center=scenario.edge ? .9 : .5;
      const start=await shapePoint(center,center),end=await shapePoint(scenario.edge ? .99 : .65,scenario.edge ? .99 : (scenario.tool==='rectangle' && !scenario.center ? .5 : .55));
      const shapeFrame=files.get('project').data.pages[0].blocks.find(block=>block.id===photo.id),shapeSize={width:shapeFrame.width,height:shapeFrame.height};
      await shapeOverlay.focus();await page.keyboard.down('Shift');if(scenario.center)await page.keyboard.down('Alt');
      await page.mouse.move(start.x,start.y);await page.mouse.down();await page.mouse.move(end.x,end.y,{steps:3});
      assert.ok((await maskDialog.locator('[data-mask-status]').textContent()).includes(' px · '),'live selection measurements are available');
      await page.mouse.up();await page.keyboard.up('Shift');if(scenario.center)await page.keyboard.up('Alt');
      await maskDialog.locator('[data-mask-apply]').click();await waitSaved();
      const shapePhoto=files.get('project').data.pages[0].blocks.find(block=>block.id===photo.id),points=shapePhoto.layerMask.strokes[0].points;
      const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
      const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
      assert.ok(Math.abs((maxX-minX)*shapeSize.width-(maxY-minY)*shapeSize.height)<.1,'Shift produces equal document-pixel sides on a non-square photo');
      if(scenario.center)assert.ok(Math.abs((minX+maxX)/2-center)<.0001 && Math.abs((minY+maxY)/2-center)<.0001,'Alt keeps the selection centered on its starting point');
      else assert.ok(Math.abs(minX-center)<.0001 && Math.abs(minY-center)<.0001,'normal selection anchors at its starting corner');
      assert.ok(points.every(p=>p.every(value=>value>=-1e-9 && value<=1+1e-9)),'constrained selection stays inside the image');
      assert.equal(shapePhoto.src,creativePhoto.src);
      await page.locator('#btn-undo').click();await waitSaved();
      assert.equal(files.get('project').data.pages[0].blocks.find(block=>block.id===photo.id).layerMask,undefined,'each constrained cutout remains one undo step');
    }
    await page.locator('#btn-undo').click();await waitSaved();
    assert.equal(files.get('project').data.pages[0].blocks.find(block=>block.id===photo.id).imageMask,'circle');
    await page.locator('[data-edit-mask]').locator('..').evaluate(node=>{node.open=true;});
    console.log('Precision selections: Shift squares/circles, Alt center drawing, non-square image coordinates, edge constraints, measurements and undo passed');
    await page.locator('#prop-img-selection').click();
    await maskDialog.locator('.creative-selection-edges summary').click();
    assert.equal(await maskDialog.locator('[data-mask-last-feather]').isDisabled(),true,'there is no last selection before drawing');
    await maskDialog.locator('[data-mask-next-feather]').fill('6');
    assert.equal(await maskDialog.locator('[data-mask-undo]').isDisabled(),true,'next-selection settings do not change existing artwork');
    await maskDialog.locator('[data-mask-action]').selectOption('keep');await maskDialog.locator('[data-mask-tool]').selectOption('rectangle');
    const edgeOverlay=page.locator('#page-stage .creative-mask-overlay');
    const drawEdgeArea=async (x,y,xx,yy)=>{
      const positions=await edgeOverlay.evaluate((node,p)=>p.map(([x,y])=>{
        const v=new DOMPoint(x*1000,y*1000).matrixTransform(node.getScreenCTM());return {x:v.x,y:v.y};
      }),[[x,y],[xx,yy]]);
      await page.mouse.move(positions[0].x,positions[0].y);await page.mouse.down();
      await page.mouse.move(positions[1].x,positions[1].y,{steps:3});await page.mouse.up();
    };
    await drawEdgeArea(.15,.2,.85,.8);
    assert.equal(await maskDialog.locator('[data-mask-last-feather]').inputValue(),'6');
    await maskDialog.locator('[data-mask-next-feather]').fill('0');
    assert.equal(await maskDialog.locator('[data-mask-last-feather]').inputValue(),'6','changing the next-selection setting preserves the previous edge');
    await maskDialog.locator('[data-mask-action]').selectOption('hide');await drawEdgeArea(.4,.35,.6,.65);
    assert.equal(await maskDialog.locator('[data-mask-last-feather]').inputValue(),'0');
    await maskDialog.locator('[data-mask-last-feather]').fill('3');
    await maskDialog.locator('[data-mask-undo]').click();assert.equal(await maskDialog.locator('[data-mask-last-feather]').inputValue(),'0');
    await maskDialog.locator('[data-mask-redo]').click();assert.equal(await maskDialog.locator('[data-mask-last-feather]').inputValue(),'3');
    await maskDialog.locator('[data-mask-undo]').click();
    await maskDialog.locator('[data-mask-apply]').click();await waitSaved();
    const independentEdges=files.get('project').data.pages[0].blocks.find(block=>block.id===photo.id).layerMask;
    assert.deepEqual(independentEdges.strokes.map(stroke=>stroke.softness),[6,0],'soft and crisp selections coexist without changing each other');
    assert.equal(independentEdges.feather,0,'individual softness does not change overall feather');
    await page.locator('#prop-img-selection').click();await maskDialog.locator('.creative-selection-edges summary').click();
    assert.equal(await maskDialog.locator('[data-mask-last-feather]').inputValue(),'0','last-selection controls read the saved mask');
    await maskDialog.locator('[data-mask-last-feather]').fill('4');await maskDialog.locator('[data-close]').click();
    assert.deepEqual(files.get('project').data.pages[0].blocks.find(block=>block.id===photo.id).layerMask,independentEdges,'cancel preserves saved per-selection edge settings');
    await page.locator('#btn-undo').click();await waitSaved();
    assert.equal(files.get('project').data.pages[0].blocks.find(block=>block.id===photo.id).layerMask,undefined);
    await page.locator('[data-edit-mask]').locator('..').evaluate(node=>{node.open=true;});
    console.log('Independent selection edges: new-area softness, crisp neighboring selections, last-area refinement, immutable history, saved settings, cancel and undo passed');
    if(process.env.STUDIO_SELECTION_ONLY){assert.deepEqual(errors,[]);return;}
    await page.locator('[data-edit-mask]').click();maskDialog=page.getByRole('region',{name:'Edit layer mask'});
    await maskDialog.locator('[data-mask-hidden]').click();
    await maskDialog.locator('[data-mask-tool]').selectOption('polygon'); await maskDialog.locator('[data-mask-action]').selectOption('reveal');
    const overlay=page.locator('#page-stage .creative-mask-overlay'), rect=await overlay.boundingBox();
    for(const [x,y] of [[.2,.2],[.8,.2],[.5,.8]]) await page.mouse.click(rect.x+rect.width*x,rect.y+rect.height*y);
    await maskDialog.locator('[data-mask-finish]').click();
    await maskDialog.locator('[data-mask-feather]').fill('3'); await maskDialog.locator('[data-mask-feather]').dispatchEvent('input');
    await maskDialog.locator('[data-mask-apply]').click(); await waitSaved();
    creativePhoto=files.get('project').data.pages[0].blocks.find(/** Match block.id to photo.id. */ block=>block.id===photo.id);
    assert.equal(creativePhoto.layerMask.strokes.length,1); assert.equal(creativePhoto.layerMask.baseHidden,true); assert.equal(creativePhoto.layerMask.feather,3);
    const preservedSource=creativePhoto.src;
    await page.locator('#btn-undo').click(); assert.equal(await page.locator('#page-stage .studio-composite-mask').count(),0);
    await page.locator('#btn-redo').click(); await page.locator('#page-stage .studio-composite-mask').waitFor();
    await page.locator('[data-edit-mask]').locator('..').evaluate(/** Complete page.locator.locator.evaluate. */ node=>{node.open=true;});
    await page.locator('[data-edit-mask]').click();maskDialog=page.getByRole('region',{name:'Edit layer mask'});
    for(const tool of ['rectangle','ellipse']){
      await maskDialog.locator('[data-mask-tool]').selectOption(tool);const r=await page.locator('#page-stage .creative-mask-overlay').boundingBox();await page.mouse.move(r.x+r.width*.2,r.y+r.height*.2);await page.mouse.down();await page.mouse.move(r.x+r.width*.7,r.y+r.height*.7,{steps:3});await page.mouse.up();
    }
    await maskDialog.locator('[data-mask-tool]').selectOption('brush');await maskDialog.locator('[data-mask-hardness]').fill('40');await maskDialog.locator('[data-mask-opacity]').fill('50');const softRect=await page.locator('#page-stage .creative-mask-overlay').boundingBox();await page.mouse.move(softRect.x+softRect.width*.2,softRect.y+softRect.height*.5);await page.mouse.down();await page.mouse.move(softRect.x+softRect.width*.8,softRect.y+softRect.height*.5,{steps:5});await page.mouse.up();
    await maskDialog.locator('[data-mask-invert]').click();await maskDialog.locator('[data-mask-density]').fill('65');await maskDialog.locator('[data-mask-density]').dispatchEvent('input');await maskDialog.locator('[data-mask-fade]').selectOption('right');await maskDialog.locator('[data-mask-view]').selectOption('mask');assert.ok(await page.locator('#page-stage .creative-mask-art').evaluate(/** Complete maskDialog.locator.evaluate; check whether. */ node=>node.classList.contains('creative-mask-matte')));
    await maskDialog.locator('[data-mask-apply]').click();await waitSaved();const enhanced=files.get('project').data.pages[0].blocks.find(/** Match b.id to photo.id. */ b=>b.id===photo.id);assert.equal(enhanced.layerMask.inverted,true);assert.equal(enhanced.layerMask.density,.65);assert.equal(enhanced.layerMask.fade,'right');assert.equal(enhanced.layerMask.strokes.length,4);assert.equal(enhanced.layerMask.strokes[2].points.length,64);assert.equal(enhanced.layerMask.strokes[3].opacity,.5);assert.equal(enhanced.layerMask.strokes[3].softness,7.5);assert.equal(enhanced.src,preservedSource);
    await page.locator('#btn-undo').click();await waitSaved();assert.equal(files.get('project').data.pages[0].blocks.find(/** Match b.id to photo.id. */ b=>b.id===photo.id).layerMask.density,undefined);await page.locator('#btn-redo').click();await waitSaved();
    await page.locator('[data-edit-mask]').locator('..').evaluate(/** Complete page.locator.locator.evaluate. */ node=>node.open=true);
    await page.locator('[data-text-mask-open]').click();
    const textMaskDialog=page.getByRole('dialog',{name:'Image inside text'});
    await textMaskDialog.locator('[data-text-mask]').fill('GLOW'); await textMaskDialog.locator('[data-text-mask-apply]').click(); await textMaskDialog.waitFor({state:'detached'}); await waitSaved();
    creativePhoto=files.get('project').data.pages[0].blocks.find(/** Match block.id to photo.id. */ block=>block.id===photo.id);
    assert.equal(creativePhoto.textMask.text,'GLOW'); assert.ok(creativePhoto.textMask.dataUrl.startsWith('data:image/png')); assert.equal(creativePhoto.layerMask,null); assert.equal(creativePhoto.src,preservedSource);
    await page.reload(); await page.locator('#page-stage .studio-composite-mask').waitFor();
    await selectLayer(photo.id); await page.locator('[data-edit-mask]').locator('..').evaluate(/** Complete page.locator.locator.evaluate. */ node=>{node.open=true;});
    await page.locator('[data-inplace-copy]').click(); await waitSaved();
    const imageCopies=files.get('project').data.pages[0].blocks.filter(/** Check block.type against image. */ block=>block.type==='image'); assert.equal(imageCopies.length,2); assert.equal(imageCopies[0].x,imageCopies[1].x); assert.equal(imageCopies[0].y,imageCopies[1].y); assert.equal(imageCopies[1].textMask.text,'GLOW');
    if(process.env.STUDIO_CREATIVE_SCREENSHOT)await page.screenshot({path:process.env.STUDIO_CREATIVE_SCREENSHOT});
    console.log('Creative: blend modes, effects, polygon masks, image-filled text, in-place copies, undo/redo and reload passed');
    // Real model-backed subject selection, editable refinement, quick composition and matching.
    const subjectId=imageCopies[1].id,previousPhotoSource=imageCopies[1].src;
    await page.locator('#studio-replace-file').setInputFiles(path.join(root,'scripts/fixtures/studio-subject-astronaut.png'));
    await page.waitForFunction(/** Complete page.waitForFunction; reuse img and exclude matching img.src and src and check img.natural width against 512. */ src=>{const img=document.querySelector('#page-stage .block.selected img');return img&&img.src!==src&&img.naturalWidth===512;},previousPhotoSource);await waitSaved();
    await page.locator('#studio-select-subject').click();await page.locator('[data-subject-cancel]').click();await page.getByRole('dialog',{name:'Select subject'}).waitFor({state:'detached'});assert.equal(files.get('project').data.pages[0].blocks.find(/** Match b.id to subject id. */ b=>b.id===subjectId).layerMask,null);
    await page.locator('#studio-select-subject').click();
    await page.getByRole('dialog',{name:'Select subject'}).waitFor({state:'detached',timeout:60000});await waitSaved();
    let subjectPhoto=files.get('project').data.pages[0].blocks.find(/** Match b.id to subject id. */ b=>b.id===subjectId);assert.equal(subjectPhoto.layerMask.subject.model,'u2netp-1');const subjectSource=subjectPhoto.src;
    await page.locator('[data-edit-mask]').locator('..').evaluate(/** Complete page.locator.locator.evaluate. */ node=>node.open=true);await page.locator('[data-edit-mask]').click();
    maskDialog=page.getByRole('region',{name:'Edit layer mask'});await maskDialog.locator('.creative-edge-controls summary').click();await maskDialog.locator('[data-edge-shift]').fill('-10');await maskDialog.locator('[data-edge-refine]').click();await page.waitForFunction(/** Complete page.waitForFunction; check document.query selector.disabled against false. */ ()=>document.querySelector('[data-edge-refine]')?.disabled===false);await maskDialog.locator('[data-mask-undo]').click();assert.equal(await maskDialog.locator('[data-edge-shift]').inputValue(),'0');await maskDialog.locator('[data-mask-redo]').click();assert.equal(await maskDialog.locator('[data-edge-shift]').inputValue(),'-10');await maskDialog.locator('[data-mask-apply]').click();await waitSaved();
    assert.equal(files.get('project').data.pages[0].blocks.find(/** Match b.id to subject id. */ b=>b.id===subjectId).layerMask.subject.shift,-10);
    await page.locator('[data-quick-shadow]').locator('..').evaluate(/** Complete page.locator.locator.evaluate. */ node=>node.open=true);await page.locator('[data-quick-shadow]').click();await page.locator('[data-quick-text]').selectOption('a');await page.locator('[data-quick-behind]').click();await waitSaved();
    subjectPhoto=files.get('project').data.pages[0].blocks.find(/** Match b.id to subject id. */ b=>b.id===subjectId);assert.equal(subjectPhoto.creativeEffects.y,18);assert.ok(subjectPhoto.zIndex<files.get('project').data.pages[0].blocks.find(/** Check b.id against a. */ b=>b.id==='a').zIndex);
    await page.locator('[data-photo-reset]').locator('..').evaluate(/** Complete page.locator.locator.evaluate. */ node=>node.open=true);await page.locator('[data-photo-preset]').selectOption('warm');await page.locator('[data-creative="exposure"]').fill('.4');await page.locator('[data-creative="exposure"]').dispatchEvent('change');await waitSaved();assert.equal(files.get('project').data.pages[0].blocks.find(/** Match b.id to subject id. */ b=>b.id===subjectId).photoAdjustments.exposure,.4);
    await page.locator('[data-photo-match]').click();await page.waitForFunction(/** Complete page.waitForFunction; check membership in document.get element by id.text content. */ ()=>document.getElementById('save-status').textContent.includes('Reference matched'));await waitSaved();
    subjectPhoto=files.get('project').data.pages[0].blocks.find(/** Match b.id to subject id. */ b=>b.id===subjectId);assert.equal(subjectPhoto.src,subjectSource);assert.ok(Number.isFinite(subjectPhoto.photoAdjustments.temperature));assert.deepEqual(Object.keys(subjectPhoto.photoAdjustments).sort(),['contrast','exposure','saturation','temperature','tint']);
    await page.locator('#btn-undo').click();await page.locator('#btn-redo').click();await waitSaved();
    await page.locator('[data-clear-effects]').locator('..').evaluate(/** Complete page.locator.locator.evaluate. */ node=>node.open=true);await page.locator('[data-clear-effects]').click();
    await page.locator('[data-tab="elements"]').click();await page.locator('#btn-add-shape').click();await waitSaved();const frameId=files.get('project').data.pages[0].blocks.filter(/** Check b.type against shape. */ b=>b.type==='shape').at(-1).id;
    for(const [key,value] of Object.entries({x:85,y:80,width:100,height:60})){const input=page.locator('[data-prop="'+key+'"]');await input.evaluate(/** Complete input.evaluate; run node.closest. */ node=>node.closest('details').open=true);await input.fill(String(value));await input.dispatchEvent('change');}
    await selectLayer(subjectId);await page.locator('[data-quick-shadow]').locator('..').evaluate(/** Complete page.locator.locator.evaluate. */ node=>node.open=true);await page.locator('[data-quick-frame]').selectOption(frameId);await page.locator('[data-quick-breakout]').click();await waitSaved();
    const breakoutPage=files.get('project').data.pages[0],framed=breakoutPage.blocks.find(/** Check b.layer name against Framed photo. */ b=>b.layerName==='Framed photo');assert.ok(framed);assert.equal(framed.src,subjectSource);assert.equal(breakoutPage.blocks.find(/** Match b.id to frame id. */ b=>b.id===frameId).fill,'transparent');assert.ok(breakoutPage.blocks.find(/** Match b.id to subject id. */ b=>b.id===subjectId).zIndex>framed.zIndex);assert.ok(framed.layerMask.strokes[0].polygon);
    await selectLayer(subjectId);await page.locator('[data-photo-link]').locator('..').evaluate(/** Complete page.locator.locator.evaluate. */ n=>n.open=true);await page.locator('[data-photo-link]').click();await waitSaved();let linkCopy=files.get('project').data.pages[0].blocks.find(/** Check b.layer name against Linked photo · independent mask. */ b=>b.layerName==='Linked photo · independent mask');assert.ok(linkCopy?.photoLink);const linkedId=linkCopy.id;const pos=page.locator('[data-prop="x"]');await pos.evaluate(/** Complete pos.evaluate; run n.closest. */ n=>n.closest('details').open=true);await pos.fill('120');await pos.dispatchEvent('change');await waitSaved();let linkedPage=files.get('project').data.pages[0];assert.equal(linkedPage.blocks.find(/** Match b.id to subject id. */ b=>b.id===subjectId).x,120);assert.equal(linkedPage.blocks.find(/** Match b.id to linked id. */ b=>b.id===linkedId).x,120);await page.locator('#btn-undo').click();await page.locator('#btn-undo').click();await waitSaved();assert.ok(!files.get('project').data.pages[0].blocks.some(/** Match b.id to linked id. */ b=>b.id===linkedId));
    await selectLayer(subjectId);await page.locator('[data-clip-target]').locator('..').evaluate(/** Complete page.locator.locator.evaluate. */ n=>n.open=true);await page.locator('[data-clip-target]').selectOption(frameId);await waitSaved();assert.equal(files.get('project').data.pages[0].blocks.find(/** Match b.id to subject id. */ b=>b.id===subjectId).clipTo,frameId);await page.locator('[data-release-clip]').click();await waitSaved();assert.ok(!files.get('project').data.pages[0].blocks.find(/** Match b.id to subject id. */ b=>b.id===subjectId).clipTo);
    await page.locator('[data-create-adjustment]').click();await waitSaved();const adjustmentId=files.get('project').data.pages[0].blocks.find(/** Check b.type against adjustment. */ b=>b.type==='adjustment').id;await page.locator('[data-creative="exposure"]').fill('.5');await page.locator('[data-creative="exposure"]').dispatchEvent('change');await waitSaved();assert.equal(files.get('project').data.pages[0].blocks.find(/** Match b.id to adjustment id. */ b=>b.id===adjustmentId).adjustment.exposure,.5);await page.locator('#btn-undo').click();await page.locator('#btn-undo').click();await waitSaved();assert.ok(!files.get('project').data.pages[0].blocks.some(/** Match b.id to adjustment id. */ b=>b.id===adjustmentId));
    await selectLayer('a');for(const [key,value] of Object.entries({x:100,y:100,width:100,height:60})){const input=page.locator('[data-prop="'+key+'"]');await input.evaluate(/** Complete input.evaluate; run node.closest. */ node=>node.closest('details').open=true);await input.fill(String(value));await input.dispatchEvent('change');}
    await selectLayer(subjectId);await page.locator('[data-quick-weave]').locator('..').evaluate(/** Complete page.locator.locator.evaluate. */ node=>node.open=true);await page.locator('[data-quick-text]').selectOption('a');const countBeforeWeave=files.get('project').data.pages[0].blocks.length;await page.locator('[data-quick-weave]').click();maskDialog=page.getByRole('region',{name:'Edit layer mask'});await maskDialog.waitFor();assert.equal(await maskDialog.locator('[data-mask-action]').inputValue(),'reveal');
    const weaveRect=await page.locator('#page-stage .creative-mask-overlay').boundingBox();await page.mouse.move(weaveRect.x+weaveRect.width*.4,weaveRect.y+weaveRect.height*.3);await page.mouse.down();await page.mouse.move(weaveRect.x+weaveRect.width*.6,weaveRect.y+weaveRect.height*.6,{steps:4});await page.mouse.up();await maskDialog.locator('[data-mask-apply]').click();await waitSaved();const woven=files.get('project').data.pages[0],front=woven.blocks.find(/** Check b.layer name against Overlap foreground · reveal with mask. */ b=>b.layerName==='Overlap foreground · reveal with mask');assert.equal(woven.blocks.length,countBeforeWeave+1);assert.ok(front);assert.equal(front.src,subjectSource);assert.equal(front.layerMask.strokes.length,1);assert.equal(front.layerMask.strokes[0].reveal,true);assert.ok(woven.blocks.find(/** Match b.id to subject id. */ b=>b.id===subjectId).zIndex<woven.blocks.find(/** Check b.id against a. */ b=>b.id==='a').zIndex&&front.zIndex>woven.blocks.find(/** Check b.id against a. */ b=>b.id==='a').zIndex);
    await page.locator('#btn-undo').click();await page.locator('#btn-undo').click();await waitSaved();assert.equal(files.get('project').data.pages[0].blocks.length,countBeforeWeave);
    console.log('Campaign tools: real subject selection/refinement, replace photo, behind-text, product shadow, nondestructive matching and undo passed');
    await page.locator('[data-tab="resize"]').click(); await page.locator('#resize-width').fill('900'); await page.locator('#resize-height').fill('1600'); await page.locator('#studio-adapt-mode').selectOption('reflow'); await page.locator('#studio-adapt-copy').click(); await page.locator('[data-create-adapted]').click(); await waitSaved();
    assert.equal(files.get('project').data.pages.length,2); assert.equal(files.get('project').data.pages[1].height,1600);
    console.log('Workbench: adapted format creates a copy and preserves the original');
    await page.locator('[data-tab="brand"]').click(); await page.locator('#brand-name').fill('Across Projects'); await page.locator('#brand-name').dispatchEvent('change');
    await page.locator('#studio-brand-contact').fill('Call 555 0123'); await page.locator('#studio-brand-contact').dispatchEvent('change');
    await page.locator('#studio-logo-file').setInputFiles({name:'logo.png',mimeType:'image/png',buffer:Buffer.from(source.split(',')[1],'base64')});
    await page.locator('#studio-brand-logo-preview').waitFor(); await page.locator('#studio-save-kit').click(); await page.waitForFunction(/** Complete page.waitForFunction; check document.get element by id.options.length against 1. */ () => document.getElementById('studio-brand-kits').options.length>1); assert.equal(kits.length,1);
    await page.locator('[data-tab="history"]').click(); await page.locator('#studio-version-name').fill('Ready for review'); await page.locator('#studio-save-version').click(); await page.locator('#studio-versions-list [data-version]').first().waitFor();
    assert.ok(versions.get('project').some(/** Check version.label against Ready for review. */ version=>version.label==='Ready for review'));
    await page.locator('#studio-versions-list [data-version]').first().click(); const restoreDialog=page.getByRole('dialog',{name:'Restore version'}); await restoreDialog.locator('[data-restore-version]').click(); await restoreDialog.waitFor({state:'detached'}); await waitSaved();
    assert.ok(versions.get('project').some(/** Compute starts with. */ version=>version.label.startsWith('Before restoring')));
    console.log('Workbench: named versions restore with a safety snapshot');
    await page.locator('#btn-new').click(); await page.locator('#new-design-name').fill('Second project'); await page.locator('#btn-create').click(); await page.locator('#new-design-dialog').waitFor({state:'hidden'}); await waitSaved();
    await page.locator('[data-tab="brand"]').click(); await page.locator('#studio-brand-kits').selectOption(kits[0].id); await waitSaved();
    const newId=new URLSearchParams(page.url().split('#')[1]).get('file'); assert.equal(files.get(newId).data.brand.contact,'Call 555 0123'); assert.ok(files.get(newId).data.brand.logo); assert.ok(files.get(newId).data.customFonts.length);
    await page.locator('#studio-place-logo').click(); await page.locator('#studio-place-contact').click(); await waitSaved();
    console.log('Workbench: logo, contact details and fonts travel through an account brand kit');
    const offPageLogo=files.get(newId).data.pages[0].blocks.find(/** Check b.type against image. */ b=>b.type==='image');await selectLayer(offPageLogo.id);const offPageX=page.locator('[data-prop="x"]');await offPageX.evaluate(/** Complete offPageX.evaluate; run n.closest. */ n=>n.closest('details').open=true);await offPageX.fill('-140');await offPageX.dispatchEvent('change');await waitSaved();

    await page.locator('#btn-export').click();assert.ok(await page.locator('#studio-export-outside').isChecked(),'Off-page artwork automatically selects full-artwork export'); await page.locator('.studio-export-options summary').click(); await page.locator('#studio-export-scope').selectOption('selected'); await page.locator('#studio-export-scale').selectOption('2'); await page.locator('#studio-export-transparent').check(); assert.equal(await page.locator('#studio-export-page-list input:checked').count(),1);
    await page.locator('#studio-export-outside').check();assert.ok(!(await page.locator('#studio-export-outside-controls').isHidden()));await page.locator('#studio-export-outside-background').selectOption('custom');await page.locator('#studio-export-outside-color').fill('#d0e0f0');await page.locator('#studio-export-outside-padding').fill('24');await page.locator('#studio-export-bleed').check();assert.ok(!(await page.locator('#studio-export-outside').isChecked()));await page.locator('#studio-export-outside').check();assert.ok(!(await page.locator('#studio-export-bleed').isChecked()));
    let expandedRequest,expandedAcknowledged=false;const exportRoute=/** Export route. Performs a network request and accesses filesystem data. */ async route=>{expandedRequest=new URL(route.request().url());await route.fulfill({status:200,contentType:'image/png',headers:expandedAcknowledged?{'X-Studio-Export-Bounds':'expanded','Access-Control-Expose-Headers':'X-Studio-Export-Bounds'}:{},body:fs.readFileSync(path.join(root,'scripts/fixtures/studio-subject-astronaut.png'))});};await page.route(/\/export\/image\?/,exportRoute);await page.evaluate(/** Complete page.evaluate. */ ()=>{window.savedExportConfirm=MoreDialog.confirm;MoreDialog.confirm=/** Compute more dialog.confirm. */ async()=>true;});try{
      await page.locator('[data-export="png"]').click();await page.waitForFunction(/** Complete page.waitForFunction; check membership in document.get element by id.text content. */ ()=>document.getElementById('save-status').textContent.includes('server did not apply full-artwork'));await page.getByRole('alertdialog',{name:'Update the export server'}).getByRole('button',{name:'OK',exact:true}).click();expandedAcknowledged=true;await page.locator('#btn-export').click();const downloading=page.waitForEvent('download');await page.locator('[data-export="png"]').click();const download=await downloading;assert.ok(download.suggestedFilename().endsWith('-full-artwork.png'));assert.equal(expandedRequest.searchParams.get('outside'),'1');assert.equal(expandedRequest.searchParams.get('outsideBackground'),'custom');assert.equal(expandedRequest.searchParams.get('outsideColor'),'#d0e0f0');assert.equal(expandedRequest.searchParams.get('outsidePadding'),'24');assert.equal(expandedRequest.searchParams.get('scale'),'2');
      await page.locator('#btn-export').click();await page.locator('#studio-export-outside').uncheck();await page.locator('[data-export="png"]').click();const clipping=page.getByRole('dialog',{name:'Keep the full artwork?'});await clipping.waitFor();const rescued=page.waitForEvent('download');await clipping.locator('[data-export-keep]').click();await rescued;assert.equal(expandedRequest.searchParams.get('outside'),'1');assert.equal(await page.evaluate(/** Complete page.evaluate; read item. */ id=>localStorage.getItem('studio-export-outside:'+id),newId),'include');
    }finally{await page.evaluate(/** Complete page.evaluate. */ ()=>{MoreDialog.confirm=window.savedExportConfirm;delete window.savedExportConfirm;});await page.unroute(/\/export\/image\?/,exportRoute);}await page.keyboard.press('Escape');
    forceConflict=true; await page.locator('#doc-title').fill('Conflict draft'); await page.locator('#doc-title').dispatchEvent('change'); await page.locator('[data-studio-conflict]').waitFor();
    const originalName=files.get(newId).name; await page.locator('[data-conflict-copy]').click(); await page.locator('[data-studio-conflict]').waitFor({state:'detached'}); assert.notEqual(new URLSearchParams(page.url().split('#')[1]).get('file'),newId); assert.equal(files.get(newId).name,originalName);
    console.log('Workbench: conflict recovery saves a copy without overwriting the newer file');
    await context.setOffline(true); await page.locator('#doc-title').fill('Offline edit'); await page.locator('#doc-title').dispatchEvent('change'); assert.ok((await page.locator('#save-status').textContent()).includes('Offline'));
    recoveryId=new URLSearchParams(page.url().split('#')[1]).get('file'); assert.equal(await page.evaluate(/** Complete page.evaluate; select json.parse.name. */ id=>JSON.parse(localStorage.getItem('studio-draft:'+id)).name,recoveryId),'Offline edit');
    await context.setOffline(false); await waitSaved(); assert.equal(files.get(recoveryId).name,'Offline edit');
    console.log('Workbench: offline drafts survive locally and save after reconnect');
    await page.locator('[data-tab="templates"]').click();await page.locator('#template-list [data-template="product-campaign"]').click();await page.locator("#studio-use-template").click();await waitSaved();
    await page.locator('[data-tab="resize"]').click();const beforeCampaign=files.get(recoveryId).data.pages.length;await page.locator('#studio-create-campaign').click();await waitSaved();
    const campaignPages=files.get(recoveryId).data.pages.slice(beforeCampaign);assert.equal(campaignPages.length,3);assert.ok(campaignPages.some(/** Check p.height against 1920. */ p=>p.height===1920));assert.ok(campaignPages.some(/** Check p.width against 559. */ p=>p.width===559));assert.equal(new Set(campaignPages.map(/** Select p.id. */ p=>p.id)).size,3);assert.ok(campaignPages.every(/** Compute some. */ p=>p.blocks.some(/** Check b.campaign role against hero. */ b=>b.campaignRole==='hero')));
    console.log('Campaign layouts: coordinated post/story/flyer preserve editable artwork and unique IDs');
    }
    if(process.env.STUDIO_MARKETING){
      await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});const auditSection=/** Compute audit section. */ async selector=>{const violations=await page.evaluate(/** Complete page.evaluate; transform the collection into result values. */ async s=>{const result=await axe.run(document.querySelector(s),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return result.violations.filter(/** Check membership in. */ v=>['serious','critical'].includes(v.impact)).map(/** Build a result with id, targets. */ v=>({id:v.id,targets:v.nodes.map(/** Select n.target. */ n=>n.target)}));},selector);assert.deepEqual(violations,[],selector+' accessibility');};

      await page.locator('[data-tab="templates"]').click();await page.locator('#workflow-start-guide').click();let guided=page.getByRole('dialog',{name:'Create a marketing campaign'});
      await guided.locator('[data-guide-kind]').selectOption('event');await guided.locator('[data-guide-name]').fill('Guided launch');await guided.locator('[data-guide-next]').click();await guided.locator('[data-guide-headline]').fill('A night\nworth sharing.');await guided.locator('[data-guide-price]').fill('R150');
      await guided.locator('[data-guide-media]').locator('..').locator('summary').click();await guided.locator('[data-media-grid] button').first().click();await guided.locator('[data-media-use]').click();await guided.locator('[data-guide-photo]').waitFor();await auditSection('.workflow-guide');
      await guided.locator('[data-guide-next]').click();await guided.locator('[data-guide-kit]').selectOption(kits[0].id);await guided.locator('[data-guide-next]').click();await guided.locator('[data-guide-back]').click();await guided.locator('[data-guide-back]').click();assert.equal(await guided.locator('[data-guide-headline]').inputValue(),'A night\nworth sharing.');await guided.locator('[data-guide-next]').click();await guided.locator('[data-guide-next]').click();
      await auditSection('.workflow-guide');
      for(let i=0;i<12;i++){await page.keyboard.press('Tab');assert.equal(await guided.evaluate(/** Complete guided.evaluate; check whether. */ el=>el.contains(document.activeElement)),true,'native guide traps keyboard focus');}
      await guided.locator('[data-guide-layout]').selectOption('reflow');await guided.locator('[data-guide-layout]').selectOption('fit');
      await guided.locator('[data-guide-next]').click();await guided.waitFor({state:'detached'});await waitSaved();const guidedId=new URLSearchParams(page.url().split('#')[1]).get('file');recoveryId=guidedId;const guidedDoc=files.get(guidedId).data;assert.equal(guidedDoc.pages.length,3);assert.ok(guidedDoc.pages.every(/** Compute some. */ p=>p.blocks.some(/** Check b.campaign role against logo. */ b=>b.campaignRole==='logo')));assert.ok(guidedDoc.pages.every(/** Check p.blocks.find.asset credit.provider against More Library / Test artist. */ p=>p.blocks.find(/** Check b.campaign role against hero. */ b=>b.campaignRole==='hero').assetCredit.provider==='More Library / Test artist'));assert.ok(mediaRequests.some(/** Compute starts with. */ path=>path.startsWith('/media/items')));
      const first=guidedDoc.pages[0],second=guidedDoc.pages[1],third=guidedDoc.pages[2];await page.locator('#page-list [data-page="'+second.id+'"]').click();await selectLayer(second.blocks.find(/** Check b.campaign role against headline. */ b=>b.campaignRole==='headline').id);await page.locator('#prop-lock').evaluate(/** Complete page.locator.evaluate; run node.closest. */ node=>node.closest('details').open=true);await page.locator('#prop-lock').click();await waitSaved();await page.locator('#page-list [data-page="'+first.id+'"]').click();await page.locator('[data-tab="resize"]').click();
      const before=copy(files.get(guidedId).data);await page.locator('#workflow-edit-campaign').click();const sync=page.getByRole('dialog',{name:'Edit campaign formats'});await sync.locator('[data-sync-enable="headline"]').check();await sync.locator('[data-sync-copy="headline"]').fill('Now booking.');await sync.locator('[data-sync-enable="price"]').check();await sync.locator('[data-sync-copy="price"]').fill('R99');await sync.locator('[data-sync-brand-enable]').check();await sync.locator('[data-sync-color]').fill('#234731');await sync.locator('[data-sync-page="'+third.id+'"]').uncheck();await sync.locator('[data-sync-preview]').click();assert.ok((await sync.locator('[data-sync-review]').textContent()).includes('1 locked'));await auditSection('dialog[open]');assert.equal(JSON.stringify(files.get(guidedId).data),JSON.stringify(before),'preview does not write changes');await sync.locator('[data-sync-apply]').click();await sync.waitFor({state:'detached'});await waitSaved();const updated=files.get(guidedId).data;assert.equal(updated.pages[0].blocks.find(/** Check b.campaign role against headline. */ b=>b.campaignRole==='headline').text,'Now booking.');assert.equal(updated.pages[1].blocks.find(/** Check b.campaign role against headline. */ b=>b.campaignRole==='headline').text,'A night\nworth sharing.');assert.equal(JSON.stringify(updated.pages[2]),JSON.stringify(before.pages[2]));await page.locator('#btn-undo').click();await waitSaved();assert.equal(JSON.stringify(files.get(guidedId).data),JSON.stringify(before));await page.locator('#btn-redo').click();await waitSaved();
      await page.locator('[data-tab="library"]').click();const lib=page.locator('#workflow-library-browser');await lib.locator('[data-media-shelf]').selectOption('textures');await lib.locator('[data-media-grid] button').first().click();await lib.locator('[data-media-save]').click();await page.waitForFunction(/** Complete page.waitForFunction; check membership in document.query selector.text content. */ ()=>document.querySelector('#workflow-library-browser [data-media-status]').textContent.includes('Saved to'));assert.ok(kits.some(/** Check i.kind against studio-media. */ i=>i.kind==='studio-media'));await page.locator('#workflow-placement').selectOption('background');await lib.locator('[data-media-use]').click();await page.waitForFunction(/** Complete page.waitForFunction; check document.query selector.text content against Asset ready. */ ()=>document.querySelector('#workflow-library-browser [data-media-status]').textContent==='Asset ready.');await waitSaved();assert.ok(files.get(guidedId).data.pages[0].blocks.some(/** Check b.layer name against Linen texture and check b.z index against 0. */ b=>b.layerName==='Linen texture'&&b.zIndex===0));
      await lib.locator('[data-media-search]').fill('fail');await lib.locator('[data-media-retry]').waitFor();await lib.locator('[data-media-search]').fill('');await lib.locator('[data-media-grid] button').first().waitFor();await lib.locator('[data-media-source]').selectOption('uploads');await lib.locator('[data-media-grid] button').first().waitFor();assert.ok(await lib.locator('[data-media-grid] button').count());await lib.locator('[data-media-source]').selectOption('saved');await lib.locator('[data-media-grid] button').first().click();await page.locator('#workflow-placement').selectOption('add');const fetches=mediaRequests.filter(/** Compute starts with. */ path=>path.startsWith('/media/file')).length;await lib.locator('[data-media-use]').click();await page.waitForFunction(/** Complete page.waitForFunction; check document.query selector.text content against Asset ready. */ ()=>document.querySelector('#workflow-library-browser [data-media-status]').textContent==='Asset ready.');await waitSaved();assert.equal(mediaRequests.filter(/** Compute starts with. */ path=>path.startsWith('/media/file')).length,fetches,'saved assets use owned snapshots rather than downloading from the online shelf again');
      await auditSection('[data-panel="library"]');await page.locator('[data-tab="templates"]').click();await page.locator('#workflow-start-guide').click();guided=page.getByRole('dialog',{name:'Create a marketing campaign'});await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});const audit=await page.evaluate(/** Complete page.evaluate; transform the collection into result values. */ async()=>{const result=await axe.run(document.querySelector('.workflow-guide'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return result.violations.filter(/** Check membership in. */ v=>['serious','critical'].includes(v.impact)).map(/** Build a result with id, targets. */ v=>({id:v.id,targets:v.nodes.map(/** Select n.target. */ n=>n.target)}));});assert.deepEqual(audit,[]);await page.keyboard.press('Escape');await guided.waitFor({state:'detached'});assert.equal(await page.locator('#workflow-start-guide').evaluate(/** Complete page.locator.evaluate; match el to document.active element. */ el=>el===document.activeElement),true);
      if(process.env.STUDIO_MARKETING_SCREENSHOT)await page.screenshot({path:process.env.STUDIO_MARKETING_SCREENSHOT});console.log('Marketing: guided creation with More Library and brand kit, reviewed campaign updates, locked/unchecked formats, undo, reusable uploads/assets, error recovery and keyboard/accessibility passed ('+engine+')');
    }
    if(process.env.STUDIO_STRESS){
      const stressPng=await page.evaluate(/** Complete page.evaluate; convert to data url. */ ()=>{const c=document.createElement('canvas');c.width=c.height=4096;const ctx=c.getContext('2d'),g=ctx.createLinearGradient(0,0,4096,4096);g.addColorStop(0,'#c9b9aa');g.addColorStop(1,'#495c52');ctx.fillStyle=g;ctx.fillRect(0,0,4096,4096);return c.toDataURL();});
      assets.set('/fixture-assets/stress.png',{mime:'image/png',bytes:Buffer.from(stressPng.split(',')[1],'base64')});
      const heavy=copy(files.get(recoveryId).data);heavy.pages=Array.from({length:20},/** Complete Array.from; build a result with id, name, width, height, background, blocks. */ (_,i)=>({id:'stress-'+i,name:'Stress '+(i+1),width:1080,height:1080,background:'#fff',blocks:Array.from({length:200},/** Complete Array.from; build a result with id, type, shapeKind, text, src, x. */ (_,j)=>({id:'stress-'+i+'-'+j,type:j%10===0?'image':j%3===0?'headline':'shape',shapeKind:'rect',text:'Layer '+j,src:j%10===0?origin+'/fixture-assets/stress.png':undefined,x:20+(j%10)*100,y:20+Math.floor(j/10)*50,width:80,height:40,fontSize:12,fontFamily:'Arial, sans-serif',color:'#222',fill:'#e7e2da',zIndex:j+1,sourceWidth:4096,sourceHeight:4096}))}));files.get(recoveryId).data=heavy;
      const started=Date.now();await page.reload();await page.locator('#page-stage .block[data-id="stress-0-1"]').waitFor();await page.waitForFunction(/** Complete page.waitForFunction; check document.query selector all.length against 20. */ ()=>document.querySelectorAll('#page-list>button').length===20);const loadMs=Date.now()-started;
      await selectLayer('stress-0-1');await page.evaluate(/** Complete page.evaluate; unfocus the supplied value. */ ()=>document.activeElement.blur());const before=await x('stress-0-1'),editStart=Date.now();await page.keyboard.press('ArrowRight');await page.waitForFunction(/** Complete page.waitForFunction; match parse float to value. */ value=>parseFloat(document.querySelector('#page-stage [data-id="stress-0-1"]').style.left)===value,before+1);const editMs=Date.now()-editStart;await waitSaved();
      assert.ok(loadMs<12000,'20-page / 4,000-layer project should load within the smoke-test budget');assert.ok(editMs<3000,'ordinary edits stay responsive in the stress document');
      // Unchanged page previews keep their DOM nodes and decoded images across edits.
      const thumb=await page.locator('#page-list button[data-page="stress-19"] .preview-inner').elementHandle();await page.keyboard.press('ArrowRight');assert.equal(await thumb.evaluate(/** Complete thumb.evaluate; select node.is connected. */ node=>node.isConnected),true);
      console.log('Performance: 20 pages, 4,000 layers and a shared 4K photo; load '+loadMs+' ms, edit '+editMs+' ms; unchanged previews reused');
    }
    assert.deepEqual(errors,[]);
    if(process.env.STUDIO_WORKBENCH_SCREENSHOT)await page.screenshot({path:process.env.STUDIO_WORKBENCH_SCREENSHOT});
  } finally { if(browser&&process.env.STUDIO_TRACE){const ctx=browser.contexts()[0];if(ctx)await ctx.tracing.stop({path:process.env.STUDIO_TRACE});}if(browser)await browser.close();server.closeAllConnections();await new Promise(/** Connect completion and rejection for the test studio workbench browser promise. */ resolve=>server.close(resolve)); }
})().catch(/** Handle a rejected test studio workbench browser operation. */ error=>{console.error(error);process.exitCode=1;});
