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
(/** Initialize the test studio production api module in its private scope. Performs a network request and accesses database state and accesses filesystem data. */ async () => {
  await db.init();
  const user = 'studio-production-' + Date.now();
  await db.run('INSERT INTO users (id,email,name,plan,email_verified) VALUES (?,?,?,?,?)', [user, user + '@example.test', 'Production test', 'pro', 1]);
  const session = sign(user);
  await db.run('INSERT INTO sessions (id,user_id,jwt_jti,expires_at) VALUES (?,?,?,?)', [user, user, session.jti, session.expiresAt]);
  /** Request p and opts. Returns response. Performs a network request. */
  async function request(p, opts) {
    const response = await fetch(base + p, Object.assign({}, opts, { headers: Object.assign({ Authorization: 'Bearer ' + session.token }, opts && opts.headers) }));
    if (!response.ok) throw new Error(p + ' ' + response.status + ': ' + await response.text());
    return response;
  }
  const post = /** Compute post. Returns the result of request. */ (p, data) => request(p, { method: 'POST', headers: { 'Content-Type':'application/json' }, body:JSON.stringify(data) });
  const fontFile = process.env.STUDIO_TEST_FONT || '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';
  const upload = new FormData(); upload.append('file', new Blob([fs.readFileSync(fontFile)], { type:'font/ttf' }), 'StudioTest.ttf');
  const asset = (await (await request('/assets', { method:'POST', body:upload })).json()).asset;
  const fontUrl = new URL(asset.url, base).href;
  const document = { product:'studio', designType:'Test', version:1, masters:[], textStyles:[], customFonts:[{ id:'test', family:'StudioProductionTest', label:'Studio test', stack:'"StudioProductionTest", sans-serif', dataUrl:fontUrl }], pages:[
    { id:'p1', name:'First', width:320, height:240, background:'#fff', blocks:[{ id:'circle', type:'shape', shapeKind:'ellipse', x:90, y:60, width:100, height:100, fill:'#f15d3b', zIndex:1 }] },
    { id:'p2', name:'Second', width:600, height:400, background:'#f5e8d6', blocks:[{ id:'text', type:'headline', x:40, y:60, width:500, height:100, text:'Embedded font test', fontFamily:'"StudioProductionTest", sans-serif', fontSize:32, color:'#20211e', zIndex:1 }] },
  ] };
  document.pages[0].blocks.push({id:'masked',type:'image',x:200,y:0,width:100,height:100,src:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="red"/></svg>'),layerMask:{width:100,height:100,strokes:[{polygon:true,reveal:false,points:[[0,0],[.5,0],[.5,1],[0,1]]}]},creativeEffects:{shadow:true,x:0,y:5,softness:3,color:'#00000066'},zIndex:2});
  const created = await (await post('/files', { name:'Studio production fixture', kind:'studio', data:document })).json(), id = created.file.id;
  const png = Buffer.from(await (await request('/files/' + id + '/export/image?format=png&page=p1&scale=2&transparent=1')).arrayBuffer());
  assert.equal(png.readUInt32BE(16), 640); assert.equal(png.readUInt32BE(20), 480);
  const browser = await chromium.launch({ headless:true, executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined), args:['--no-sandbox'] });
  try {
    const page = await browser.newPage();
    const pixel = await page.evaluate(/** Complete page.evaluate; build a result with masked, revealed, corner, center. */ async src => { const image=new Image();image.src=src;await image.decode();const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);return { masked:[...ctx.getImageData(420,50,1,1).data], revealed:[...ctx.getImageData(580,50,1,1).data], corner:[...ctx.getImageData(0,0,1,1).data], center:[...ctx.getImageData(280,220,1,1).data] }; }, 'data:image/png;base64,' + png.toString('base64'));
    assert.equal(pixel.corner[3],0); assert.equal(pixel.center[3],255); assert.equal(pixel.masked[3],0); assert.equal(pixel.revealed[3],255);
    const alpha=await page.evaluate(/** Complete page.evaluate; convert to data url. */ ()=>{const c=document.createElement('canvas');c.width=c.height=100;const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(75,0,25,100);return c.toDataURL();});
    const cutoutDoc={product:'studio',pages:[{id:'cutout',width:100,height:100,background:'#fff',blocks:[{id:'subject',type:'image',x:0,y:0,width:100,height:100,src:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="red"/></svg>'),layerMask:{width:100,height:100,subject:{dataUrl:alpha,width:100,height:100},strokes:[]},photoAdjustments:{exposure:-1,temperature:50}}]}],masters:[],textStyles:[]};
    const cutoutFile=(await (await post('/files',{name:'Subject/lighting export fixture',kind:'studio',data:cutoutDoc})).json()).file;
    const cutoutPng=Buffer.from(await (await request('/files/'+cutoutFile.id+'/export/image?format=png&transparent=1')).arrayBuffer());
    const cutoutPdf=Buffer.from(await (await request('/files/'+cutoutFile.id+'/export/pdf?sync=1')).arrayBuffer());
    const tmpBase=path.join('/tmp',user+'-cutout');fs.writeFileSync(tmpBase+'.pdf',cutoutPdf);
    try{
      execFileSync('pdftoppm',['-singlefile','-scale-to-x','100','-scale-to-y','100','-png',tmpBase+'.pdf',tmpBase],{stdio:'pipe'});
      const sample=/** Compute sample. Returns the result of page.evaluate. */ async bytes=>page.evaluate(/** Complete page.evaluate; build a result with hidden, visible. */ async base64=>{const image=new Image();image.src='data:image/png;base64,'+base64;await image.decode();const c=document.createElement('canvas');c.width=image.width;c.height=image.height;const ctx=c.getContext('2d');ctx.drawImage(image,0,0);return {hidden:[...ctx.getImageData(20,50,1,1).data],visible:[...ctx.getImageData(90,50,1,1).data]};},bytes.toString('base64'));
      const raster=await sample(cutoutPng),pdfRaster=await sample(fs.readFileSync(tmpBase+'.png'));assert.equal(raster.hidden[3],0);assert.deepEqual(pdfRaster.hidden,[255,255,255,255]);assert.ok(Math.abs(raster.visible[0]-138)<=2);assert.ok(Math.abs(raster.visible[0]-pdfRaster.visible[0])<=3);assert.equal(raster.visible[1],0);
      console.log('Production API: subject alpha and reversible lighting match between PNG and rasterized PDF');
    }finally{for(const ext of ['.pdf','.png'])if(fs.existsSync(tmpBase+ext))fs.unlinkSync(tmpBase+ext);}
    for(const resource of ['/models/studio/u2netp.onnx','/vendor/studio-onnx/1.22.0/ort.wasm.min.js','/vendor/studio-onnx/1.22.0/ort-wasm-simd-threaded.wasm'])assert.equal((await request(resource,{method:'HEAD'})).status,200);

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
  assert.ok((await (await request('/library')).json()).items.some(/** Match item.id to kit.item.id. */ item=>item.id===kit.item.id));
  const shelf=(await(await request('/media/items?category=textures&q=linen')).json()).items[0];assert.ok(shelf);const libraryFile=await(await request(shelf.src)).blob();const libraryUpload=new FormData();libraryUpload.append('file',libraryFile,'linen.svg');const imported=(await(await request('/assets',{method:'POST',body:libraryUpload})).json()).asset;
  const media={name:shelf.name,src:imported.url,width:shelf.width,height:shelf.height,vector:true,owned:true,credit:{provider:shelf.credit,meta:shelf.meta||{},name:shelf.name}};
  const reusable=(await(await post('/library',{name:shelf.name,kind:'studio-media',payload:{media}})).json()).item;const ownItems=(await(await request('/library')).json()).items;assert.equal(ownItems.find(/** Match i.id to reusable.id. */ i=>i.id===reusable.id).payload.media.src,imported.url);assert.ok((await(await request('/assets?type=image')).json()).assets.some(/** Match a.id to imported.id. */ a=>a.id===imported.id));
  const workflow=require('../js/studio-workflow-data'),campaign=workflow.draft({kind:'product',name:'Guided API campaign',headline:'A real campaign.',price:'R199',brand:{name:'More test',color:'#234731',font:'Arial, sans-serif'},photo:media,formats:['square','story','flyer']});const campaignFile=(await(await post('/files',{name:'Guided API campaign',kind:'studio',data:campaign})).json()).file;const savedCampaign=(await(await request('/files/'+campaignFile.id)).json()).file;
  const review=workflow.plan(savedCampaign.data,savedCampaign.data.pages[0].id,{copy:{price:'R149'}});workflow.apply(savedCampaign.data,review);await request('/files/'+campaignFile.id,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:savedCampaign.name,data:savedCampaign.data,revision:savedCampaign.revision||1})});const updatedCampaign=(await(await request('/files/'+campaignFile.id)).json()).file.data;assert.equal(updatedCampaign.pages.length,3);assert.ok(updatedCampaign.pages.every(/** Check p.blocks.find.text against R149. */ p=>p.blocks.find(/** Check b.campaign role against price. */ b=>b.campaignRole==='price').text==='R149'));assert.ok(updatedCampaign.pages.every(/** Match p.blocks.find.asset credit.provider to shelf.credit. */ p=>p.blocks.find(/** Check b.campaign role against hero. */ b=>b.campaignRole==='hero').assetCredit.provider===shelf.credit));
  console.log('Production API: real More Library texture imports, reusable account assets, guided campaigns and reviewed price edits persist');
  await post('/files/'+id+'/versions',{label:'Production check'});const versions=(await (await request('/files/'+id+'/versions')).json()).versions;assert.ok(versions.some(/** Check version.label against Production check. */ version=>version.label==='Production check'));
  const snapshot=(await (await request('/files/'+id+'/versions/'+versions[0].id)).json()).version;assert.equal(snapshot.data.pages.length,2);
  const anonymous=await fetch(base+'/files/'+id+'/export/image?format=png');assert.equal(anonymous.status,401);
  console.log('Production API: authenticated account brand kits, version snapshots, and export access checks passed');
  process.exit(0);
})().catch(/** Handle a rejected test studio production api operation; run process.exit. */ error=>{console.error(error);process.exit(1);});
