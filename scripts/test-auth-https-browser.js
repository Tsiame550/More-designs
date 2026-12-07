'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : (process.platform === 'linux' && require('node:fs').existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})),args:['--no-sandbox']});
 const origin='https://example.ngrok-free.dev',root=path.resolve(__dirname,'..');
 try{for(const redirect of ['/automations.html','http://localhost:3001/automations.html','https://attacker.test/steal']){
  const context=await browser.newContext();let loginOrigin;const escaped=[];
  await context.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(url.origin!==origin){if(route.request().isNavigationRequest()||['fetch','xhr'].includes(route.request().resourceType()))escaped.push(url.origin);return route.abort();}
   if(url.pathname==='/auth/login'){loginOrigin=url.origin;return route.fulfill({json:{token:'test-session',user:{id:'owner',name:'Owner'}}});}
   if(url.pathname.startsWith('/auth/'))return route.fulfill({status:401,json:{error:'Not signed in'}});
   if(['/dashboard.html','/automations.html'].includes(url.pathname))return route.fulfill({contentType:'text/html',body:'<h1>Destination</h1>'});
   const file=path.resolve(root,'.'+url.pathname);
   if(file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({path:file});
   return route.fulfill({status:404,body:''});
  });
  const page=await context.newPage();await page.goto(origin+'/login.html?mode=signin&redirect='+encodeURIComponent(redirect));
  await page.locator('#signin-email').fill('owner@example.com');await page.locator('#signin-pw').fill('test-password');await page.locator('#signin-submit').click();
  await page.waitForURL(origin+(redirect==='/automations.html'?redirect:'/dashboard.html'));
  assert.deepEqual(escaped,[]);assert.equal(loginOrigin,origin);assert.equal(await page.evaluate(()=>localStorage.getItem('more_api_token')),'test-session');await context.close();
 }
 console.log('HTTPS login: session stored on tunnel origin, automation return preserved, localhost/external redirects rejected.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
