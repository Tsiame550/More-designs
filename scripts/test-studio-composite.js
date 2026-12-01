'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');
const C = require('../js/studio-composite');
const { buildDocumentHtml } = require('../src/lib/studioExport');
const shapes = require('../js/studio-shapes');
const mask = {width:100,height:100,baseHidden:false,strokes:[{polygon:true,reveal:false,points:[[0,0],[.5,0],[.5,1],[0,1]]}]};
assert.ok(C.maskSvg(mask).includes('mask-type:luminance'));
assert.equal(C.maskUrl({layerMask:mask,maskDisabled:true}),'');
assert.ok(!C.effectCss({creativeEffects:{shadow:true,color:'red;position:fixed'}}).includes('position:fixed'));
assert.ok(C.effectCss({flipX:true,skewY:10,rotation:30}).includes('rotate(30deg) skew(0deg,10deg) scale(-1,1)'));
const gradient=shapes.renderShapeSvg({id:'gradient',type:'shape',shapeKind:'rect',width:100,height:100,gradientFill:{from:'#ff0000',to:'#0000ff',angle:90}});assert.ok(gradient.includes('linearGradient'));
(/** Initialize the test studio composite module in its private scope. Accesses filesystem data. */ async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),args:['--no-sandbox']});
 try {
  const page=await browser.newPage({viewport:{width:200,height:200},deviceScaleFactor:1});
  await page.route('https://fonts.googleapis.com/**',/** Complete page.route; compute abort. */ route=>route.abort());
  const src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="red"/></svg>');
  /** Compute pixels. Returns the result of page.evaluate. */
  async function pixels(m){
   const html=buildDocumentHtml({pages:[{id:'p',width:100,height:100,background:'#ffffff',blocks:[{id:'photo',type:'image',x:0,y:0,width:100,height:100,src,layerMask:m}]}]},'Mask test','http://localhost');
   await page.setContent(html,{waitUntil:'networkidle'});
   await page.addStyleTag({content:'.studio-wrap{padding:0!important;gap:0!important;align-items:flex-start!important}.studio-page{margin:0!important;box-shadow:none!important}'});
   const locator=page.locator('.studio-page'); const png=await locator.screenshot();
   return page.evaluate(/** Complete page.evaluate; build a result tuple. */ async b64=>{const image=new Image();image.src='data:image/png;base64,'+b64;await image.decode();const c=document.createElement('canvas');c.width=image.width;c.height=image.height;const ctx=c.getContext('2d');ctx.drawImage(image,0,0);return [...[10,25,49,75,90].map(/** Build a result tuple. */ x=>[...ctx.getImageData(x,50,1,1).data])];},png.toString('base64'));
  }
  const cut=await pixels(mask);assert.deepEqual(cut[0].slice(0,3),[255,255,255]);assert.deepEqual(cut[4].slice(0,3),[255,0,0]);
  const reveal=await pixels({...mask,strokes:mask.strokes.concat({polygon:true,reveal:true,points:[[0,0],[.2,0],[.2,1],[0,1]]})});assert.deepEqual(reveal[0].slice(0,3),[255,0,0]);assert.deepEqual(reveal[1].slice(0,3),[255,255,255]);
  const feather=await pixels({...mask,feather:5});assert.ok(feather[2][1]>20&&feather[2][1]<240,'edge has partial transparency, not a hard cut');
  const inverted=await pixels({...mask,inverted:true});assert.deepEqual(inverted[0].slice(0,3),[255,0,0]);assert.deepEqual(inverted[4].slice(0,3),[255,255,255]);
  const diluted=await pixels({...mask,density:.5});assert.ok(Math.abs(diluted[0][1]-128)<3);assert.deepEqual(diluted[4].slice(0,3),[255,0,0]);
  const faded=await pixels({width:100,height:100,strokes:[],fade:'right'});assert.ok(faded[0][1]<40&&faded[4][1]>220,'gradient fades continuously toward transparency');
  const semi=await pixels({width:100,height:100,strokes:[{polygon:true,reveal:false,opacity:.5,points:[[0,0],[.5,0],[.5,1],[0,1]]}]});assert.ok(Math.abs(semi[0][1]-128)<3);
  const softBrush=await pixels({width:100,height:100,strokes:[{points:[[.3,.5],[.7,.5]],size:20,softness:5,reveal:false}]});assert.ok(softBrush[2][1]>220,'horizontal soft brush remains visible');assert.ok(softBrush[1][1]>softBrush[0][1]+50&&softBrush[1][1]<softBrush[2][1]-20,'soft brush has gradual falloff '+JSON.stringify(softBrush));
  const mixedEdges=await pixels({width:100,height:100,feather:0,strokes:[
    {polygon:true,reveal:false,softness:0,points:[[0,0],[.25,0],[.25,1],[0,1]]},
    {polygon:true,reveal:false,softness:5,points:[[.5,0],[1,0],[1,1],[.5,1]]}
  ]});
  assert.deepEqual(mixedEdges[0].slice(0,3),[255,255,255]);
  assert.deepEqual(mixedEdges[1].slice(0,3),[255,0,0],'the hard edge stays crisp beside an independently softened selection');
  assert.ok(mixedEdges[2][1]>20 && mixedEdges[2][1]<240,'the neighboring selection has a soft exported edge');
  const gray='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="#808080"/></svg>');
  const grade={temperature:-60,tint:20};await page.setContent(buildDocumentHtml({pages:[{id:'grade',width:100,height:100,background:'#fff',blocks:[{id:'graded',type:'image',x:0,y:0,width:100,height:100,src:gray,photoAdjustments:grade}]}]},'Color test','http://localhost'),{waitUntil:'networkidle'});const gradedPng=await page.locator('.studio-page').screenshot();const graded=await page.evaluate(/** Complete page.evaluate; build a result tuple. */ async base64=>{const image=new Image();image.src='data:image/png;base64,'+base64;await image.decode();const c=document.createElement('canvas');c.width=c.height=100;const ctx=c.getContext('2d');ctx.drawImage(image,0,0);return [...ctx.getImageData(50,50,1,1).data];},gradedPng.toString('base64'));const expected=C.adjustPixel([128/255,128/255,128/255],{photoAdjustments:grade});for(let i=0;i<3;i++)assert.ok(Math.abs(graded[i]-expected[i]*255)<=2,JSON.stringify({graded,expected}));assert.ok(graded[2]>graded[0],'cool temperature boosts blue relative to red without rotating hues');
  const wide='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100"><rect width="200" height="100" fill="blue"/></svg>');await page.setContent(buildDocumentHtml({pages:[{id:'fit',width:100,height:100,background:'#fff',blocks:[{id:'fit-image',type:'image',x:0,y:0,width:100,height:100,src:wide,objectFit:'contain'}]}]},'Image fit','http://localhost'),{waitUntil:'networkidle'});const fitShot=await page.locator('.studio-page').screenshot();const fit=await page.evaluate(/** Complete page.evaluate; build a result tuple. */ async b64=>{const img=new Image();img.src='data:image/png;base64,'+b64;await img.decode();const c=document.createElement('canvas');c.width=c.height=100;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);return [[...ctx.getImageData(50,10,1,1).data],[...ctx.getImageData(50,50,1,1).data]];},fitShot.toString('base64'));assert.deepEqual(fit[0],[255,255,255,255]);assert.deepEqual(fit[1],[0,0,255,255]);
  const portrait='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="200"><rect width="100" height="200" fill="green"/><rect width="100" height="20" fill="blue"/><rect y="180" width="100" height="20" fill="red"/></svg>');
  await page.setContent(buildDocumentHtml({pages:[{id:'full-photo',width:100,height:100,background:'#fff',blocks:[{id:'portrait',type:'image',x:0,y:0,width:100,height:100,src:portrait,crop:null,objectFit:'contain'}]}]},'Whole photo','http://localhost'),{waitUntil:'networkidle'});
  const fullPhoto=await page.locator('.studio-page').screenshot();
  const edges=await page.evaluate(async base64=>{
    const image=new Image();image.src='data:image/png;base64,'+base64;await image.decode();
    const canvas=document.createElement('canvas');canvas.width=canvas.height=100;const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
    return [Array.from(ctx.getImageData(50,3,1,1).data),Array.from(ctx.getImageData(50,96,1,1).data)];
  },fullPhoto.toString('base64'));
  assert.deepEqual(edges[0],[0,0,255,255],'whole-photo export preserves the top of a portrait');
  assert.deepEqual(edges[1],[255,0,0,255],'whole-photo export preserves the bottom too');
  const cutoutPixels=await pixels({width:100,height:100,baseHidden:true,strokes:[{polygon:true,reveal:true,points:[[.25,.25],[.75,.25],[.75,.75],[.25,.75]]}]});
  assert.deepEqual(cutoutPixels[0].slice(0,3),[255,255,255],'pixels outside the kept area are transparent over white');
  assert.deepEqual(cutoutPixels[2].slice(0,3),[255,0,0],'the cutout retains original image pixels inside');
  console.log('Composite: exported pixels confirm hide/reveal, inversion, density, gradient fades, brush opacity and soft edges; transforms and safe effect values passed');
 }finally{await browser.close();}
})().catch(/** Handle a rejected test studio composite operation. */ error=>{console.error(error);process.exitCode=1;});
