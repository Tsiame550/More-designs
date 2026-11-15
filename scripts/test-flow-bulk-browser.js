'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const revision=require('../src/lib/flowRevision');
const iteration=require('../js/flow-iteration');
const root=path.resolve(__dirname,'..');let automation,batches=[],requests=[],loseResponse=true;
const json=(res,data,status=200)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(data));};
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/auth/me')return json(res,{user:{id:'bulk-owner'}});
 if(url.pathname==='/flow/credentials')return json(res,{credentials:[{id:'source-connection',name:'Sales connection',hostname:'api.airtable.com'}]});
 if(url.pathname==='/flow/airtable/fields')return json(res,{fields:[{id:'fld1234567890ABCD',name:'Customer name'}]});
 if(url.pathname==='/flow'&&req.method==='GET')return json(res,{automations:automation?[automation]:[]});
 if(url.pathname==='/flow'&&req.method==='POST'){
  let raw='';for await(const chunk of req)raw+=chunk;automation={...JSON.parse(raw),id:'bulk-flow',enabled:false};return json(res,{automation},201);
 }
 if(url.pathname==='/flow/bulk-flow/bulk'&&req.method==='POST'){
  let raw='';for await(const chunk of req)raw+=chunk;const body=JSON.parse(raw);requests.push(body);
  assert.equal(body.definition_fingerprint,revision.fingerprint(automation.definition));
  batches=[{id:'batch-one',status:'active',sealed:body.sealed,item_count:body.items.length,progress:{pending:body.items.length},items:body.items.map((_,position)=>({position,status:'pending'}))}];
  if(body.iteration){const expanded=iteration.expand(body.items,body.iteration);Object.assign(batches[0],{iteration:body.iteration,root_count:expanded.roots,leaf_count:expanded.leaves,skipped_count:expanded.skipped,item_count:expanded.items.length,progress:{pending:expanded.items.length},items:expanded.items.map((_,position)=>({position,status:'pending',iteration_paths:expanded.lineage[position],origin_page:body.page_key}))});}
  if(body.source)batches[0].source={provider:'airtable',health:'rate_limited',pages:0,records:0};
  if(loseResponse){loseResponse=false;return json(res,{error:'Synthetic lost response'},503);}return json(res,{id:'batch-one'},202);
 }
 if(url.pathname==='/flow/bulk-flow/bulk'&&req.method==='GET')return json(res,{batches});
 if(url.pathname==='/flow/bulk-flow/bulk/batch-one/control'){
  let raw='';for await(const chunk of req)raw+=chunk;const body=JSON.parse(raw);requests.push(body);
  batches[0].status=body.action==='pause'?'paused':body.action==='cancel'?'cancelled':'active';return json(res,{id:'batch-one'},202);
 }
 if(url.pathname.startsWith('/flow/'))return json(res,{components:[],runs:[],credentials:[],connected:false,queue:{},worker:{status:'online'}});
 const file=path.resolve(root,'.'+url.pathname);if(file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile()){
  res.setHeader('content-type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream');return res.end(fs.readFileSync(file));
 }json(res,{},404);
});
(async()=>{
 let browser;await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':chromium.executablePath()),args:['--no-sandbox']});
  const context=await browser.newContext({viewport:{width:1440,height:1000}});
  await context.addInitScript(()=>{localStorage.setItem('more_api_base',location.origin);localStorage.setItem('more_api_token','synthetic-token');});
  await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  const page=await context.newPage();page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(origin+'/flow.html');await page.waitForFunction(()=>window.moreFlowEditorReady);await page.evaluate(()=>window.moreFlowEditorReady);
  const definition={name:'Bulk browser',nodes:[{id:'t',type:'trigger',x:100,y:100,config:{}},{id:'copy',type:'set',x:350,y:100,config:{key:'copied',value:'{{name}}'}}],edges:[{from:'t',to:'copy'}]};
  await page.evaluate(value=>moreFlowEditor.loadDefinition(value),definition);
  await page.locator('#menuManage > summary').click();await page.locator('#cloudSave').click();await page.waitForFunction(()=>document.querySelector('#cloudStatus').textContent.includes('Saved to cloud'));
  await page.locator('#openFlowBulk').click();await page.locator('#flowBulkDialog').waitFor({state:'visible'});
  await page.locator('#bulkInput').fill('[{"name":"PRIVATE_BULK_<img src=x onerror=alert(1)>"},{"name":"second"}]');
  await page.locator('#bulkSubmit').click();await page.waitForFunction(()=>document.querySelector('#bulkMessage').textContent.includes('authorize'));assert.equal(requests.length,0);
  await page.locator('#bulkConfirm').check();await page.locator('#bulkSubmit').click();await page.waitForFunction(()=>document.querySelector('#bulkMessage').textContent.includes('lost response'));
  assert.equal(requests.length,1);const original=JSON.parse(JSON.stringify(requests[0]));
  await page.locator('#bulkSubmit').click();await page.waitForFunction(()=>document.querySelector('#bulkMessage').textContent.includes('Items accepted'));await page.waitForFunction(()=>!document.querySelector('#bulkSubmit').disabled);assert.equal(requests.length,2);assert.deepEqual(requests[1],original);
  assert.equal(await page.locator('#bulkInput').inputValue(),'');assert.equal(await page.locator('#bulkConfirm').isChecked(),false);
  assert((await page.locator('#bulkRows').textContent()).includes('2 pending'));assert.equal(await page.locator('#bulkRows img').count(),0);
  assert.equal(await page.evaluate(()=>JSON.stringify(localStorage).includes('PRIVATE_BULK')||JSON.stringify(sessionStorage).includes('PRIVATE_BULK')),false);
  await page.getByRole('button',{name:'Pause',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#bulkRows').textContent.includes('paused'));
  await page.getByRole('button',{name:'Resume unstarted',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#bulkRows').textContent.includes('active'));
  page.once('dialog',dialog=>dialog.accept());await page.getByRole('button',{name:'Cancel remaining',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#bulkRows').textContent.includes('cancelled'));
  await page.locator('#bulkInput').fill('[{"name":"PRIVATE_UNSUBMITTED"}]');await page.locator('#bulkClose').click();await page.waitForFunction(()=>document.querySelector('#bulkInput').value==='');
  await page.locator('#openFlowBulk').click();await page.locator('#bulkInput').fill('[{}]');await page.evaluate(value=>{value.nodes[1].config.value='edited';moreFlowEditor.loadDefinition(value);},definition);
  // Publication guard prevents launching a new batch from a modified draft.
  await page.locator('#bulkConfirm').check();await page.locator('#bulkSubmit').click();
  await page.waitForFunction(()=>document.querySelector('#bulkMessage').textContent.includes('Publish changes'));assert.equal(requests.filter(body=>body.items).length,2);
  await page.locator('#bulkClose').click();await page.waitForFunction(()=>!document.querySelector('#flowBulkDialog').open);
  await page.evaluate(value=>moreFlowEditor.loadDefinition(value),automation.definition);
  await page.locator('#openFlowBulk').click();await page.locator('#bulkSourceMode').selectOption('airtable');
  await page.waitForFunction(()=>document.querySelector('#bulkSourceConnection').options.length===2);
  await page.locator('#bulkSourceConnection').selectOption('source-connection');await page.locator('#bulkSourceBase').fill('app1234567890ABCD');await page.locator('#bulkSourceTable').fill('tbl1234567890ABCD');
  await page.locator('#bulkSourceLoadFields').click();await page.waitForFunction(()=>document.querySelector('#bulkMessage').textContent.includes('Field names loaded'));
  await page.locator('#bulkSourceFieldChoices input').check();assert.equal(await page.locator('#bulkSourceFieldIds').inputValue(),'fld1234567890ABCD');
  assert.equal(await page.locator('#bulkInput').isDisabled(),true);await page.locator('#bulkConfirm').check();await page.locator('#bulkSubmit').click();
  await page.waitForFunction(()=>document.querySelector('#bulkMessage').textContent.includes('Items accepted'));await page.waitForFunction(()=>!document.querySelector('#bulkSubmit').disabled);
  const imported=requests.filter(body=>body.source).at(-1);assert.deepEqual(imported.source,{provider:'airtable',credential_id:'source-connection',base_id:'app1234567890ABCD',table_id:'tbl1234567890ABCD',field_ids:['fld1234567890ABCD']});assert.deepEqual(imported.items,[]);assert.equal(imported.sealed,false);
  assert((await page.locator('#bulkRows').textContent()).includes('Waiting for Airtable rate limit'));
  assert.equal(await page.locator('#bulkDestination option').count(),1,'Provider imports cannot receive manual pages');
  assert.equal(await page.getByRole('button',{name:'Restart source scan',exact:true}).count(),1);assert.equal(await page.getByRole('button',{name:'Finish with collected items',exact:true}).count(),1);
  await page.locator('#bulkClose').click();await page.waitForFunction(()=>!document.querySelector('#flowBulkDialog').open);
  await page.locator('#openFlowBulk').click();await page.locator('#bulkInput').fill('[{"customer":"PRIVATE_LOOP_ROOT","orders":[{"lines":[{"Name":"A"},{"Name":"B"}]},{"lines":[]},{"lines":[{"Name":"C"}]}]}]');
  await page.locator('#bulkIterationPaths').evaluate(el=>{el.closest('details').open=true;});await page.locator('#bulkIterationPaths').fill('[["orders"],["lines"]]');await page.locator('#bulkIterationGroup').fill('2');
  await page.locator('#bulkIterationPreview').click();assert.match(await page.locator('#bulkIterationSummary').textContent(),/1 roots · 3 leaves · 2 jobs · 1 empty/);assert(!(await page.locator('#bulkIterationSummary').textContent()).includes('PRIVATE'));
  await page.locator('#bulkIterationPaths').fill('[["missing"]]');await page.locator('#bulkIterationPreview').click();assert.match(await page.locator('#bulkIterationSummary').textContent(),/path is missing/);
  await page.locator('#bulkIterationPaths').fill('[["orders"],["lines"]]');await page.locator('#bulkSealed').uncheck();await page.locator('#bulkConfirm').check();await page.locator('#bulkSubmit').click();await page.waitForFunction(()=>document.querySelector('#bulkMessage').textContent.includes('Items accepted'));await page.waitForFunction(()=>!document.querySelector('#bulkSubmit').disabled);
  const loopRequest=requests.filter(body=>body.iteration).at(-1);assert.deepEqual(loopRequest.iteration,{paths:[['orders'],['lines']],group_size:2});
  assert((await page.locator('#bulkRows').textContent()).includes('3 leaves'));assert((await page.locator('#bulkRows').textContent()).includes('1 › 1 › 2'));assert(!(await page.locator('#bulkRows').textContent()).includes('PRIVATE_LOOP_ROOT'));
  await page.locator('#bulkDestination').selectOption('batch-one');assert.equal(await page.locator('#bulkIterationPaths').isDisabled(),true);assert.equal(await page.locator('#bulkIterationGroup').isDisabled(),true);
  assert.equal(await page.evaluate(()=>JSON.stringify(localStorage).includes('PRIVATE_LOOP_ROOT')||JSON.stringify(sessionStorage).includes('PRIVATE_LOOP_ROOT')),false);
  await page.locator('#bulkClose').click();
  // Airtable batch mode uses the regular inspector, mapping picker and undo history.
  const batchDefinition={name:'Batch action',nodes:[{id:'t',type:'trigger',x:100,y:100,config:{}},{id:'batch',type:'airtable_create',x:400,y:100,config:{credential_id:'source-connection',base_id:'app1234567890ABCD',table_id:'tbl1234567890ABCD',fields:'{"Name":"old"}'}}],edges:[{from:'t',to:'batch'}]};
  await page.evaluate(value=>{moreFlowEditor.loadDefinition(value);window.flowInput=JSON.stringify({loop:{items:[{Name:'PRIVATE_BATCH_NAME',Score:0},{Name:'second',Enabled:false}]}});moreFlowEditor.showCloudTrace([],'batch');},batchDefinition);
  await page.locator('[data-prop="write_mode"]').selectOption('batch');await page.locator('[data-prop="records"]').waitFor();assert.equal(await page.locator('[data-prop="fields"]').count(),0);
  await page.getByRole('button',{name:'Map records for batch',exact:true}).click();await page.locator('#mappingPath').selectOption(JSON.stringify(['loop','items']));await page.locator('#mappingTargetType').selectOption('array');await page.locator('#mappingPreview').click();assert.match(await page.locator('#mappingPreviewOutput').textContent(),/^array/);
  await page.locator('#mappingApply').click();await page.locator('#flowMappingDialog').waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>moreFlowEditor.getDefinition().nodes.find(node=>node.id==='batch').config.field_mappings[0].target.field),'records');
  await page.locator('#flowUndo').click();assert.equal(await page.evaluate(()=>moreFlowEditor.getDefinition().nodes.find(node=>node.id==='batch').config.field_mappings?.length||0),0);
  await page.locator('#flowRedo').click();assert.equal(await page.evaluate(()=>moreFlowEditor.getDefinition().nodes.find(node=>node.id==='batch').config.field_mappings[0].target.field),'records');assert.deepEqual(errors,[]);
  console.log('Flow bulk browser: explicit authorization, stable retry keys, payload privacy, safe progress rendering, pause/resume/cancel sample clearing, Airtable source selection rate-limit health, collection previews, lineage, fixed loop settings and typed batch mapping undo/redo passed');
 }finally{await browser?.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
