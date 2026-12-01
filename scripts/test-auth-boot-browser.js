'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');const root=path.resolve(__dirname,'..');let releaseAuth,releaseFiles;
const authGate=new Promise(/** Connect completion and rejection for the test auth boot browser promise. */ resolve=>releaseAuth=resolve),filesGate=new Promise(/** Connect completion and rejection for the test auth boot browser promise. */ resolve=>releaseFiles=resolve);
let authSeenResolve,filesSeenResolve;const authSeen=new Promise(/** Connect completion and rejection for the test auth boot browser promise. */ resolve=>authSeenResolve=resolve),filesSeen=new Promise(/** Connect completion and rejection for the test auth boot browser promise. */ resolve=>filesSeenResolve=resolve);
const server=http.createServer(/** Complete http.createServer; run URL and res.setHeader. Accesses filesystem data and writes the HTTP response. */ async(req,res)=>{
 const u=new URL(req.url,'http://localhost');res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Headers','*');
 const json=/** Compute json. Writes the HTTP response. */ d=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(d));};
 if(req.method==='OPTIONS'){res.end();return;}
 if(u.pathname==='/auth/google'){res.statusCode=501;res.end();return;}
 const user={id:'boot-user',name:'Creative User',email:'creative@example.test',plan:'pro'};
 if(u.pathname==='/auth/login'){json({token:'boot-test',user});return;}
 if(u.pathname==='/auth/me'){authSeenResolve();await authGate;json({user});return;}
 if(u.pathname==='/files'){filesSeenResolve();await filesGate;json({files:[]});return;}
 const file=path.resolve(root,'.'+decodeURIComponent(u.pathname));
 if(file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile()){res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));return;}
 json({ok:true,files:[],templates:[],notifications:[],items:[],teams:[],assets:[],unread_count:0});
});
(/** Initialize the test auth boot browser module in its private scope. */ async()=>{
 await new Promise(/** Connect completion and rejection for the test auth boot browser promise. */ r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
  const context=await browser.newContext();await context.route('**/*',/** Complete context.route; compute abort. Performs a network request. */ route=>{const u=new URL(route.request().url());if(u.hostname==='localhost'&&u.port==='3001')return route.continue({url:origin+u.pathname+u.search});if(u.origin===origin||['data:','blob:'].includes(u.protocol))return route.continue();return route.abort();});
  const page=await context.newPage();const errors=[];page.on('pageerror',/** Handle pageerror for page. */ e=>errors.push(e.message));
  await page.goto(origin+'/login.html?mode=signin');await page.locator('#signin-email').fill('creative@example.test');await page.locator('#signin-pw').fill('example-password');
  await page.locator('#signin-submit').click();await page.waitForURL('**/dashboard.html');await authSeen;
  const splash=page.locator('#sv-boot-splash');assert.ok(await splash.isVisible(),'loader persists while the session is checked');
  assert.equal(await page.locator('.more-boot-pendulum').evaluate(/** Complete page.locator.evaluate; select get computed style.animation name. */ n=>getComputedStyle(n).animationName),'more-boot-swing');
  assert.equal(await page.locator('.more-boot-pendulum').evaluate(/** Complete page.locator.evaluate; select get computed style.animation iteration count. */ n=>getComputedStyle(n).animationIterationCount),'infinite');
  const first=await page.locator('.more-boot-pendulum').evaluate(/** Complete page.locator.evaluate; select get computed style.transform. */ n=>getComputedStyle(n).transform);
  await page.waitForFunction(/** Complete page.waitForFunction; exclude matching get computed style.transform and t. */ t=>getComputedStyle(document.querySelector('.more-boot-pendulum')).transform!==t,first);
  releaseAuth();await filesSeen;assert.ok(await splash.isVisible(),'loader remains while workspace files are pending');releaseFiles();
  await splash.waitFor({state:'hidden'});assert.equal(await page.evaluate(/** Complete page.evaluate; read item. */ ()=>sessionStorage.getItem('more_preparing')),null);
  await page.clock.install();await page.evaluate(/** Complete page.evaluate; show the supplied value. */ ()=>moreBoot.show());await page.clock.fastForward(20000);
  assert.ok(await splash.isVisible(),'slow work is not cut off by a fixed splash timeout');
  await page.evaluate(/** Complete page.evaluate; run moreBoot.hide and moreBoot.show. */ ()=>{moreBoot.hide();moreBoot.hide();moreBoot.show();});await page.clock.fastForward(500);
  assert.ok(await splash.isVisible(),'an earlier fade cannot hide a new load');
  await page.evaluate(/** Complete page.evaluate; hide the supplied value. */ ()=>moreBoot.hide());await page.clock.fastForward(300);assert.equal(await splash.isVisible(),false);
  await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(/** Complete page.evaluate; show the supplied value. */ ()=>moreBoot.show());
  assert.equal(await page.locator('.more-boot-pendulum').evaluate(/** Complete page.locator.evaluate; select get computed style.animation name. */ n=>getComputedStyle(n).animationName),'none');
  assert.equal(await splash.getAttribute('aria-busy'),'true');await page.evaluate(/** Complete page.evaluate; hide the supplied value. */ ()=>moreBoot.hide());await page.clock.fastForward(1);assert.equal(await splash.isVisible(),false);
  assert.deepEqual(errors,[]);console.log('Auth loader: successful sign-in, animated cube, session/files readiness, no fixed cutoff, safe repeated show/hide and reduced-motion accessibility passed');
 }finally{releaseAuth();releaseFiles();if(browser)await browser.close();server.closeAllConnections();await new Promise(/** Connect completion and rejection for the test auth boot browser promise. */ r=>server.close(r));}
})().catch(/** Handle a rejected test auth boot browser operation. */ e=>{console.error(e);process.exitCode=1;});
