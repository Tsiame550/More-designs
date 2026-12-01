'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),http=require('http');const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');let previewCalls=0,activateCalls=0,pauseCalls=0,changed=[],deleted=[],enabled=false,authorized=false;
let taskRows=[{id:'task-one',title:'Can you help <img src=x onerror=alert(1)>?',sender:'customer@example.com',list_name:'Customer requests',state:'open',created_at:'2026-11-15T10:00:00Z',email_url:'https://mail.google.com/mail/?authuser=owner%40example.com#all/thread'}];
const json=(res,data,status=200)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(data));};
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');if(url.pathname==='/auth/me')return json(res,{user:{id:'ready-owner'}});
 if(url.pathname==='/flow/ready/email-task/status')return json(res,{connection:{connected:true,configured:true,email:'owner@example.com',health:'healthy'},automation:enabled?{id:'ready',config:{from:'',to:'',subject:'',list_name:'Customer requests'},enabled:true,health:'watching',created_count:7,ignored_count:1,last_checked_at:'2026-11-15T10:00:00Z',last_success_at:'2026-11-15T10:00:00Z'}:null,usage:{open_tasks:taskRows.filter(task=>task.state==='open').length,completed_tasks:taskRows.filter(task=>task.state==='done').length,monthly_tasks:7},limits:{monthly_tasks:1000,resets_at:'2026-12-01T00:00:00Z'}});
 if(url.pathname==='/flow/ready/email-task/preview'){previewCalls++;let raw='';for await(const chunk of req)raw+=chunk;const body=JSON.parse(raw);assert.equal(body.config.from,'@example.com');return json(res,{preview_id:'preview-proof',matches:true,title:body.example.subject,sender:body.example.from,list_name:body.config.list_name,example:true});}
 if(url.pathname==='/flow/ready/email-task/activate'){activateCalls++;let raw='';for await(const chunk of req)raw+=chunk;const body=JSON.parse(raw);assert.equal(body.preview_id,'preview-proof');assert.equal(body.config.from,'@example.com');enabled=true;return json(res,{id:'ready'});}
 if(url.pathname==='/flow/ready/email-task/pause'){pauseCalls++;enabled=false;return json(res,{paused:true});}
 if(url.pathname==='/flow/ready/email-task/tasks')return json(res,{tasks:taskRows.filter(row=>url.searchParams.get('state')==='all'||row.state===url.searchParams.get('state')),next_cursor:null});
 if(url.pathname==='/flow/ready/email-task/tasks/task-one'){
  if(req.method==='PATCH'){let raw='';for await(const chunk of req)raw+=chunk;const body=JSON.parse(raw);changed.push(body.state);taskRows[0].state=body.state;return json(res,{id:'task-one'});}deleted.push('task-one');taskRows=[];return json(res,{id:'task-one'});
 }
 if(url.pathname==='/flow/ready/email-task/activity')return json(res,{events:enabled?[{id:'event',code:'turned_on',created_at:'2026-11-15T10:00:00Z'}]:[]});
 if(url.pathname==='/flow/gmail/connection'){return json(res,{disconnected:true});}
 const file=path.resolve(root,'.'+url.pathname);if(file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile()){
  res.setHeader('content-type',({'.html':'text/html','.js':'application/javascript','.css':'text/css'})[path.extname(file)]||'application/octet-stream');return res.end(fs.readFileSync(file));
 }json(res,{},404);
});
(async()=>{
 let browser;await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':chromium.executablePath()),args:['--no-sandbox']});
  const context=await browser.newContext({viewport:{width:1440,height:1100},timezoneId:'Africa/Maseru'});await context.addInitScript(()=>{localStorage.setItem('more_api_base',location.origin);localStorage.setItem('more_api_token','synthetic-owner-token');});
  await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());const page=await context.newPage();page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(origin+'/automations.html');await page.waitForFunction(()=>document.querySelector('#gmailState').textContent.includes('owner@example.com'));await page.waitForFunction(()=>!document.querySelector('#previewEmailTask').disabled);
  assert((await page.locator('#emailTaskProgress').textContent()).includes('1 open tasks · 0 completed · 7 of 1000'));assert.equal(await page.locator('#emailTasks img').count(),0);assert.equal(await page.locator('#enableEmailTasks').isDisabled(),true);assert((await page.locator('h1').textContent()).includes('to-do list'));
  await page.locator('#emailFrom').fill('@example.com');await page.locator('#exampleEditor').evaluate(el=>{el.open=true;});await page.locator('#sampleSubject').fill('PRIVATE_EXAMPLE_ORDER');
  await page.locator('#previewEmailTask').click();await page.waitForFunction(()=>!document.querySelector('#previewEmailTask').disabled&&document.querySelector('#emailTaskPreview').textContent.includes('PRIVATE_EXAMPLE_ORDER'));
  assert.equal(previewCalls,1);assert.equal(activateCalls,0);assert.equal(await page.locator('#enableEmailTasks').isDisabled(),true);
  await page.locator('#allowEmailTasks').check();assert.equal(await page.locator('#enableEmailTasks').isEnabled(),true);await page.locator('#emailSubject').fill('help');assert.equal(await page.locator('#enableEmailTasks').isDisabled(),true,'Changing rules requires a new preview');
  await page.locator('#previewEmailTask').click();await page.waitForFunction(()=>!document.querySelector('#previewEmailTask').disabled);await page.locator('#allowEmailTasks').check();await page.locator('#enableEmailTasks').click();await page.waitForFunction(()=>document.querySelector('#automationState').textContent.includes('Watching'));assert.equal(activateCalls,1);
  assert.equal(await page.evaluate(()=>JSON.stringify(localStorage).includes('PRIVATE_EXAMPLE_ORDER')||JSON.stringify(sessionStorage).includes('PRIVATE_EXAMPLE_ORDER')),false);
  let releasePatch,patchStarted;const patchGate=new Promise(resolve=>{releasePatch=resolve;}),patchSeen=new Promise(resolve=>{patchStarted=resolve;});
  await page.route('**/flow/ready/email-task/tasks/task-one',async route=>{if(route.request().method()==='PATCH'){patchStarted();await patchGate;}await route.continue();});
  await page.getByRole('button',{name:'Mark complete',exact:true}).click();await patchSeen;
  assert.equal(await page.getByRole('button',{name:'Mark complete',exact:true}).isDisabled(),true);
  assert.equal(await page.getByRole('button',{name:'Delete',exact:true}).isDisabled(),true);releasePatch();await page.waitForFunction(()=>document.querySelector('#emailTasks').textContent.includes('No tasks'));assert.deepEqual(changed,['done']);await page.waitForFunction(()=>document.querySelector('#emailTaskProgress').textContent.includes('0 open tasks · 1 completed'));
  await page.locator('#emailTaskFilter').selectOption('done');await page.getByRole('button',{name:'Reopen task',exact:true}).waitFor();
  page.once('dialog',dialog=>dialog.accept());await page.getByRole('button',{name:'Delete',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#emailTasks').textContent.includes('Completed tasks'));assert.deepEqual(deleted,['task-one']);
  await page.locator('#pauseEmailTasks').click();await page.waitForFunction(()=>!document.querySelector('#previewEmailTask').disabled);assert.equal(pauseCalls,1);assert.equal(await page.locator('#enableEmailTasks').isDisabled(),true);
  await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1),false);
  await page.screenshot({path:'/tmp/ready-email-tasks.png',fullPage:true});assert.deepEqual(errors,[]);
  // Anonymous visitors can try a local example without any email connection or activation.
  const anonymous=await browser.newContext({viewport:{width:1280,height:900}});await anonymous.addInitScript(()=>localStorage.setItem('more_api_base',location.origin));await anonymous.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());const demo=await anonymous.newPage();await demo.goto(origin+'/automations.html');await demo.waitForFunction(()=>document.querySelector('#pageMessage').textContent.includes('Sign in'));await demo.locator('#previewEmailTask').click();await demo.waitForFunction(()=>!document.querySelector('#emailTaskPreview').hidden);assert.equal(await demo.locator('#enableEmailTasks').isDisabled(),true);assert.equal(activateCalls,1);
  console.log('Ready-made email automation browser: plain-language setup, explicit example preview/consent, changed-rule guard, task completion/deletion, safe rendering, private examples, mobile layout and anonymous demo passed');
 }finally{await browser?.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
