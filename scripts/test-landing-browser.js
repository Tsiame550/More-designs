'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');const root=path.resolve(__dirname,'..');let promoted=false;
const server=http.createServer(/** Complete http.createServer; run URL and res.setHeader. Accesses filesystem data and writes the HTTP response. */ (req,res)=>{
 const url=new URL(req.url,'http://localhost');const json=/** Compute json. Writes the HTTP response. */ data=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data));};
 res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Headers','*');if(req.method==='OPTIONS'){res.end();return;}
 if(url.pathname==='/auth/google'){res.statusCode=501;res.end();return;}
 if(url.pathname==='/auth/me'){json({user:{id:'designer',name:'Test <Designer>',plan:'pro'}});return;}
 if(url.pathname==='/announcements'){json({announcements:promoted?[{id:'notice-test',active:true,message:'New templates are here.',dismissible:true}]:[]});return;}
 if(url.pathname==='/advertisements'){json({advertisements:promoted?[{id:'promo-test',slot:'hero-media',active:true,type:'banner',image_url:'/img/landing/sol-golden-hour-preview.webp',name:'Studio collection'}]:[]});return;}
 if(url.pathname==='/templates'){json({templates:[]});return;}
 const filename=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
 if(filename.startsWith(root+path.sep)&&fs.existsSync(filename)&&fs.statSync(filename).isFile()){res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp'})[path.extname(filename)]||'application/octet-stream');res.end(fs.readFileSync(filename));return;}
 json({});
});
(/** Initialize the test landing browser module in its private scope. Accesses filesystem data. */ async()=>{
 await new Promise(/** Connect completion and rejection for the test landing browser promise. */ resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
  const context=await browser.newContext({viewport:{width:1440,height:1000}});
  await context.addInitScript(/** Complete context.addInitScript; run localStorage.setItem. Updates browser storage. */ ()=>{try{localStorage.setItem('more_cookie_consent','essential');}catch(_){}});
  await context.route('**/*',/** Complete context.route; compute abort. Performs a network request. */ route=>{const u=new URL(route.request().url());if(u.hostname==='localhost'&&u.port==='3001')return route.continue({url:origin+u.pathname+u.search});if(u.origin===origin||['data:','blob:'].includes(u.protocol))return route.continue();return route.abort();});
  const page=await context.newPage();const errors=[];page.on('pageerror',/** Handle pageerror for page. */ error=>errors.push(error.message));await page.goto(origin,{waitUntil:'networkidle'});
  assert.equal(await page.locator('h1').count(),1);assert.ok((await page.locator('h1').evaluate(/** Complete page.locator.evaluate; select get computed style.font family. */ n=>getComputedStyle(n).fontFamily)).includes('Arial'));
  assert.equal(await page.locator('link[href*="fonts.googleapis"]').count(),0,'no external display fonts');
  assert.equal(await page.locator('.hero-actions a').first().getAttribute('href'),'login.html?mode=signup');
  assert.equal(await page.locator('#nav-links a[href="pricing.html"]').getAttribute('href'),'pricing.html');
  assert.equal(await page.locator('.product-card').count(),3);
  await page.locator('footer').scrollIntoViewIfNeeded();
  await page.waitForFunction(/** Complete page.waitForFunction; compute every. */ ()=>[...document.querySelectorAll('.creation-showcase img,.product-visual img')].every(/** Select img.complete and check img.natural width against 0. */ img=>img.complete&&img.naturalWidth>0));
  await page.evaluate(/** Complete page.evaluate; compute scroll. */ ()=>window.scroll({top:0,behavior:'instant'}));
  if(process.env.LANDING_SCREENSHOTS){fs.mkdirSync(process.env.LANDING_SCREENSHOTS,{recursive:true});await page.screenshot({path:path.join(process.env.LANDING_SCREENSHOTS,'landing-desktop.png'),fullPage:true});}
  for(const width of [1440,1024,768,390,320]){await page.setViewportSize({width,height:844});assert.equal(await page.evaluate(/** Complete page.evaluate. */ ()=>document.documentElement.scrollWidth<=innerWidth+1),true,'no horizontal overflow at '+width);}
  await page.locator('#nav-toggle').click();assert.equal(await page.locator('#nav-toggle').getAttribute('aria-expanded'),'true');assert.ok(await page.locator('#nav-links').isVisible());
  await page.keyboard.press('Escape');assert.equal(await page.locator('#nav-toggle').getAttribute('aria-expanded'),'false');assert.equal(await page.evaluate(/** Complete page.evaluate; select document.active element.id. */ ()=>document.activeElement.id),'nav-toggle');
  await page.locator('#nav-toggle').click();await page.locator('#nav-links a[href="#features"]').click();assert.equal(await page.locator('#nav-toggle').getAttribute('aria-expanded'),'false');
  await page.setViewportSize({width:390,height:844});await page.evaluate(/** Complete page.evaluate; compute scroll. */ ()=>window.scroll({top:0,behavior:'instant'}));
  if(process.env.LANDING_SCREENSHOTS)await page.screenshot({path:path.join(process.env.LANDING_SCREENSHOTS,'landing-mobile.png'),fullPage:true});
  await page.evaluate(/** Complete page.evaluate; set item. Updates browser storage. */ ()=>localStorage.setItem('more_api_token','signed-in-test'));await page.reload({waitUntil:'networkidle'});
  assert.equal(await page.locator('#nav-actions a').count(),2);assert.equal(await page.locator('#nav-actions a').first().textContent(),'Test <Designer>');assert.equal(await page.locator('#nav-actions a').last().getAttribute('href'),'dashboard.html');
  promoted=true;await page.reload({waitUntil:'networkidle'});assert.ok(await page.locator('#ann-bar').isVisible());assert.ok(await page.locator('#hero-promo').isVisible());assert.ok(await page.locator('.creation-showcase').isVisible(),'admin media does not replace the product showcase');
  await page.locator('#ann-dismiss').click();await page.waitForFunction(/** Complete page.waitForFunction; exclude document.body.class list.contains. */ ()=>!document.body.classList.contains('has-announcement'));
  await page.reload({waitUntil:'networkidle'});assert.equal(await page.locator('#ann-bar').isVisible(),false,'announcement dismissal persists');
  assert.deepEqual(errors,[]);console.log('Landing: sans-serif typography, loaded artwork, CTA/pricing routes, five responsive widths, keyboard mobile menu, signed-in navigation, admin media and persistent announcement dismissal passed');
 }finally{if(browser)await browser.close();server.closeAllConnections();await new Promise(/** Connect completion and rejection for the test landing browser promise. */ resolve=>server.close(resolve));}
})().catch(/** Handle a rejected test landing browser operation. */ error=>{console.error(error);process.exitCode=1;});
