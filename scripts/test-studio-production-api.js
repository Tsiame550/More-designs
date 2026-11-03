'use strict';
// Requires a disposable database and a backend connected to that same database.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { PDFDocument } = require('pdf-lib');
const AdmZip = require('adm-zip');
const { chromium } = require('playwright');
const db = require('../src/lib/db');
const { sign } = require('../src/lib/jwt');
const base = process.env.STUDIO_TEST_BASE_URL || 'http://127.0.0.1:3005';
assert.ok(new URL(process.env.DATABASE_URL).pathname.startsWith('/studio_production_check_'), 'Refuse any database not explicitly created for disposable Studio production checks');
const root = path.resolve(__dirname, '..');
(async () => {
  await db.init();
  const user = 'studio-production-' + Date.now();
  await db.run('INSERT INTO users (id,email,name,plan,email_verified) VALUES (?,?,?,?,?)', [user, user + '@example.test', 'Production test', 'pro', 1]);
  const session = sign(user);
  await db.run('INSERT INTO sessions (id,user_id,jwt_jti,expires_at) VALUES (?,?,?,?)', [user, user, session.jti, session.expiresAt]);
  async function request(p, opts) {
    const response = await fetch(base + p, Object.assign({}, opts, { headers: Object.assign({ Authorization: 'Bearer ' + session.token }, opts && opts.headers) }));
    if (!response.ok) throw new Error(p + ' ' + response.status + ': ' + await response.text());
    return response;
  }
  const post = (p, data) => request(p, { method: 'POST', headers: { 'Content-Type':'application/json' }, body:JSON.stringify(data) });
  const fontFile = process.env.STUDIO_TEST_FONT || '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';
  const upload = new FormData(); upload.append('file', new Blob([fs.readFileSync(fontFile)], { type:'font/ttf' }), 'StudioTest.ttf');
  const asset = (await (await request('/assets', { method:'POST', body:upload })).json()).asset;
  const fontUrl = new URL(asset.url, base).href;
  const document = { product:'studio', designType:'Test', version:1, masters:[], textStyles:[], customFonts:[{ id:'test', family:'StudioProductionTest', label:'Studio test', stack:'"StudioProductionTest", sans-serif', dataUrl:fontUrl }], pages:[
    { id:'p1', name:'First', width:320, height:240, background:'#fff', blocks:[{ id:'circle', type:'shape', shapeKind:'ellipse', x:90, y:60, width:100, height:100, fill:'#f15d3b', zIndex:1 }] },
    { id:'p2', name:'Second', width:600, height:400, background:'#f5e8d6', blocks:[{ id:'text', type:'headline', x:40, y:60, width:500, height:100, text:'Embedded font test', fontFamily:'"StudioProductionTest", sans-serif', fontSize:32, color:'#20211e', zIndex:1 }] },
  ] };
  const created = await (await post('/files', { name:'Studio production fixture', kind:'studio', data:document })).json(), id = created.file.id;
  const png = Buffer.from(await (await request('/files/' + id + '/export/image?format=png&page=p1&scale=2&transparent=1')).arrayBuffer());
  assert.equal(png.readUInt32BE(16), 640); assert.equal(png.readUInt32BE(20), 480);
  const browser = await chromium.launch({ headless:true, executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined), args:['--no-sandbox'] });
  try {
    const page = await browser.newPage();
    const pixel = await page.evaluate(async src => { const image=new Image();image.src=src;await image.decode();const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);return { corner:[...ctx.getImageData(0,0,1,1).data], center:[...ctx.getImageData(280,220,1,1).data] }; }, 'data:image/png;base64,' + png.toString('base64'));
    assert.equal(pixel.corner[3],0); assert.equal(pixel.center[3],255);
  } finally { await browser.close(); }
  console.log('Production API: 2× PNG has transparent outside pixels and opaque artwork');
  const zip = new AdmZip(Buffer.from(await (await request('/files/' + id + '/export/image?format=png&pages=p1,p2')).arrayBuffer())); assert.equal(zip.getEntries().length,2); assert.equal(zip.readFile('page-2.png').readUInt32BE(16),600);
  console.log('Production API: selected image pages export as a valid ZIP');
  const selectedPdf = await PDFDocument.load(await (await request('/files/' + id + '/export/pdf?sync=1&pages=p2')).arrayBuffer()); assert.equal(selectedPdf.getPageCount(),1); assert.ok(Math.abs(selectedPdf.getPage(0).getWidth()-450)<1);
  const mixedBuffer = Buffer.from(await (await request('/files/' + id + '/export/pdf?sync=1&pages=p1,p2')).arrayBuffer());
  const mixed = await PDFDocument.load(mixedBuffer); assert.equal(mixed.getPageCount(),2); assert.ok(Math.abs(mixed.getPage(0).getWidth()-240)<1); assert.ok(Math.abs(mixed.getPage(1).getWidth()-450)<1);
  const pdfPath = path.join('/tmp', user + '.pdf'); fs.writeFileSync(pdfPath,mixedBuffer);
  const fonts = execFileSync('pdffonts',[pdfPath],{encoding:'utf8'}); assert.ok(/DejaVuSans.*yes\s+yes/i.test(fonts),'custom font is embedded and subset'); fs.unlinkSync(pdfPath);
  console.log('Production API: selected/mixed PDF sizes and embedded custom fonts verified');
  const bleed = await PDFDocument.load(await (await request('/files/' + id + '/export/pdf?sync=1&pages=p1&marks=1&bleed=12')).arrayBuffer());
  assert.ok(Math.abs(bleed.getPage(0).getWidth()-258)<1); assert.equal(bleed.getPage(0).getTrimBox().width,240); assert.equal(bleed.getPage(0).getTrimBox().x,9);
  console.log('Production API: bleed, crop marks and PDF trim/bleed boxes verified');
  const kit = await (await post('/library',{name:'Production brand kit',kind:'studio-brand-kit',payload:{brand:{name:'Test',color:'#7253c9',logo:asset.url,contact:'555 0101'},fonts:document.customFonts}})).json();
  assert.ok((await (await request('/library')).json()).items.some(item=>item.id===kit.item.id));
  await post('/files/'+id+'/versions',{label:'Production check'});const versions=(await (await request('/files/'+id+'/versions')).json()).versions;assert.ok(versions.some(version=>version.label==='Production check'));
  const snapshot=(await (await request('/files/'+id+'/versions/'+versions[0].id)).json()).version;assert.equal(snapshot.data.pages.length,2);
  const anonymous=await fetch(base+'/files/'+id+'/export/image?format=png');assert.equal(anonymous.status,401);
  console.log('Production API: authenticated account brand kits, version snapshots, and export access checks passed');
  process.exit(0);
})().catch(error=>{console.error(error);process.exit(1);});
