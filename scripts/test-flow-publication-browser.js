'use strict';
/** Browser regression for draft ownership and publication. Only a synthetic loopback API is used. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const definition={name:'Cloud original',nodes:[{id:'t',type:'trigger',x:120,y:100,config:{}},{id:'s',type:'set',x:400,y:100,config:{key:'result',value:'Hello'}}],edges:[{from:'t',to:'s'}]};
let automation={id:'flow-a',name:definition.name,user_id:'user-a',definition,enabled:false,trigger_kind:'manual'};
const savedComponent={id:'saved-log',name:'Reusable log',definition:{version:1,
 nodes:[{id:'message',type:'log',x:650,y:100,config:{message:'Saved log'}}],
 edges:[],entry:'message',exit:'message'}};
let showCheckCredential=false,connectionChecks=0,slackChecks=0,destinationChecks=0,destinationLists=0,holdDestinationList=false,releaseDestinationList;
let runs=0,toggles=0,saveRequests=0,holdSave=false,releaseSave,saveCaptured,rejectSave=false;
let slackNeedsReconnect=false;

/** Return JSON with a meaningful status rather than reaching a provider or production database. */
function json(res,data,status=200){res.statusCode=status;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data));}
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 const owner=req.headers.authorization==='Bearer token-a'?'user-a':req.headers.authorization==='Bearer token-b'?'user-b':null;
 if(url.pathname==='/auth/me')return json(res,owner?{user:{id:owner,name:owner}}:{error:'Unauthorized'},owner?200:401);
 if(url.pathname==='/flow'||url.pathname.startsWith('/flow/')){
  if(!owner)return json(res,{error:'Unauthorized'},401);
  if(url.pathname==='/flow/components')return json(res,{components:[savedComponent]});
  if(url.pathname==='/flow/components/saved-log')return json(res,{component:savedComponent});
  if(url.pathname==='/flow/slack/channels'&&req.method==='POST')return json(res,{items:[{id:'C12345678',kind:'slack_message',label:'#marketing',channel:'C12345678'}],nextCursor:null,message:'Choose a joined public channel.'});
  if(url.pathname==='/flow/slack/connection'&&req.method==='GET')return json(res,{
   connected:owner==='user-a'&&!slackNeedsReconnect,installed:owner==='user-a',
   health:slackNeedsReconnect?'reconnect_required':'healthy',reconnect_required:slackNeedsReconnect,
   automatic_refresh:true,scopes:['chat:write','channels:read'],team_name:'Synthetic workspace'});
  if(url.pathname==='/flow/slack/connection/check'&&req.method==='POST'){slackChecks++;return json(res,{ok:true,status:'accepted',message:'Slack connection accepted. Channel permissions need a workflow test.'});}
  if(url.pathname==='/flow/credentials/test-airtable/destinations'&&req.method==='POST'){
   let raw='';for await(const chunk of req)raw+=chunk;const request=JSON.parse(raw);assert.equal(request.kind,'airtable_create');
   return json(res,{supported:true,items:request.baseId?[{id:request.baseId==='app1234567890ABCD'?'tbl1234567890ABCD':'tblABCDEFGHIJKLMN',kind:'airtable_create',label:'Enquiries',base_id:request.baseId,table_id:request.baseId==='app1234567890ABCD'?'tbl1234567890ABCD':'tblABCDEFGHIJKLMN'}]:[{id:'app1234567890ABCD',kind:'airtable_create',label:'Marketing',base_id:'app1234567890ABCD'}],nextCursor:null,message:'Choose a base, then a table.'});
  }
  if(['/flow/credentials/test-check-credential/destinations','/flow/credentials/synthetic-notion/destinations'].includes(url.pathname)&&req.method==='POST'){
   let raw='';for await(const chunk of req)raw+=chunk;const request=JSON.parse(raw);
   assert.equal(request.kind,'notion_page');destinationLists++;
   if(holdDestinationList)await new Promise(resolve=>{releaseDestinationList=resolve;});
   const id=request.cursor?'22222222-2222-4222-8222-222222222222':'11111111-1111-4111-8111-111111111111';
   return json(res,{supported:true,items:[{id,kind:'notion_page',label:request.cursor?'Second <page>':'Example page',parent_page_id:id}],nextCursor:request.cursor?null:'next_page',message:'Choose a page. Visibility does not prove write permission.'});
  }
  if(url.pathname==='/flow/credentials/synthetic-notion/destination-check'&&req.method==='POST'){
   let raw='';for await(const chunk of req)raw+=chunk;
   const data=JSON.parse(raw);assert.deepEqual(Object.keys(data).sort(),['parent_page_id','type']);
   assert.equal(data.type,'notion_page');destinationChecks++;
   return json(res,{ok:true,status:'accepted',message:'Parent page is visible. Creating child pages still requires permission to insert content.'});
  }
  if(url.pathname==='/flow/credentials'&&req.method==='GET')return json(res,{credentials:showCheckCredential&&owner==='user-a'?[{id:'test-check-credential',name:'Test Notion',hostname:'api.notion.com'},{id:'test-airtable',name:'Test Airtable',hostname:'api.airtable.com'}]:[]});
  if(url.pathname==='/flow/credentials/test-check-credential/check'&&req.method==='POST'){connectionChecks++;return json(res,{ok:true,status:'accepted',message:'Connection accepted. Destination permissions still need a workflow test.',checked_at:new Date().toISOString()});}
  if(url.pathname==='/flow'&&req.method==='GET')return json(res,{automations:owner==='user-a'?[automation]:[]});
  if(url.pathname==='/flow/flow-a'&&req.method==='PUT'){
   assert.equal(owner,'user-a');let raw='';for await(const chunk of req)raw+=chunk;
   saveCaptured=JSON.parse(raw);saveRequests++;
   if(holdSave)await new Promise(resolve=>{releaseSave=resolve;});
   if(rejectSave)return json(res,{error:'Synthetic save rejected'},500);
   // JSONB does not promise property order. A different order is not an unpublished edit.
   automation={...automation,...saveCaptured,definition:{edges:saveCaptured.definition.edges,nodes:saveCaptured.definition.nodes,name:saveCaptured.definition.name},enabled:false};
   return json(res,{automation});
  }
  if(url.pathname.endsWith('/enabled')){toggles++;automation={...automation,enabled:!automation.enabled};return json(res,{automation});}
  if(url.pathname.endsWith('/run')){runs++;return json(res,{job_id:'synthetic-job'});}
  return json(res,{runs:[],credentials:[],connections:[],connected:false,queue:{},worker:{status:'online'}});
 }
 const filename=path.resolve(root,'.'+url.pathname);
 if(filename.startsWith(root+path.sep)&&fs.existsSync(filename)&&fs.statSync(filename).isFile()){
  res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml'})[path.extname(filename)]||'application/octet-stream');
  return res.end(fs.readFileSync(filename));
 }
 json(res,{});
});

/** Let the real asynchronous identity/editor/cloud initialization settle. */
async function ready(page){await page.waitForFunction(()=>!!window.moreFlowEditorReady);await page.evaluate(()=>window.moreFlowEditorReady);
 // Exercise the visible menu navigation introduced by the sidebar redesign.
 if(await page.evaluate(()=>!!window.moreFlowAccount)) {
  await page.locator('#menuManage > summary').click();
  await page.locator('#menuConnect > summary').click();
  await page.locator('#menuBuild .left-submenu > summary').filter({hasText:'App actions'}).click();
  await page.locator('#menuBuild .left-submenu > summary').filter({hasText:'Workflow templates'}).click();
  for(const summary of await page.locator('#menuConnect .left-submenu > summary').all())await summary.click();
 }
}
(async()=>{
 let browser;
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':chromium.executablePath()),args:['--no-sandbox']});
  const context=await browser.newContext({viewport:{width:1440,height:1000}});
  await context.addInitScript(()=>{try{localStorage.setItem('more_api_base',location.origin);}catch(_){}});
  await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  const page=await context.newPage();page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(origin+'/flow.html');await ready(page);
  await page.evaluate(()=>{
   localStorage.setItem('more_api_token','token-a');localStorage.setItem('more_user_id','wrong-cached-owner');
   localStorage.setItem('more.flow.v1',JSON.stringify({name:'Unowned legacy draft',nodes:[{id:'t',type:'trigger',x:0,y:0,config:{}}],edges:[]}));
   sessionStorage.setItem('more.flow.cloud.selected.v2:user:user-a','flow-a');
  });
  await page.reload();await ready(page);await page.waitForFunction(()=>document.querySelector('#flowName').value==='Cloud original');
  assert.equal(await page.evaluate(()=>moreFlowAccount.id),'user-a','namespace must come from server identity, not cached user_id');
  assert.equal(await page.evaluate(()=>moreFlowAccount.storageKey),'more.flow.v2:user:user-a');

  // Inserting a component is an ordinary draft edit: it must notify cloud
  // controls, remain undoable and preserve earlier edits in the history.
  const published=await page.evaluate(()=>moreFlowEditor.getDefinition());
  await page.locator('#flowName').fill('Earlier draft edit');
  await page.locator('#componentPicker').selectOption('saved-log');
  page.once('dialog',dialog=>dialog.accept());
  await page.locator('#componentInsert').click();
  await page.waitForFunction(()=>document.querySelector('#componentStatus').textContent.includes('inserted'));
  assert.equal(await page.evaluate(()=>moreFlowEditor.getDefinition().nodes.length),3);
  assert.equal(await page.evaluate(()=>moreFlowEditor.isDirty()),true);
  assert.equal(await page.locator('#flowUndo').isDisabled(),false);
  await page.locator('#flowUndo').click();
  assert.equal(await page.evaluate(()=>moreFlowEditor.getDefinition().nodes.length),2);
  assert.equal(await page.locator('#flowName').inputValue(),'Earlier draft edit');
  await page.locator('#flowRedo').click();
  assert.equal(await page.evaluate(()=>moreFlowEditor.getDefinition().nodes.length),3);
  await page.locator('#flowUndo').click();await page.locator('#flowUndo').click();
  assert.deepEqual(await page.evaluate(()=>moreFlowEditor.getDefinition()),published);
  assert.equal(await page.locator('#cloudRun').isDisabled(),false);
  // Also check insertion from a matching published draft disables Run itself.
  page.once('dialog',dialog=>dialog.accept());
  await page.locator('#componentInsert').click();
  await page.waitForFunction(()=>moreFlowEditor.getDefinition().nodes.length===3);
  assert.equal(await page.locator('#cloudRun').isDisabled(),true);
  assert.match(await page.locator('#cloudStatus').textContent(),/not published/);
  await page.locator('#flowUndo').click();
  assert.equal(await page.locator('#cloudRun').isDisabled(),false);
  assert.equal(runs,0);assert.equal(saveRequests,0);

  // Stored connection failures remain visible even with Connections collapsed.
  slackNeedsReconnect=true;
  await page.locator('#menuConnect > summary').click();
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await page.locator('#slackReconnectNotice').waitFor({state:'visible'});
  assert.match(await page.locator('#slackReconnectMessage').textContent(),/Reconnect Slack/);
  assert.equal(await page.evaluate(()=>moreFlowSlackConnected),false);
  await page.locator('#slackReviewConnection').click();
  assert.equal(await page.locator('#slackConnect').isVisible(),true);
  assert.match(await page.locator('#slackConnectionDetails').textContent(),/refreshes automatically/);
  assert.match(await page.locator('#slackConnectionDetails').textContent(),/chat:write/);
  slackNeedsReconnect=false;
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await page.locator('#slackReconnectNotice').waitFor({state:'hidden'});

  await page.locator('#flowName').fill('Local unpublished');await page.locator('#saveFlow').click();
  assert.equal(await page.evaluate(()=>moreFlowEditor.isDirty()),false,'local save may clear only local durability state');
  assert.equal(await page.locator('#cloudRun').isDisabled(),true);
  await page.locator('#cloudRun').evaluate(button=>button.dispatchEvent(new Event('click')));
  await page.locator('#cloudToggle').click();
  assert.equal(runs,0);assert.equal(toggles,0,'even programmatic cloud actions must reject an unpublished draft');

  await page.reload();await ready(page);await page.waitForFunction(()=>document.querySelector('#cloudStatus').textContent.includes('Recovered'));
  assert.equal(await page.locator('#flowName').inputValue(),'Local unpublished');
  assert.equal(await page.locator('#cloudRun').isDisabled(),true);
  await page.locator('#cloudToggle').click();assert.equal(toggles,0);

  rejectSave=true;await page.locator('#cloudSave').click();
  await page.waitForFunction(()=>document.querySelector('#cloudStatus').textContent.includes('Synthetic save rejected'));
  assert.equal(await page.locator('#cloudRun').isDisabled(),true);
  rejectSave=false;await page.locator('#cloudSave').click();
  await page.waitForFunction(()=>!document.querySelector('#cloudSave').disabled&&!document.querySelector('#cloudRun').disabled);
  await page.locator('#cloudRun').click();await page.waitForFunction(()=>document.querySelector('#cloudStatus').textContent.includes('Cloud run queued'));
  assert.equal(runs,1);

  await page.locator('#flowName').fill('Version submitted');holdSave=true;releaseSave=null;
  await page.locator('#cloudSave').click();
  for(let attempt=0;!releaseSave&&attempt<100;attempt++)await new Promise(resolve=>setTimeout(resolve,10));
  assert.ok(releaseSave,'save request must be held before editing');
  await page.locator('#flowName').fill('Newer edit during save');
  await page.locator('#triggerMode').selectOption('schedule');
  await page.locator('#scheduleMinutes').fill('7');
  releaseSave();holdSave=false;
  await page.waitForFunction(()=>!document.querySelector('#cloudSave').disabled);
  assert.equal(saveCaptured.definition.name,'Version submitted');
  assert.equal(await page.locator('#triggerMode').inputValue(),'schedule');
  assert.equal(await page.locator('#scheduleMinutes').inputValue(),'7');
  assert.equal(await page.locator('#flowName').inputValue(),'Newer edit during save');
  assert.match(await page.locator('#cloudStatus').textContent(),/Newer editor changes remain unpublished/);
  assert.equal(await page.locator('#cloudRun').isDisabled(),true);
  assert.equal(await page.evaluate(()=>sessionStorage.getItem(moreFlowAccount.sessionKey('unsaved'))),'1');
  await page.reload();await ready(page);await page.waitForFunction(()=>document.querySelector('#cloudStatus').textContent.includes('Recovered'));
  assert.equal(await page.locator('#flowName').inputValue(),'Newer edit during save');
  assert.equal(await page.locator('#triggerMode').inputValue(),'schedule');
  assert.equal(await page.locator('#scheduleMinutes').inputValue(),'7');

  // Pause must remain available even if the canvas no longer matches an active automation.
  await page.locator('#cloudSave').click();await page.waitForFunction(()=>!document.querySelector('#cloudRun').disabled);
  await page.locator('#cloudToggle').click();await page.waitForFunction(()=>document.querySelector('#cloudToggle').textContent==='Pause automation');
  await page.locator('#flowName').fill('Unpublished active edit');await page.locator('#cloudToggle').click();
  await page.waitForFunction(()=>document.querySelector('#cloudToggle').textContent==='Enable automation');
  assert.equal(automation.enabled,false);

  // A response for an old editor context must not attach itself to a newly created draft.
  await page.locator('#flowName').fill('Saving prior context');holdSave=true;releaseSave=null;
  await page.locator('#cloudSave').click();
  for(let attempt=0;!releaseSave&&attempt<100;attempt++)await new Promise(resolve=>setTimeout(resolve,10));
  assert.ok(releaseSave);
  page.once('dialog',dialog=>dialog.accept());await page.locator('#newFlow').click();
  releaseSave();holdSave=false;await page.waitForFunction(()=>!document.querySelector('#cloudSave').disabled);
  assert.equal(await page.locator('#flowName').inputValue(),'Untitled workflow');
  assert.equal(await page.locator('#cloudFlows').inputValue(),'');
  assert.equal(await page.locator('#cloudRun').isDisabled(),true);
  // Real actions require an explicit review; cancellation must never enqueue.
  page.once('dialog',dialog=>dialog.accept());
  await page.locator('#cloudFlows').selectOption('flow-a');
  await page.waitForFunction(()=>document.querySelector('#cloudFlows').value==='flow-a'&&!document.querySelector('#cloudSave').disabled);
  await page.evaluate(()=>moreFlowEditor.loadDefinition({name:'HTTP test',nodes:[
   {id:'t',type:'trigger',x:0,y:0,config:{}},
   {id:'h',type:'http',x:300,y:0,label:'Send test request',config:{url:'https://example.com/test',body:'{}'}}
  ],edges:[{from:'t',to:'h'}]}));
  await page.locator('#runFlow').click();
  assert.match(await page.locator('#console').textContent(),/no external actions were performed/);
  await page.locator('#cloudSave').click();
  await page.waitForFunction(()=>!document.querySelector('#cloudRun').disabled);
  const beforeReview=runs;
  await page.locator('#cloudRun').click();
  await page.locator('#cloudTestReview').waitFor({state:'visible'});
  assert.match(await page.locator('#cloudTestActions').textContent(),/Send test request/);
  await page.locator('#cloudTestReview button[value="cancel"]').click();
  await page.waitForFunction(()=>!document.querySelector('#cloudRun').disabled);
  assert.equal(runs,beforeReview);
  await page.locator('#cloudRun').click();
  await page.locator('#cloudTestReview button[value="run"]').click();
  await page.waitForFunction(()=>document.querySelector('#cloudStatus').textContent.includes('Cloud run queued'));
  assert.equal(runs,beforeReview+1);
  const beforeGuidedRuns=runs;
  await page.locator('#openGuided').click();
  await page.locator('#guidedCancel').click();
  assert.equal(await page.locator('#flowName').inputValue(),'HTTP test');
  await page.locator('#openGuided').click();
  await page.locator('#guidedGoal').selectOption('capture');
  await page.locator('#guidedDestination').selectOption('notion');
  await page.locator('#guidedTrigger').selectOption('webhook');
  await page.evaluate(()=>{
   window.moreFlowCredentials=[{id:'synthetic-notion',name:'My Notion connection',hostname:'api.notion.com'},
    {id:'wrong-host',name:'Other service',hostname:'api.github.com'}];
   window.dispatchEvent(new Event('more-flow-credentials-changed'));
  });
  await page.locator('#guidedSetup summary').click();
  assert.equal(await page.locator('#guidedConnection option[value="wrong-host"]').count(),0);
  await page.locator('#guidedConnection').selectOption('synthetic-notion');
  await page.locator('[data-guided-field="parent_page_id"]').fill('12345678-1234-1234-1234-123456789012');
  await page.locator('#guidedMapping > summary').click();
  await page.locator('#guidedMapName').fill('__proto__.bad');
  await page.locator('#guidedForm button[type="submit"]').click();
  assert.equal(await page.locator('#guidedBuilder').isVisible(),true);
  assert.match(await page.locator('#guidedError').textContent(),/field path/);
  await page.getByText('Find fields from a sample event',{exact:true}).click();
  await page.locator('#guidedSampleEvent').fill(JSON.stringify({customer:{full_name:'PRIVATE_SAMPLE_NAME',email:'private@example.invalid'},enquiry:{body:'PRIVATE_SAMPLE_BODY'}}));
  await page.locator('#guidedFindFields').click();
  assert.equal(await page.locator('#guidedSampleEvent').inputValue(),'');
  await page.locator('#guidedPickName').selectOption('customer.full_name');
  await page.locator('#guidedPickEmail').selectOption('customer.email');
  await page.locator('#guidedPickMessage').selectOption('enquiry.body');
  assert.equal(await page.locator('#guidedMapName').inputValue(),'customer.full_name');
  assert(!/PRIVATE_SAMPLE/.test(await page.locator('#guidedBuilder').textContent()));
  await page.locator('#guidedRule > summary').click();
  await page.locator('#guidedRuleEnabled').check();
  await page.locator('#guidedRuleField').fill('enquiry.body');
  await page.locator('#guidedRuleOperator').selectOption('contains');
  await page.locator('#guidedRuleValue').fill('information');
  await page.locator('#guidedForm button[type="submit"]').click();
  await page.locator('#guidedReview').waitFor({state:'visible'});
  assert.match(await page.locator('#guidedReviewContent').textContent(),/Alex/);
  assert.match(await page.locator('#guidedReviewRule').textContent(),/would run/);
  assert(!/PRIVATE_SAMPLE/.test(await page.locator('#guidedReviewContent').textContent()));
  assert.equal(await page.locator('#flowName').inputValue(),'HTTP test','Review must not replace the current workflow');
  assert.equal(runs,beforeGuidedRuns);
  // Editing a choice invalidates the previous review before creating anything.
  await page.locator('#guidedMapName').fill('customer.name');
  assert.equal(await page.locator('#guidedReview').isVisible(),false);
  await page.locator('#guidedSubmit').click();
  assert.equal(await page.locator('#guidedBuilder').isVisible(),true);
  assert.equal(await page.locator('#flowName').inputValue(),'HTTP test');
  page.once('dialog',dialog=>dialog.accept());
  await page.locator('#guidedSubmit').click();
  await page.locator('#guidedBuilder').waitFor({state:'hidden'});
  assert.equal(await page.locator('#flowName').inputValue(),'Save a new enquiry');
  assert.equal(await page.locator('#triggerMode').inputValue(),'webhook');
  assert.equal(await page.locator('#cloudFlows').inputValue(),'');
  assert.equal(await page.locator('#cloudRun').isDisabled(),true);
  assert.equal(await page.evaluate(()=>moreFlowEditor.getDefinition().nodes[1].type),'notion_page');
  assert.equal(await page.evaluate(()=>moreFlowEditor.getDefinition().nodes[1].config.credential_id),'synthetic-notion');
  assert.equal(await page.evaluate(()=>moreFlowEditor.getDefinition().nodes[1].config.parent_page_id),'12345678-1234-1234-1234-123456789012');
  assert(!/Select a Notion connection/.test(await page.locator('#flowValidation').textContent()));
  assert.equal(await page.evaluate(()=>JSON.parse(window.flowInput).customer.name),'Alex');
  assert.equal(await page.evaluate(()=>moreFlowEditor.getDefinition().nodes[1].config.body),'{{enquiry.body}}');
  assert.equal(await page.evaluate(()=>moreFlowEditor.getDefinition().nodes.find(step=>step.id==='rule').config.field),'enquiry.body');
  assert.equal(runs,beforeGuidedRuns);
  await page.evaluate(()=>localStorage.removeItem(moreFlowAccount.storageKey+'.guided-sample'));
  await page.reload();await ready(page);
  await page.waitForFunction(()=>document.querySelector('#cloudStatus').textContent.includes('Cloud connected'));
  assert.equal(await page.locator('#triggerMode').inputValue(),'webhook');
  assert.equal(await page.locator('#flowName').inputValue(),'Save a new enquiry');
  assert.equal(await page.evaluate(()=>JSON.parse(window.flowInput).customer.name),'Alex','Guided sample structure must recover');
  assert.equal(await page.evaluate(()=>JSON.parse(window.flowInput).enquiry.body),'Please send more information.');
  await page.locator('#testFlow').click();
  await page.locator('#simulationRun').click();
  await page.waitForFunction(()=>document.querySelector('#simulationSummary').textContent.includes('Simulation completed'));
  await page.locator('#simulationClose').click();
  assert.equal(await page.locator('[data-node-id="action"] .node-run-status').textContent(),'Simulated');
  await page.locator('[data-node-id="action"]').dispatchEvent('pointerdown',{button:0,clientX:0,clientY:0});
  await page.evaluate(()=>window.dispatchEvent(new PointerEvent('pointerup')));
  assert.match(await page.locator('#inspector .trace-section').textContent(),/Simulated.*no action sent/);
  const originatingDefinition=await page.evaluate(()=>moreFlowEditor.getDefinition());
  await page.locator('#flowName').fill('Changed guided sample');
  await page.reload();await ready(page);
  await page.waitForFunction(()=>document.querySelector('#cloudStatus').textContent.includes('Cloud connected'));
  assert.equal(await page.evaluate(()=>moreFlowEditor.sampleInputReady()),false);
  assert.equal(await page.evaluate(()=>window.flowInput),'{}');
  await page.locator('#testFlow').click();
  assert.match(await page.locator('#simulationSummary').textContent(),/needs sample input/);
  await page.locator('#simulationClose').click();
  await page.locator('[data-node-id="start"]').dispatchEvent('pointerdown',{button:0,clientX:0,clientY:0});
  await page.evaluate(()=>window.dispatchEvent(new PointerEvent('pointerup')));
  await page.locator('#inspector [data-prop="input"]').fill('{"customer":{"name":"PRIVATE_REVIEW_INPUT"},"enquiry":{"body":"information"}}');
  assert.equal(await page.evaluate(()=>moreFlowEditor.sampleInputReady()),true);
  assert.equal(await page.evaluate(()=>JSON.stringify(localStorage).includes('PRIVATE_REVIEW_INPUT')),false);
  await page.evaluate(definition=>moreFlowEditor.loadDefinition(definition),originatingDefinition);
  assert.equal(await page.evaluate(()=>JSON.parse(window.flowInput).customer.name),'Alex');
  await page.locator('#openGuided').click();
  assert.equal(await page.locator('#guidedGoal').inputValue(),'capture');
  assert.equal(await page.locator('#guidedDestination').inputValue(),'notion');
  assert.equal(await page.locator('#guidedMapName').inputValue(),'customer.name');
  assert.equal(await page.locator('#guidedRuleEnabled').isChecked(),true);
  assert.equal(await page.locator('#guidedRuleField').inputValue(),'enquiry.body');
  await page.locator('#guidedCancel').click();
  assert.equal(await page.locator('#flowName').inputValue(),'Save a new enquiry');
  await page.evaluate(()=>moreFlowEditor.showCloudTrace([], 'action'));
  await page.locator('[data-destination-check="action"]').click();
  await page.waitForFunction(()=>document.querySelector('[data-destination-status]').textContent.includes('Parent page is visible'));
  assert.equal(destinationChecks,1);assert.equal(runs,beforeGuidedRuns);
  const manualPicker=page.locator('[data-destination-picker="action"]');
  await manualPicker.getByRole('button',{name:'Browse destinations',exact:true}).click();
  await manualPicker.getByRole('button',{name:'Next destinations',exact:true}).waitFor({state:'visible'});
  await manualPicker.getByRole('button',{name:'Next destinations',exact:true}).click();
  await manualPicker.getByRole('combobox',{name:'Available destinations',exact:true}).selectOption('22222222-2222-4222-8222-222222222222');
  assert.equal(await page.evaluate(()=>moreFlowEditor.getDefinition().nodes.find(node=>node.id==='action').config.parent_page_id),'22222222-2222-4222-8222-222222222222');
  assert.equal(await manualPicker.locator('img').count(),0);

  await page.locator('#slackCheck').click();
  await page.waitForFunction(()=>document.querySelector('#slackStatus').textContent.includes('Slack connection accepted'));
  assert.equal(slackChecks,1);assert.equal(runs,beforeGuidedRuns);
  showCheckCredential=true;
  await page.locator('#apiConnectionDetails').evaluate(element=>{element.open=true;});
  await page.getByRole('button',{name:'Check access for Test Notion',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('#apiConnectionList').textContent.includes('Connection accepted'));
  assert.equal(connectionChecks,1);assert(destinationLists>=2);assert.equal(runs,beforeGuidedRuns);
  const priorInput=await page.evaluate(()=>window.flowInput);
  await page.evaluate(()=>{window.flowInput=JSON.stringify({customer:{name:'PRIVATE_WEBHOOK_SAMPLE',token:'PRIVATE_TOKEN'},count:42});});
  await page.locator('#openWebhookGuide').click();
  assert.match(await page.locator('#webhookGuideState').textContent(),/Create and save/);
  assert.equal(await page.locator('#webhookGuideRuns').isDisabled(),true);
  assert(!/PRIVATE_/.test(await page.locator('#webhookGuideSample').textContent()));
  assert.match(await page.locator('#webhookGuideSample').textContent(),/Example value/);
  assert.equal(runs,beforeGuidedRuns);
  await page.locator('#webhookGuideClose').click();
  await page.evaluate(input=>{window.flowInput=input;},priorInput);
  // Multiple guided actions remain drafts, preserve order and recover all reviewed choices.
  await page.locator('#openGuided').click();
  await page.locator('#guidedSetup').evaluate(element=>{element.open=true;});
  await page.locator('#guidedConnection').selectOption('test-check-credential');
  await page.locator('#guidedDestinationPicker').getByRole('button',{name:'Browse destinations',exact:true}).click();
  await page.locator('#guidedDestinationPicker').getByRole('combobox',{name:'Available destinations',exact:true}).selectOption('11111111-1111-4111-8111-111111111111');
  assert.equal(await page.locator('[data-guided-field="parent_page_id"]').inputValue(),'11111111-1111-4111-8111-111111111111');
  holdDestinationList=true;releaseDestinationList=null;
  const staleResponse=page.waitForResponse(response=>response.url().endsWith('/destinations'));
  await page.locator('#guidedDestinationPicker').getByRole('button',{name:'Browse destinations',exact:true}).click();
  for(let attempt=0;!releaseDestinationList&&attempt<100;attempt++)await new Promise(resolve=>setTimeout(resolve,10));
  assert(releaseDestinationList);
  await page.locator('#guidedConnection').selectOption('');
  releaseDestinationList();holdDestinationList=false;await (await staleResponse).finished();
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  assert.equal(await page.locator('#guidedDestinationPicker select').isVisible(),false,'Old connection results must be ignored');
  await page.locator('#guidedConnection').selectOption('test-check-credential');

  await page.locator('#guidedMoreActions > summary').click();
  await page.locator('#guidedAddAction').click();
  const slackPicker=page.locator('[data-extra-action="0"]');
  await slackPicker.getByRole('button',{name:'Browse destinations',exact:true}).click();
  await slackPicker.getByRole('combobox',{name:'Available destinations',exact:true}).selectOption('C12345678');
  assert.equal(await page.getByRole('textbox',{name:'Slack channel ID for action 2',exact:true}).inputValue(),'C12345678');
  await page.locator('#guidedAddAction').click();
  await page.getByRole('combobox',{name:'Goal for action 3',exact:true}).selectOption('task');
  await page.getByRole('combobox',{name:'Service for action 3',exact:true}).selectOption('notion');
  await page.getByRole('combobox',{name:'Connection for action 3',exact:true}).selectOption('test-check-credential');
  const extraPicker=page.locator('[data-extra-action="1"]');
  await extraPicker.getByRole('button',{name:'Browse destinations',exact:true}).click();
  await extraPicker.getByRole('combobox',{name:'Available destinations',exact:true}).selectOption('11111111-1111-4111-8111-111111111111');
  assert.equal(await page.getByRole('textbox',{name:'Notion parent page ID for action 3',exact:true}).inputValue(),'11111111-1111-4111-8111-111111111111');
  await page.getByRole('button',{name:'Move up action 3',exact:true}).click();
  assert.equal(await page.getByRole('combobox',{name:'Service for action 2',exact:true}).inputValue(),'notion');
  assert.equal(await page.getByRole('textbox',{name:'Slack channel ID for action 3',exact:true}).inputValue(),'C12345678');
  await page.locator('#guidedAddAction').click();await page.locator('#guidedAddAction').click();
  assert.equal(await page.locator('#guidedAddAction').isDisabled(),true);
  await page.getByRole('button',{name:'Remove action 5',exact:true}).click();
  await page.getByRole('button',{name:'Remove action 4',exact:true}).click();
  await page.locator('#guidedSubmit').click();
  assert.match(await page.locator('#guidedReviewSummary').textContent(),/3 actions in order/);
  assert.match(await page.locator('#guidedReviewContent').textContent(),/3\. Slack/);
  assert.equal(runs,beforeGuidedRuns);
  page.once('dialog',dialog=>dialog.accept());await page.locator('#guidedSubmit').click();
  await page.locator('#guidedBuilder').waitFor({state:'hidden'});
  const sequence=await page.evaluate(()=>moreFlowEditor.getDefinition());
  assert(sequence.edges.some(edge=>edge.from==='action'&&edge.to==='action_2'));
  assert(sequence.edges.some(edge=>edge.from==='action_2'&&edge.to==='action_3'));
  assert.deepEqual(['action','action_2','action_3'].map(id=>sequence.nodes.find(step=>step.id===id).type),['notion_page','notion_page','slack_message']);
  await page.locator('#testFlow').click();
  await page.locator('#simulationRun').click();
  await page.waitForFunction(()=>document.querySelector('#simulationSummary').textContent.includes('Simulation completed'));
  assert.match(await page.locator('#console').textContent(),/External steps: 0 mocked, 3 placeholders/);
  await page.locator('#simulationClose').click();
  assert.equal(runs,beforeGuidedRuns);
  await page.reload();await ready(page);
  await page.waitForFunction(()=>document.querySelector('#cloudStatus').textContent.includes('Cloud connected'));
  assert.equal(await page.evaluate(()=>JSON.parse(window.flowInput).customer.name),'Alex');
  await page.locator('#openGuided').click();
  await page.locator('#guidedMoreActions').evaluate(element=>{element.open=true;});
  assert.equal(await page.getByRole('combobox',{name:'Service for action 2',exact:true}).inputValue(),'notion');
  assert.equal(await page.getByRole('textbox',{name:'Slack channel ID for action 3',exact:true}).inputValue(),'C12345678');
  await page.locator('#guidedCancel').click();
  await page.locator('#openGuided').click();
  await page.locator('#guidedMoreActions').evaluate(element=>{element.open=true;});
  await page.locator('#guidedAddAction').click();
  await page.getByRole('combobox',{name:'Goal for action 4',exact:true}).selectOption('capture');
  await page.getByRole('combobox',{name:'Connection for action 4',exact:true}).selectOption('test-airtable');
  const airtablePicker=page.locator('[data-extra-action="2"]');
  await airtablePicker.getByRole('button',{name:'Browse destinations',exact:true}).click();
  await airtablePicker.getByRole('combobox',{name:'Available destinations',exact:true}).selectOption('app1234567890ABCD');
  await airtablePicker.getByRole('button',{name:'Browse destinations',exact:true}).click();
  await airtablePicker.getByRole('combobox',{name:'Available destinations',exact:true}).selectOption('tbl1234567890ABCD');
  assert.equal(await page.getByRole('textbox',{name:'Airtable table ID for action 4',exact:true}).inputValue(),'tbl1234567890ABCD');
  await page.getByRole('textbox',{name:'Airtable base ID for action 4',exact:true}).fill('appABCDEFGHIJKLMN');
  assert.equal(await page.getByRole('textbox',{name:'Airtable table ID for action 4',exact:true}).inputValue(),'');
  await airtablePicker.getByRole('button',{name:'Browse destinations',exact:true}).click();
  await airtablePicker.getByRole('combobox',{name:'Available destinations',exact:true}).selectOption('tblABCDEFGHIJKLMN');
  await page.locator('#guidedSubmit').click();page.once('dialog',dialog=>dialog.accept());await page.locator('#guidedSubmit').click();
  await page.locator('#guidedBuilder').waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>moreFlowEditor.getDefinition().nodes.find(node=>node.id==='action_4').config.table_id),'tblABCDEFGHIJKLMN');
  await page.evaluate(()=>moreFlowEditor.showCloudTrace([], 'action_4'));
  const manualAirtable=page.locator('[data-destination-picker="action_4"]');
  await page.locator('#inspector [data-prop="base_id"]').fill('');
  assert.equal(await page.locator('#inspector [data-prop="table_id"]').inputValue(),'');
  await manualAirtable.getByRole('button',{name:'Browse destinations',exact:true}).click();
  await manualAirtable.getByRole('combobox',{name:'Available destinations',exact:true}).selectOption('app1234567890ABCD');
  await manualAirtable.getByRole('button',{name:'Browse destinations',exact:true}).click();
  await manualAirtable.getByRole('combobox',{name:'Available destinations',exact:true}).selectOption('tbl1234567890ABCD');
  assert.equal(await page.evaluate(()=>moreFlowEditor.getDefinition().nodes.find(node=>node.id==='action_4').config.table_id),'tbl1234567890ABCD');
  assert.equal(runs,beforeGuidedRuns);
  await page.evaluate(()=>moreFlowEditor.showCloudTrace([], 'action_3'));
  const manualSlack=page.locator('[data-destination-picker="action_3"]');
  await manualSlack.getByRole('button',{name:'Browse destinations',exact:true}).click();
  await manualSlack.getByRole('combobox',{name:'Available destinations',exact:true}).selectOption('C12345678');
  assert.equal(await page.locator('#inspector [data-prop="channel"]').inputValue(),'C12345678');
  assert.equal(runs,beforeGuidedRuns);
  const ownerADraft=await page.locator('#flowName').inputValue();

  await page.evaluate(()=>{
   localStorage.setItem('more_api_token','token-b');localStorage.setItem('more_user_id','user-a');
   localStorage.setItem('more.flow.v2:user:user-b',JSON.stringify({name:'User B own draft',nodes:[{id:'t',type:'trigger',x:0,y:0,config:{}}],edges:[]}));
  });
  await page.reload();await ready(page);await page.waitForFunction(()=>document.querySelector('#cloudStatus').textContent.includes('Cloud connected'));
  assert.equal(await page.evaluate(()=>moreFlowAccount.id),'user-b');
  assert.equal(await page.locator('#flowName').inputValue(),'User B own draft');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('more.flow.v2:user:user-a')).name),ownerADraft);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('more.flow.v1')).name),'Unowned legacy draft');

  await page.evaluate(()=>localStorage.setItem('more_api_token','invalid'));
  await page.reload();await ready(page);
  assert.equal(await page.evaluate(()=>!!window.moreFlowAccount),false);
  assert.notEqual(await page.locator('#flowName').inputValue(),'User B own draft','unverified identity must not restore a draft');
  assert.match(await page.locator('#cloudStatus').textContent(),/Sign in again/);
  assert.deepEqual(errors,[]);
  assert.ok(saveRequests>=4);
  console.log('Flow browser publication: verified account isolation, local-save/reload guards, JSONB order, rejected saves, in-flight edits, recovery and pausing passed');
 }finally{
  if(releaseDestinationList)releaseDestinationList();if(releaseSave)releaseSave();if(browser)await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
