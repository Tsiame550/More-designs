'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),storage=require('./objectStorage');
const {buildDocumentHtml}=require('./studioExport');
function resolvedDocument(content){const doc=JSON.parse(JSON.stringify(content.document));for(const page of doc.pages)for(const b of page.blocks){const image=content.images?.[b.templateSlot],text=content.text?.[b.templateSlot];if(b.type==='image'&&image?.src)b.src=image.src;if(b.text!=null&&text?.text!=null)b.text=text.text;}return doc;}
async function renderCover(content,base){
 const doc=resolvedDocument(content),page=doc.pages[0],{chromium}=require('playwright');doc.pages=[page];
 const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),args:['--no-sandbox']});
 try{const tab=await browser.newPage({viewport:{width:Math.ceil(page.width+48),height:Math.ceil(page.height+48)},deviceScaleFactor:Math.min(1,640/page.width,900/page.height)});await tab.route('https://fonts.googleapis.com/**',route=>route.abort());await tab.setContent(buildDocumentHtml(doc,'Template cover',base),{waitUntil:'networkidle',timeout:25000});await tab.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(async image=>{await image.decode();if(!image.naturalWidth)throw new Error('An image is unavailable.');}));if([...document.fonts].some(font=>font.status==='error'))throw new Error('A template font could not load.');});const bytes=await tab.locator('.studio-page').first().screenshot({type:'png',timeout:20000});const filename=crypto.randomBytes(12).toString('hex')+'-studio-cover.png',local=path.join(storage.uploadsDir(),filename);fs.writeFileSync(local,bytes);await storage.putFile(local,filename,'image/png');return storage.publicUrl(filename);
 }finally{await browser.close();}
}
module.exports={renderCover,resolvedDocument};
