'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),http=require('http');
const {chromium}=require('playwright');const root=path.resolve(__dirname,'..');
const firstId='11111111-1111-4111-8111-111111111111',secondId='22222222-2222-4222-8222-222222222222';
const failedId='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',connectionId='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',runId='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const definition=name=>({name,nodes:[{id:'t',type:'trigger',x:100,y:100,config:{}},{id:'copy',type:'set',x:350,y:100,config:{key:'result',value:name}}],edges:[{from:'t',to:'copy'}]});
const automations=[{id:firstId,name:'First workflow',trigger_kind:'manual',enabled:false,definition:definition('first')},{id:secondId,name:'Second workflow',trigger_kind:'manual',enabled:false,definition:definition('second')}];
const stamp='2026-11-15T10:00:00Z';let actions=[],filters=[],providerWrites=0,queryMore=false,recoveryRequests=[],loseRecoveryResponse=true;
const incidents=[{id:failedId,kind:'run_failed',source_id:runId,title:'Execution failed <img src=x onerror=alert(1)>',detail:'Review completed effects.',cause:'Step failed',severity:'warning',state:'open',version:1,live:false,created_at:stamp,recovery:'runs',affected_count:1,workflows:[{automation_id:secondId,name:'Second workflow'}]},
 {id:connectionId,kind:'connection',source_id:'saved-connection',title:'Connection needs attention',connection_name:'Sales',detail:'Reconnect first.',cause:'reconnect_required',severity:'critical',state:'open',version:1,live:true,source_active:true,created_at:stamp,recovery:'connections',affected_count:2,workflows:[{automation_id:firstId,name:'First workflow'},{automation_id:secondId,name:'Second workflow'}]}];
const json=(res,data,status=200)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(data));};
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');if(url.pathname==='/auth/me')return json(res,{user:{id:'operations-owner'}});
 if(url.pathname==='/flow')return json(res,{automations});
 if(url.pathname==='/flow/operations'){
  filters.push(Object.fromEntries(url.searchParams));let rows=incidents.filter(row=>url.searchParams.get('state')==='all'?true:url.searchParams.get('state')==='active'?row.state!=='resolved':row.state===url.searchParams.get('state'));
  const kind=url.searchParams.get('kind');if(kind)rows=rows.filter(row=>row.kind===kind);const workflow=url.searchParams.get('automation_id');if(workflow)rows=rows.filter(row=>row.workflows.some(item=>item.automation_id===workflow));
  const severity=url.searchParams.get('severity');if(severity)rows=rows.filter(row=>row.severity===severity);
  const more=!url.searchParams.get('cursor')&&rows.length===2;rows=more?rows.slice(0,1):url.searchParams.get('cursor')?rows.slice(1):rows;
  return json(res,{incidents:rows,next_cursor:more?'second-page':null,counts:{open:incidents.filter(row=>row.state==='open').length,acknowledged:incidents.filter(row=>row.state==='acknowledged').length,resolved:incidents.filter(row=>row.state==='resolved').length},coverage:{lookback_days:30},checked_at:stamp});
 }
 if(url.pathname==='/flow/'+secondId+'/runs/'+runId+'/recovery'){
  if(req.method==='GET')return json(res,{available:true,phase:'in_flight',node_id:'two',node_type:'http',fingerprint:'a'.repeat(64),version:7,actions:['retry_uncertain','confirm_completed','cancel'],receipts:[{node_id:'one',node_type:'http',state:'succeeded'},{node_id:'two',node_type:'http',state:'in_flight'}],decisions:[],checkpoint_ciphertext:'PRIVATE_MUST_NOT_RENDER'});
  let raw='';for await(const chunk of req)raw+=chunk;const body=JSON.parse(raw);recoveryRequests.push(body);if(loseRecoveryResponse){loseRecoveryResponse=false;return json(res,{error:'Synthetic lost recovery response'},503);}assert.deepEqual(body,recoveryRequests[0]);return json(res,{job_id:runId,duplicate:true},202);
 }
 if(url.pathname.startsWith('/flow/operations/')){
  const row=incidents.find(row=>url.pathname.includes(row.id));if(!row)return json(res,{},404);
  if(req.method==='POST'){
   let raw='';for await(const chunk of req)raw+=chunk;const body=JSON.parse(raw);actions.push({id:row.id,...body});
   if(row.live&&body.action==='resolve')return json(res,{error:'The source condition is still active. Complete recovery before resolving it'},409);
   row.state=body.action==='acknowledge'?'acknowledged':body.action==='resolve'?'resolved':'open';row.version++;
   return json(res,{id:row.id,state:row.state,version:row.version});
  }
  return json(res,{incident:{id:row.id,kind:row.kind,state:row.state,version:row.version},events:[{id:'event',action:'created',actor_id:null,created_at:stamp}],workflows:row.workflows,run:row.kind==='run_failed'?{id:runId,status:'failed',error:'Step failed. Check its configuration and connection.',created_at:stamp,finished_at:stamp,result:{status:'failed',events:[{nodeId:'copy',type:'set',status:'error',error:'Step failed. Check its configuration and connection.'}]}}:null});
 }
 if(url.pathname.endsWith('/run')||url.pathname==='/provider-write'){providerWrites++;return json(res,{});}
 if(url.pathname.startsWith('/flow/'))return json(res,{runs:[],components:[],credentials:[],connected:false,queue:{},worker:{status:'online'}});
 const file=path.resolve(root,'.'+url.pathname);if(file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile()){
  res.setHeader('content-type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream');return res.end(fs.readFileSync(file));
 }json(res,{},404);
});
(async()=>{
 let browser;await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':chromium.executablePath()),args:['--no-sandbox']});
  const context=await browser.newContext({viewport:{width:1440,height:1000}});await context.addInitScript(()=>{localStorage.setItem('more_api_base',location.origin);localStorage.setItem('more_api_token','synthetic-owner-token');});
  await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());const page=await context.newPage();page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(origin+'/flow.html');await page.waitForFunction(()=>window.moreFlowEditorReady);await page.evaluate(()=>window.moreFlowEditorReady);await page.waitForFunction(()=>document.querySelector('#cloudFlows').options.length===3);
  await page.locator('#menuManage > summary').click();await page.locator('#openOperationsInbox').click();await page.locator('[data-incident-id="'+failedId+'"]').waitFor();
  assert.equal(await page.locator('#inboxRows img').count(),0);assert.equal(await page.locator('#inboxWorkflow option').count(),3);assert.equal(await page.locator('#inboxMore').isVisible(),true);
  await page.locator('#inboxMore').click();await page.locator('[data-incident-id="'+connectionId+'"]').waitFor();assert.equal(await page.locator('#inboxRows section').count(),2);
  const failure=page.locator('[data-incident-id="'+failedId+'"]');await failure.getByRole('button',{name:'Acknowledge',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#inboxRows h3').textContent.includes('acknowledged'));assert.equal(actions.at(-1).expected_version,1);
  await failure.getByRole('button',{name:'Incident history',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#inboxRows').textContent.includes('System'));
  page.once('dialog',dialog=>dialog.accept());await failure.getByRole('button',{name:'Resolve after review',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#inboxRows').textContent.includes('Sales'));
  await page.getByRole('button',{name:'Verify recovery',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#inboxMessage').textContent.includes('source condition is still active'));
  await page.locator('#inboxState').selectOption('resolved');await page.waitForFunction(()=>document.querySelector('#inboxRows h3')?.textContent.includes('resolved'));
  await page.locator('#inboxState').selectOption('all');
  await page.locator('#inboxKind').selectOption('connection');await page.waitForFunction(()=>!document.querySelector('#inboxRefresh').disabled);await page.waitForFunction(()=>document.querySelector('#inboxRows').textContent.includes('Sales'));assert.equal(filters.at(-1).kind,'connection');
  await page.locator('#inboxWorkflow').selectOption(firstId);await page.waitForFunction(()=>!document.querySelector('#inboxRefresh').disabled);await page.waitForFunction(()=>document.querySelector('#inboxRows').textContent.includes('Sales'));assert.equal(filters.at(-1).automation_id,firstId);
  await page.locator('#inboxClose').click();
  // Recovery navigation respects unsaved local work and fetches an exact run absent from the recent list.
  incidents[0].state='open';incidents[0].version++;await page.evaluate(value=>moreFlowEditor.loadDefinition(value),definition('PRIVATE_LOCAL_DRAFT'));
  await page.locator('#openOperationsInbox').click();await page.locator('[data-incident-id="'+failedId+'"]').waitFor();
  const dismissed=page.waitForEvent('dialog').then(dialog=>dialog.dismiss());await page.getByRole('button',{name:'Review Second workflow',exact:true}).first().click();await dismissed;assert.equal(await page.evaluate(()=>moreFlowEditor.getDefinition().name),'PRIVATE_LOCAL_DRAFT');assert.equal(await page.locator('#flowOperationsInbox').isVisible(),true);
  const accepted=page.waitForEvent('dialog').then(dialog=>dialog.accept());await page.getByRole('button',{name:'Review Second workflow',exact:true}).first().click();await accepted;await page.locator('#runHistoryDialog').waitFor({state:'visible'});await page.waitForFunction(id=>document.querySelector('#historyDetail').textContent.includes(id),runId);
  assert.equal(await page.locator('#cloudFlows').inputValue(),secondId);assert.equal(providerWrites,0);
  await page.locator('[data-run-recovery="'+runId+'"]').click();await page.locator('[data-recovery-action]').waitFor();assert(!(await page.locator('.checkpoint-recovery').textContent()).includes('PRIVATE_MUST_NOT_RENDER'));
  assert.equal(await page.getByRole('button',{name:'Retry failed run',exact:true}).isDisabled(),true);
  await page.locator('[data-recovery-action]').selectOption('confirm_completed');await page.locator('[data-recovery-output]').fill('{"id":"PRIVATE_CONFIRMED_ID","count":0,"enabled":false}');
  await page.locator('[data-recovery-apply]').click();await page.waitForFunction(()=>document.querySelector('[data-recovery-message]').textContent.includes('confirm the uncertain outcome'));assert.equal(recoveryRequests.length,0);
  await page.locator('[data-recovery-confirm]').check();await page.locator('[data-recovery-apply]').click();await page.waitForFunction(()=>document.querySelector('[data-recovery-message]').textContent.includes('lost recovery response'));assert.equal(recoveryRequests.length,1);
  await page.locator('[data-recovery-apply]').click();await page.waitForFunction(()=>document.querySelector('[data-recovery-message]').textContent.includes('already recorded'));assert.equal(recoveryRequests.length,2);assert.deepEqual(recoveryRequests[0],recoveryRequests[1]);assert.equal(recoveryRequests[1].output.enabled,false);assert.equal(recoveryRequests[1].output.count,0);
  assert.equal(await page.locator('[data-recovery-output]').inputValue(),'');assert.equal(await page.locator('[data-recovery-confirm]').isChecked(),false);
  assert.equal(await page.evaluate(()=>JSON.stringify(localStorage).includes('PRIVATE_CONFIRMED_ID')||JSON.stringify(sessionStorage).includes('PRIVATE_CONFIRMED_ID')),false);
  await page.locator('[data-recovery-output]').fill('{"id":"PRIVATE_CLOSED_REVIEW"}');await page.locator('#historyClose').click();await page.waitForFunction(()=>document.querySelector('[data-recovery-output]').value==='');
  const httpDefinition={name:'HTTP idempotency',nodes:[{id:'t',type:'trigger',x:100,y:100,config:{}},{id:'http',type:'http',x:400,y:100,config:{url:'https://example.invalid/request',body:'{}'}}],edges:[{from:'t',to:'http'}]};
  await page.evaluate(value=>{moreFlowEditor.loadDefinition(value);moreFlowEditor.showCloudTrace([],'http');},httpDefinition);await page.locator('[data-prop="idempotency_mode"]').selectOption('key');assert.equal(await page.evaluate(()=>moreFlowEditor.getDefinition().nodes.find(node=>node.id==='http').config.idempotency_mode),'key');assert.equal(providerWrites,0);assert.deepEqual(errors,[]);
  console.log('Flow operations browser: account scope, safe rendering, pagination/filtering, acknowledge/review actions, live recovery refusal, incident history, unsaved-draft guard and exact-run recovery without execution, explicit checkpoint recovery, lost-response idempotency, output privacy and HTTP key settings passed');
 }finally{await browser?.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
