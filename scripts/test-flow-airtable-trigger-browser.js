'use strict';
/** Real editor UI and synthetic loopback APIs, with no record reads or external writes. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const base='app1234567890ABCD',table='tbl1234567890ABCD',field='fld1234567890ABCD';
let automation=null,saves=0,toggles=0,holdFields=false,releaseFields,health='healthy',fieldCalls=0;
const json=(res,data,status=200)=>{res.statusCode=status;res.setHeader('content-type','application/json');res.end(JSON.stringify(data));};
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/auth/me')return json(res,{user:{id:'trigger-owner'}});
 if(url.pathname==='/flow/credentials')return json(res,{credentials:[{id:'read-connection',name:'Record reader',hostname:'api.airtable.com',
  auth_type:'oauth',provider:'airtable',scopes:['data.records:read','data.records:write','schema.bases:read'],health:'healthy'}]});
 if(url.pathname==='/flow/airtable/fields'){
  let body='';for await(const chunk of req)body+=chunk;const input=JSON.parse(body);
  assert.equal(input.credential_id,'read-connection');assert.equal(input.base_id,base);assert.equal(input.table_id,table);fieldCalls++;
  if(holdFields)await new Promise(resolve=>{releaseFields=resolve;});
  return json(res,{fields:[{id:field,name:'Customer name',type:'singleLineText'},{id:'fldABCDEFGHIJKLMN',name:'<script>Notes</script>',type:'multilineText'}]});
 }
 if(url.pathname==='/flow/credentials/read-connection/destinations'){
  let body='';for await(const chunk of req)body+=chunk;const input=JSON.parse(body);
  return json(res,{items:input.baseId?[{id:table,kind:'airtable_create',label:'Leads',base_id:base,table_id:table}]:
   [{id:base,kind:'airtable_create',label:'Sales',base_id:base}],nextCursor:null,message:'Choose a destination.'});
 }
 if(url.pathname==='/flow'&&req.method==='GET')return json(res,{automations:automation?[automation]:[]});
 if(url.pathname==='/flow'&&req.method==='POST'||url.pathname==='/flow/watch'&&req.method==='PUT'){
  let body='';for await(const chunk of req)body+=chunk;const input=JSON.parse(body);saves++;
  automation={...input,id:'watch',enabled:false};return json(res,{automation},req.method==='POST'?201:200);
 }
 if(url.pathname==='/flow/watch/enabled'){
  let body='';for await(const chunk of req)body+=chunk;toggles++;
  automation.enabled=JSON.parse(body).enabled;return json(res,{automation});
 }
 if(url.pathname==='/flow/watch/trigger-status')return json(res,{trigger:{kind:'airtable',status:health,delivered:2,
  message:health==='backpressure'?'The queue is full. The saved position will be retried.':'Watching for new records.',last_success_at:new Date().toISOString()}});
 if(url.pathname.startsWith('/flow/'))return json(res,{components:[],runs:[],credentials:[],connected:false,queue:{},worker:{status:'online'}});
 const filename=path.resolve(root,'.'+url.pathname);
 if(filename.startsWith(root+path.sep)&&fs.existsSync(filename)&&fs.statSync(filename).isFile()){
  res.setHeader('content-type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml'})[path.extname(filename)]||'application/octet-stream');
  return res.end(fs.readFileSync(filename));
 }
 return json(res,{},404);
});
(async()=>{
 let browser;
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||
   (fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':chromium.executablePath()),args:['--no-sandbox']});
  const context=await browser.newContext({viewport:{width:1440,height:1000}});
  await context.addInitScript(()=>{localStorage.setItem('more_api_base',location.origin);localStorage.setItem('more_api_token','synthetic-token');});
  await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  const page=await context.newPage();page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(origin+'/flow.html');await page.waitForFunction(()=>window.moreFlowEditorReady);await page.evaluate(()=>window.moreFlowEditorReady);
  await page.evaluate(()=>moreFlowEditor.loadDefinition({name:'New record flow',nodes:[{id:'start',type:'trigger',config:{}},
   {id:'log',type:'log',config:{message:'{{airtable.record_id}}'}}],edges:[{from:'start',to:'log'}]}));
  await page.locator('#menuManage > summary').click();await page.locator('#triggerMode').selectOption('airtable');
  assert.equal(await page.locator('#airtableTriggerOptions').isVisible(),true);
  await page.locator('#airtableTriggerConnection').selectOption('read-connection');
  const picker=page.locator('#airtableTriggerDestinations');
  await picker.getByRole('button',{name:'Browse destinations',exact:true}).click();
  await picker.getByRole('combobox',{name:'Available destinations',exact:true}).selectOption(base);
  await picker.getByRole('button',{name:'Browse destinations',exact:true}).click();
  await picker.getByRole('combobox',{name:'Available destinations',exact:true}).selectOption(table);
  await page.locator('#airtableTriggerLoadFields').click();
  await page.locator('#airtableTriggerFields').getByLabel('Customer name',{exact:true}).check();
  assert.equal(await page.locator('#airtableTriggerFields script').count(),0);
  assert.equal(await page.locator('#airtableTriggerFields').getByText('<script>Notes</script>',{exact:true}).count(),1);
  await page.locator('#airtableTriggerMinutes').fill('2');await page.locator('#airtableTriggerMinutes').press('Tab');
  await page.locator('#airtableTriggerExample').click();
  assert.equal(await page.evaluate(()=>JSON.parse(flowInput).airtable.fields.fld1234567890ABCD),'Example value');
  assert.equal(await page.evaluate(()=>JSON.stringify(localStorage).includes('Customer name')),false,'Schema labels must remain transient');
  await page.locator('#cloudSave').click();await page.waitForFunction(()=>document.querySelector('#cloudStatus').textContent.includes('Saved to cloud'));
  assert.equal(saves,1);assert.equal(automation.trigger_kind,'airtable');
  assert.deepEqual(automation.definition.nodes[0].config.airtable_source,{credential_id:'read-connection',base_id:base,table_id:table,poll_minutes:2,field_ids:[field]});
  await page.locator('#cloudToggle').click();await page.waitForFunction(()=>document.querySelector('#airtableTriggerHealth').textContent.includes('Jobs queued: 2'));
  assert.equal(toggles,1);assert.equal(automation.enabled,true);
  const initialSource=automation.definition.nodes[0].config.airtable_source;
  await page.locator('#airtableTriggerTable').fill('tblABCDEFGHIJKLMN');await page.locator('#airtableTriggerTable').press('Tab');
  assert.equal(await page.locator('#cloudRun').isDisabled(),true);assert.equal(await page.locator('#airtableTriggerFields input:checked').count(),0);
  assert.equal(saves,1);await page.locator('#flowUndo').click();
  assert.deepEqual(await page.evaluate(()=>moreFlowEditor.getDefinition().nodes[0].config.airtable_source),initialSource);
  assert.equal(await page.locator('#cloudRun').isDisabled(),false);
  await page.reload();await page.waitForFunction(()=>window.moreFlowEditorReady);await page.evaluate(()=>window.moreFlowEditorReady);
  await page.waitForFunction(()=>document.querySelector('#cloudFlows').value==='watch');await page.locator('#menuManage > summary').click();
  assert.equal(await page.locator('#triggerMode').inputValue(),'airtable');
  assert.equal(await page.locator('#airtableTriggerBase').inputValue(),base);assert.equal(await page.locator('#airtableTriggerConnection').inputValue(),'read-connection');
  assert.equal(await page.locator('#airtableTriggerFields input:checked').count(),1);
  health='backpressure';await page.locator('#airtableTriggerRefresh').click();
  await page.waitForFunction(()=>document.querySelector('#airtableTriggerHealth').textContent.includes('saved position'));
  // A field request for an old selection must not modify a changed draft.
  holdFields=true;await page.locator('#airtableTriggerLoadFields').click();
  for(let n=0;!releaseFields&&n<100;n++)await new Promise(resolve=>setTimeout(resolve,10));assert(releaseFields);
  await page.locator('#airtableTriggerBase').fill('appABCDEFGHIJKLMN');await page.locator('#airtableTriggerBase').press('Tab');
  releaseFields();holdFields=false;
  await page.waitForFunction(()=>!document.querySelector('#airtableTriggerLoadFields').disabled);
  assert.equal(await page.locator('#airtableTriggerFields input').count(),0);assert.equal(await page.locator('#airtableTriggerTable').inputValue(),'');
  assert.equal(saves,1);assert(fieldCalls>=2);assert.deepEqual(errors,[]);
  console.log('Airtable trigger browser: source browsing, field selection, synthetic examples, publication guards, undo/reload, health and stale-request protection passed');
 }finally{
  if(releaseFields)releaseFields();await browser?.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
