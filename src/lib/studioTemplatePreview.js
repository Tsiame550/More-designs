'use strict';
const crypto=require('crypto'),storage=require('./objectStorage');
const {buildDocumentHtml}=require('./studioExport'),{launchStudioBrowser}=require('./studioBrowser'),{packagedCover}=require('./studioTemplateCovers');
/** Compute resolved document. Returns doc. */
function resolvedDocument(content){const doc=JSON.parse(JSON.stringify(content.document));for(const page of doc.pages)for(const b of page.blocks){const image=content.images?.[b.templateSlot],text=content.text?.[b.templateSlot];if(b.type==='image'&&image?.src)b.src=image.src;if(b.text!=null&&text?.text!=null)b.text=text.text;}return doc;}
/** Compute failure. Returns a merged object. */
function failure(code,message,status=422,cause){return Object.assign(new Error(message),{code,status,cause});}
/** Save cover. */
async function saveCover(bytes,store){const filename=crypto.randomBytes(12).toString('hex')+'-studio-cover.png';try{const result=await store.putBuffer(bytes,filename,'image/png');return result.url||store.publicUrl(filename);}catch(error){throw failure('STUDIO_TEMPLATE_COVER_STORAGE','The cover rendered, but could not be saved. Check the server upload folder or object-storage configuration.',503,error);}}
/** Render cover. Returns the result of saveCover. */
async function renderCover(content,base,options={}){
 const doc=resolvedDocument(content),page=doc.pages[0],store=options.storage||storage;doc.pages=[page];let browser;
 try{browser=await(options.launchBrowser||launchStudioBrowser)();}catch(error){
  if(error.code==='STUDIO_BROWSER_UNAVAILABLE'){const cover=packagedCover(content);if(cover)return saveCover(cover,store);}throw error;
 }
 try{
  const origin=process.env.STUDIO_RENDER_BASE_URL||base;try{if(!['http:','https:'].includes(new URL(origin).protocol))throw Error('Invalid protocol');}catch(error){throw failure('STUDIO_TEMPLATE_BASE_URL','Set STUDIO_RENDER_BASE_URL to a reachable HTTP(S) app URL for cover images and fonts.',503,error);}
  const tab=await browser.newPage({viewport:{width:Math.ceil(page.width+48),height:Math.ceil(page.height+48)},deviceScaleFactor:Math.min(1,640/page.width,900/page.height)});
  await tab.route('https://fonts.googleapis.com/**',/** Complete tab.route; compute abort. */ route=>route.abort());
  try{await tab.setContent(buildDocumentHtml(doc,'Template cover',origin),{waitUntil:'networkidle',timeout:25000});}catch(error){throw failure('STUDIO_TEMPLATE_RENDER_TIMEOUT','Cover rendering could not finish. Check photo/font URLs and STUDIO_RENDER_BASE_URL, then retry.',422,error);}
  const assets=await tab.evaluate(/** Complete tab.evaluate; build a result with images, fonts. */ async()=>{await document.fonts.ready;const images=await Promise.all([...document.images].map(/** Build the formatted text. */ async image=>{try{await image.decode();if(!image.naturalWidth)throw Error('empty');return null;}catch(_){try{return new URL(image.src).pathname.slice(0,200);}catch(_){return 'photo';}}}));return {images:[...new Set(images.filter(Boolean))],fonts:[...document.fonts].filter(/** Check font.status against error. */ font=>font.status==='error').map(/** Select a bounded part of font.family. */ font=>font.family.slice(0,100))};});
  if(assets.images.length)throw failure('STUDIO_TEMPLATE_IMAGE_UNAVAILABLE','A photo could not load: '+assets.images.slice(0,3).join(', ')+'. Restore or replace it before publishing.');
  if(assets.fonts.length)throw failure('STUDIO_TEMPLATE_FONT_UNAVAILABLE','A font could not load: '+assets.fonts.slice(0,3).join(', ')+'. Upload the font again or choose another font.');
  let bytes;try{bytes=await tab.locator('.studio-page').first().screenshot({type:'png',timeout:20000});}catch(error){throw failure('STUDIO_TEMPLATE_SCREENSHOT_FAILED','The cover image could not be captured. Check the page dimensions and retry.',422,error);}
  return await saveCover(bytes,store);
 }finally{await browser.close().catch(/** Ignore this rejected optional operation. */ ()=>{});}
}
/** Compute cover failure response. Returns an object containing status, body. */
function coverFailureResponse(error){
 const allowed=['STUDIO_BROWSER_UNAVAILABLE','STUDIO_TEMPLATE_COVER_STORAGE','STUDIO_TEMPLATE_BASE_URL','STUDIO_TEMPLATE_RENDER_TIMEOUT','STUDIO_TEMPLATE_IMAGE_UNAVAILABLE','STUDIO_TEMPLATE_FONT_UNAVAILABLE','STUDIO_TEMPLATE_SCREENSHOT_FAILED'];
 if(!allowed.includes(error.code))return null;
 return {status:error.status||422,body:{error:error.message,code:error.code}};
}
module.exports={renderCover,resolvedDocument,coverFailureResponse};
