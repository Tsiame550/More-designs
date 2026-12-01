'use strict';
/** Browser coverage of private version previews and account usage with synthetic APIs. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const filename=path.resolve(root,'.'+pathname);
 if(filename.startsWith(root+path.sep)&&fs.existsSync(filename)&&fs.statSync(filename).isFile()){
  res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml'})[path.extname(filename)]||'application/octet-stream');
  return res.end(fs.readFileSync(filename));
 }
 res.statusCode=401;res.setHeader('Content-Type','application/json');res.end('{}');
});
(async()=>{
 let browser;
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
  const page=await browser.newPage();
  const definition={name:'Example',nodes:[{id:'start',type:'trigger',x:100,y:100,config:{}}],edges:[]};
  const automation={id:'example',name:'Example',definition,trigger_kind:'manual',enabled:false};
  let failUsage=false;
  await page.addInitScript(()=>{
   localStorage.setItem('more_api_base',location.origin);
   localStorage.setItem('more_api_token','synthetic-token');
  });
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(url.origin!==origin)return route.abort();
   const reply=(body,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
   if(url.pathname==='/auth/me')return reply({user:{id:'synthetic-owner'}});
   if(url.pathname==='/flow')return reply({automations:[automation]});
   if(url.pathname==='/flow/usage'){
    if(failUsage)return reply({error:'Synthetic usage unavailable'},503);
    const month=url.searchParams.get('month');
    const historical=month!==new Date().toISOString().slice(0,7);
    return reply({usage:{month,total:historical?0:85,monthly_limit:historical?null:100,
     remaining:historical?null:15,sources:[],daily:[],note:'Synthetic only',
     workflows:historical?[]:[{name:'<script>Example</script>',count:80},{name:'Deleted workflow',count:3}],other_workflow_runs:historical?0:2}});
   }
   if(url.pathname==='/flow/example/versions')return reply({current_fingerprint:'a'.repeat(64),versions:[
    {id:'cosmetic',reason:'saved',created_at:new Date().toISOString()},
    {id:'behavior',reason:'saved',created_at:new Date().toISOString()}
   ]});
   if(url.pathname.startsWith('/flow/example/versions/')){
    const cosmetic=url.pathname.endsWith('/cosmetic');
    const snapshot=JSON.parse(JSON.stringify(automation));
    snapshot.definition.nodes[0].x=400;
    if(!cosmetic)snapshot.definition.nodes[0].config={message:'PRIVATE_VERSION_VALUE'};
    return reply({version:{id:cosmetic?'cosmetic':'behavior',snapshot,reason:'saved',created_at:new Date().toISOString()}});
   }
   if(url.pathname==='/flow/example/readiness')return reply({readiness:{blocked:false,
    checks:[{nodeId:'start',status:'review',message:'Synthetic check'}],note:'Read-only checks do not guarantee write permissions.'}});
   if(url.pathname==='/flow/example/runs')return reply({runs:[]});
   if(url.pathname.startsWith('/flow/'))return reply({credentials:[],connected:false,queue:{},worker:{}});
   return route.continue();
  });
  await page.goto(origin+'/flow.html');
  await page.waitForFunction(()=>!!window.moreFlowEditorReady);await page.evaluate(()=>window.moreFlowEditorReady);
  await page.waitForFunction(()=>document.querySelector('#cloudFlows option[value="example"]'));
  await page.locator('#cloudFlows').selectOption('example');
  await page.waitForFunction(()=>!document.querySelector('#openFlowVersions').disabled);
  await page.getByText('Connection readiness',{exact:true}).click();
  await page.locator('#checkFlowReadiness').click();
  await page.waitForFunction(()=>!document.querySelector('#checkFlowReadiness').disabled);
  assert.match(await page.locator('#flowReadinessStatus').textContent(),/do not guarantee write permissions/);
  assert.match(await page.locator('#flowReadinessChecks').textContent(),/Synthetic check/);
  await page.evaluate(()=>window.dispatchEvent(new Event('more-flow-credentials-changed')));
  assert.equal(await page.locator('#flowReadinessChecks').textContent(),'');
  await page.locator('#openFlowVersions').click();
  await page.locator('[data-version-id="cosmetic"]').click();
  await page.waitForFunction(()=>document.querySelector('#flowVersionsImpact').textContent.includes('Only presentation'));
  assert.equal(await page.locator('#flowVersionsChanges').isVisible(),false);
  await page.locator('[data-version-id="behavior"]').click();
  await page.waitForFunction(()=>document.querySelector('#flowVersionsImpact').textContent.includes('changes workflow behavior'));
  assert(!(await page.locator('#flowVersionsDialog').textContent()).includes('PRIVATE_VERSION_VALUE'));
  await page.locator('#flowVersionsClose').click();
  await page.locator('#openFlowUsage').click();
  await page.waitForFunction(()=>document.querySelector('#flowUsageTotal').textContent==='85');
  assert.match(await page.locator('#flowUsageWarning').textContent(),/15 runs remain/);
  await page.locator('#flowUsageDialog details > summary').click();
  assert.match(await page.locator('#flowUsageWorkflows').textContent(),/<script>Example<\/script>/);
  assert.equal(await page.locator('#flowUsageWorkflows script').count(),0);
  assert.match(await page.locator('#flowUsageWorkflows').textContent(),/Other workflows/);
  const months=await page.locator('#flowUsageMonth option').evaluateAll(options=>options.map(option=>option.value));
  await page.locator('#flowUsageMonth').selectOption(months[1]);
  await page.waitForFunction(()=>document.querySelector('#flowUsageTotal').textContent==='0');
  assert.equal(await page.locator('#flowUsageWarning').isVisible(),false);
  assert(!(await page.locator('#flowUsageWorkflows').textContent()).includes('Example'));
  failUsage=true;await page.locator('#flowUsageMonth').selectOption(months[0]);
  await page.waitForFunction(()=>document.querySelector('#flowUsageStatus').textContent.includes('Synthetic usage unavailable'));
  assert.equal(await page.locator('#flowUsageTotal').textContent(),'—');
  assert.equal(await page.locator('#flowUsageWarning').isVisible(),false);
  console.log('Flow insights browser: restore impact, private previews, escaped workflow names, quota warnings and month/error cleanup passed');
 }finally{
  if(browser)await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
