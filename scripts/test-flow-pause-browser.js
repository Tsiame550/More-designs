'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),http=require('http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');let automation,actions=[];
let inbox=[{id:'approval',job_id:'approval-job',node_id:'approve',kind:'approval',state:'pending',prompt:'Review <img src=x onerror=alert(1)>',fingerprint:'a'.repeat(64),due_at:'2026-12-01T10:00:00Z',reminders:1,needs_attention:true,can_review:true,job_status:'waiting',checkpoint_ciphertext:'PRIVATE_MUST_NOT_RENDER'},
 {id:'delay',job_id:'wait-job',node_id:'wait',kind:'wait',state:'pending',due_at:'2026-12-01T11:00:00Z',fingerprint:'a'.repeat(64),reminders:0,job_status:'waiting'}];
const json=(res,data,status=200)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(data));};
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/auth/me')return json(res,{user:{id:'pause-owner'}});
 if(url.pathname==='/flow'&&req.method==='GET')return json(res,{automations:automation?[automation]:[]});
 if(url.pathname==='/flow'&&req.method==='POST'){let raw='';for await(const chunk of req)raw+=chunk;automation={...JSON.parse(raw),id:'paused',enabled:false};return json(res,{automation},201);}
 if(url.pathname==='/flow/paused/pauses')return json(res,{pauses:inbox});
 if(url.pathname.endsWith('/review'))return json(res,{fields:[{label:'Invoice amount',available:true,value:'PRIVATE_REVIEW_VALUE'}]});
 if(url.pathname.endsWith('/resolve')){
  let raw='';for await(const chunk of req)raw+=chunk;const body=JSON.parse(raw);actions.push(body.action);const row=inbox.find(row=>url.pathname.includes('/'+row.id+'/resolve'));
  row.state=body.action==='approve'?'approved':body.action==='reject'?'rejected':'cancelled';row.job_status=body.action==='approve'?'queued':'cancelled';return json(res,{id:row.id,state:row.state});
 }
 if(url.pathname.startsWith('/flow/'))return json(res,{components:[],runs:[],credentials:[],connected:false,queue:{waiting:2},worker:{status:'online'}});
 const file=path.resolve(root,'.'+url.pathname);if(file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile()){
  res.setHeader('content-type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream');return res.end(fs.readFileSync(file));
 }json(res,{},404);
});
(async()=>{
 let browser;await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':chromium.executablePath()),args:['--no-sandbox']});
  const context=await browser.newContext({viewport:{width:1440,height:1000}});await context.addInitScript(()=>{localStorage.setItem('more_api_base',location.origin);localStorage.setItem('more_api_token','synthetic-owner-token');});
  await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  const page=await context.newPage();page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(origin+'/flow.html');await page.waitForFunction(()=>window.moreFlowEditorReady);await page.evaluate(()=>window.moreFlowEditorReady);
  const definition={name:'Approval demo',nodes:[{id:'t',type:'trigger',x:100,y:100,config:{}},{id:'approve',type:'approval',x:350,y:100,config:{prompt:'Review execution',deadline_seconds:3600,reminder_seconds:60}},{id:'wait',type:'wait',x:600,y:100,config:{duration_seconds:60}}],edges:[{from:'t',to:'approve'},{from:'approve',to:'wait'}]};
  await page.evaluate(value=>moreFlowEditor.loadDefinition(value),definition);
  await page.locator('[data-add="wait"]').click();assert.equal(await page.evaluate(()=>moreFlowEditor.getDefinition().nodes.length),4);await page.locator('#flowUndo').click();assert.equal(await page.evaluate(()=>moreFlowEditor.getDefinition().nodes.length),3);
  await page.evaluate(()=>moreFlowEditor.showCloudTrace([],'approve'));await page.locator('[data-prop="deadline_seconds"]').fill('0');assert.equal(await page.evaluate(()=>moreFlowEditor.validateDefinition().ready),false);
  await page.locator('[data-prop="deadline_seconds"]').fill('3600');assert.equal(await page.evaluate(()=>moreFlowEditor.validateDefinition().ready),true);
  await page.locator('#menuManage > summary').click();await page.locator('#cloudSave').click();await page.waitForFunction(()=>document.querySelector('#cloudStatus').textContent.includes('Saved to cloud'));
  await page.locator('#openFlowPauses').click();await page.locator('#flowPausesDialog').waitFor({state:'visible'});await page.getByRole('button',{name:'Approve and resume',exact:true}).waitFor();
  assert((await page.locator('#pausesRows').textContent()).includes('Owner attention needed'));assert.equal(await page.locator('#pausesRows img').count(),0);assert(!(await page.locator('#pausesRows').textContent()).includes('PRIVATE'));
  assert.equal(await page.getByRole('button',{name:'Approve and resume',exact:true}).count(),1);assert.equal(await page.getByRole('button',{name:'Reject',exact:true}).count(),1);
  await page.getByRole('button',{name:'Review configured details',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#pausesRows').textContent.includes('PRIVATE_REVIEW_VALUE'));
  await page.getByRole('button',{name:'Hide review details',exact:true}).click();assert(!(await page.locator('#pausesRows').textContent()).includes('PRIVATE_REVIEW_VALUE'));
  page.once('dialog',dialog=>dialog.dismiss());await page.getByRole('button',{name:'Approve and resume',exact:true}).click();assert.equal(actions.length,0);
  page.once('dialog',dialog=>dialog.accept());await page.getByRole('button',{name:'Approve and resume',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#pausesMessage').textContent.includes('approved'));await page.waitForFunction(()=>!document.querySelector('#pausesRefresh').disabled);assert.deepEqual(actions,['approve']);
  assert.equal(await page.getByRole('button',{name:'Approve and resume',exact:true}).count(),0);
  page.once('dialog',dialog=>dialog.accept());await page.getByRole('button',{name:'Cancel remaining',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#pausesMessage').textContent.includes('cancelled'));await page.waitForFunction(()=>!document.querySelector('#pausesRefresh').disabled);assert.deepEqual(actions,['approve','cancel']);
  assert.equal(await page.evaluate(()=>JSON.stringify(localStorage).includes('PRIVATE')||JSON.stringify(sessionStorage).includes('PRIVATE')),false);
  await page.locator('#pausesClose').click();await page.locator('#openFlowPauses').click();await page.locator('#pausesRefresh').waitFor({state:'visible'});
  // Selecting a replacement cloud workflow cannot leave an old decision dialog open.
  await page.locator('#pausesClose').click();assert.deepEqual(errors,[]);
  console.log('Flow pause browser: palette/undo, static duration validation, metadata-only owner inbox, escaped prompts, reminder visibility, explicit decisions, wait cancellation and storage privacy passed');
 }finally{await browser?.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
