'use strict';
/** Mapping picker and preview exercise the real editor; all APIs are loopback fakes. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const base='app1234567890ABCD',table='tbl1234567890ABCD',nameField='fld1234567890ABCD',scoreField='fldABCDEFGHIJKLMN';
let automation=null,saveBody,providerRequests=0,holdSchema=false,releaseSchema;
const json=(res,data,status=200)=>{res.statusCode=status;res.setHeader('content-type','application/json');res.end(JSON.stringify(data));};
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/auth/me')return json(res,{user:{id:'mapping-owner'}});
 if(url.pathname==='/flow/credentials')return json(res,{credentials:[{id:'connection',name:'Airtable reader',hostname:'api.airtable.com',auth_type:'oauth',provider:'airtable',scopes:['data.records:read','data.records:write','schema.bases:read']}]});
 if(url.pathname==='/flow/airtable/fields'){
  let body='';for await(const chunk of req)body+=chunk;const input=JSON.parse(body);
  assert.equal(input.credential_id,'connection');assert.equal(input.base_id,base);assert.equal(input.table_id,table);
  if(holdSchema)await new Promise(resolve=>{releaseSchema=resolve;});
  return json(res,{fields:[{id:nameField,name:'Name',type:'singleLineText'},{id:scoreField,name:'Score',type:'number'}]});
 }
 if(url.pathname==='/flow'&&req.method==='GET')return json(res,{automations:automation?[automation]:[]});
 if(url.pathname==='/flow'&&req.method==='POST'){
  let body='';for await(const chunk of req)body+=chunk;saveBody=JSON.parse(body);automation={...saveBody,id:'mapped',enabled:false};return json(res,{automation},201);
 }
 if(url.pathname.startsWith('/flow/'))return json(res,{components:[],runs:[],credentials:[],connected:false,queue:{},worker:{status:'online'}});
 if(url.pathname==='/provider-write'){providerRequests++;return json(res,{});}
 const file=path.resolve(root,'.'+url.pathname);
 if(file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile()){
  res.setHeader('content-type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream');return res.end(fs.readFileSync(file));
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
  await context.addInitScript(()=>{localStorage.setItem('more_api_base',location.origin);localStorage.setItem('more_api_token','synthetic-owner-token');});
  await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  const page=await context.newPage();page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(origin+'/flow.html');await page.waitForFunction(()=>window.moreFlowEditorReady);await page.evaluate(()=>window.moreFlowEditorReady);
  const definition={name:'Visual mapping',nodes:[{id:'start',type:'trigger',x:100,y:200,config:{airtable_source:{credential_id:'connection',base_id:base,table_id:table,field_ids:[nameField,scoreField],poll_minutes:1}}},
   {id:'prepare',type:'set',x:360,y:200,label:'Prepared value',config:{key:'prepared',value:'first'}},
   {id:'fetch',type:'http',x:620,y:200,label:'Order response',config:{url:'https://example.invalid/data',output:'response',body:'{}'}},
   {id:'record',type:'airtable_create',x:880,y:200,label:'Save order',config:{credential_id:'connection',base_id:base,table_id:table,fields:'{"Name":"{{name}}"}'}},
   {id:'future',type:'set',x:1140,y:200,config:{key:'future',value:'later'}}],
   edges:[{from:'start',to:'prepare'},{from:'prepare',to:'fetch'},{from:'fetch',to:'record'},{from:'record',to:'future'}]};
  await page.evaluate(definition=>{moreFlowEditor.loadDefinition(definition);window.flowInput=JSON.stringify({name:'Legacy name',customer:{'Full name':' <img src=x onerror=alert(1)> PRIVATE_NAME '},api_token:'PRIVATE_TOKEN',airtable:{fields:{fld1234567890ABCD:'PRIVATE_AIRTABLE_NAME',fldABCDEFGHIJKLMN:0}}});moreFlowEditor.showCloudTrace([],'record');},definition);
  const open=async()=>{await page.getByRole('button',{name:'Map fields for record',exact:true}).click();await page.locator('#flowMappingDialog').waitFor({state:'visible'});};
  await open();
  assert.deepEqual(await page.locator('#mappingSource option').evaluateAll(options=>options.map(option=>option.value)),['start','prepare','fetch']);
  assert.equal((await page.locator('#mappingPath').textContent()).includes('api_token'),false);
  assert.equal((await page.locator('#flowMappingDialog').textContent()).includes('PRIVATE_NAME'),false,'Samples must not be revealed merely by opening the picker');
  await page.locator('#mappingLoadSchema').click();await page.waitForFunction(()=>document.querySelector('#mappingNotice').textContent.includes('Loaded schema names'));
  assert((await page.locator('#mappingPath').textContent()).includes('Name'));
  await page.locator('#mappingSource').selectOption('fetch');
  await page.locator('#mappingSample').evaluate(el=>{el.closest('details').open=true;});
  await page.locator('#mappingSample').fill('{"order":{"id":"PRIVATE_ORDER_ID","total":"12.5"},"api_token":"PRIVATE_TOKEN"}');
  await page.locator('#mappingUseSample').click();assert.equal(await page.locator('#mappingSample').inputValue(),'');
  await page.locator('#mappingSearch').fill('total');
  await page.locator('#mappingPath').selectOption(JSON.stringify(['order','total']));
  await page.locator('#mappingLoadTargetSchema').click();await page.waitForFunction(()=>document.querySelector('#mappingNotice').textContent.includes('Loaded destination'));
  await page.locator('#mappingTargetPath').selectOption(JSON.stringify([scoreField]));
  assert.equal(await page.locator('#mappingTargetType').inputValue(),'number');
  await page.locator('#mappingPreview').click();assert.match(await page.locator('#mappingPreviewOutput').textContent(),/destination type/);
  await page.locator('#mappingTransform').selectOption('number');await page.locator('#mappingPreview').click();
  assert.equal(await page.locator('#mappingPreviewOutput').textContent(),'number · 12.5');
  await page.locator('#mappingApply').click();await page.locator('#flowMappingDialog').waitFor({state:'hidden'});
  const count=()=>page.evaluate(()=>moreFlowEditor.getDefinition().nodes.find(node=>node.id==='record').config.field_mappings?.length||0);
  assert.equal(await count(),1);assert.equal(await page.evaluate(()=>moreFlowEditor.isDirty()),true);
  await page.locator('#flowUndo').click();assert.equal(await count(),0);await page.locator('#flowRedo').click();assert.equal(await count(),1);
  await open();await page.locator('#mappingPath').selectOption(JSON.stringify(['customer','Full name']));
  await page.locator('#mappingTargetPath').selectOption(JSON.stringify(['Name']));await page.locator('#mappingTransform').selectOption('trim');
  await page.locator('#mappingPreview').click();assert((await page.locator('#mappingPreviewOutput').textContent()).includes('PRIVATE_NAME'));
  assert.equal(await page.locator('#mappingPreviewOutput img').count(),0,'Preview values must render as text');
  await page.locator('#mappingApply').click();await page.locator('#flowMappingDialog').waitFor({state:'hidden'});assert.equal(await count(),2);
  // Inspect exact descriptors rather than relying on interpolated path strings.
  const rules=await page.evaluate(()=>moreFlowEditor.getDefinition().nodes.find(node=>node.id==='record').config.field_mappings);
  assert.deepEqual(rules[0].source,{node_id:'fetch',path:['order','total']});assert.equal(rules[0].target.expected_type,'number');
  assert.deepEqual(rules[1].source.path,['customer','Full name']);
  assert.equal(await page.evaluate(()=>JSON.stringify(localStorage).includes('PRIVATE')),false);
  assert.equal(await page.evaluate(()=>JSON.stringify(sessionStorage).includes('PRIVATE')),false);
  await page.locator('#menuManage > summary').click();await page.locator('#cloudSave').click();
  await page.waitForFunction(()=>document.querySelector('#cloudStatus').textContent.includes('Saved to cloud'));
  assert(saveBody);assert(!JSON.stringify(saveBody).includes('PRIVATE'));assert.equal(saveBody.definition.nodes[3].config.field_mappings.length,2);
  // Safe simulation uses these mappings but never calls a provider.
  await page.locator('#testFlow').click();await page.locator('#simulationMocks').fill('{"fetch":{"order":{"total":"12.5"}}}');
  await page.locator('#simulationRun').click();await page.waitForFunction(()=>document.querySelector('#simulationSummary').textContent.includes('Simulation completed'));
  assert.equal(providerRequests,0);await page.locator('#simulationClose').click();
  // Workflow replacement closes the dialog and discards its source examples.
  await open();await page.locator('#mappingSource').selectOption('fetch');
  assert((await page.locator('#mappingPath').textContent()).includes('total'),'Examples can be reused in this editing session');
  await page.evaluate(definition=>moreFlowEditor.loadDefinition(definition),saveBody.definition);
  await page.locator('#flowMappingDialog').waitFor({state:'hidden'});
  await page.evaluate(()=>moreFlowEditor.showCloudTrace([],'record'));await open();await page.locator('#mappingSource').selectOption('fetch');
  assert.equal((await page.locator('#mappingPath').textContent()).includes('total'),false,'Workflow replacement clears memory samples');
  await page.locator('#mappingClose').click();
  // Removing mappings is undoable and updates the publication guard.
  await page.getByRole('button',{name:'Clear all mappings on this step',exact:true}).click();assert.equal(await count(),0);
  assert.equal(await page.locator('#cloudRun').isDisabled(),true);await page.locator('#flowUndo').click();assert.equal(await count(),2);
  await page.reload();await page.waitForFunction(()=>window.moreFlowEditorReady);await page.evaluate(()=>window.moreFlowEditorReady);
  await page.waitForFunction(()=>document.querySelector('#cloudFlows').value==='mapped');
  await page.evaluate(()=>moreFlowEditor.showCloudTrace([],'record'));assert.equal(await count(),2);
  assert.equal(await page.evaluate(()=>JSON.stringify(localStorage).includes('PRIVATE')),false);assert.deepEqual(errors,[]);
  console.log('Flow mapping browser: nested sources, upstream filtering, typed destination schema, preview privacy, transforms, persistence, undo, safe simulation and sample clearing passed');
 }finally{
  if(releaseSchema)releaseSchema();await browser?.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
