'use strict';
/** Actual Flow UI with loopback APIs and a synthetic OAuth destination. No provider traffic. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
let reconnect=true,removed=false,authorizeValid=false,failCredentials=false;
const authorizations=[];
const connection={id:'oauth-sales',name:'Sales <workspace>',hostname:'api.airtable.com',provider:'airtable',auth_type:'oauth'};
const json=(res,data,status=200)=>{res.statusCode=status;res.setHeader('content-type','application/json');res.end(JSON.stringify(data));};
const server=http.createServer(async(req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const user=req.headers.authorization==='Bearer owner-a'?'a':req.headers.authorization==='Bearer owner-b'?'b':null;
 if(pathname==='/auth/me')return json(res,user?{user:{id:'owner-'+user}}:{error:'Unauthorized'},user?200:401);
 if(pathname==='/flow/airtable/authorize'){
  assert.equal(user,'a');let raw='';for await(const chunk of req)raw+=chunk;
  authorizations.push(JSON.parse(raw));return json(res,{url:authorizeValid?
   'https://airtable.com/oauth2/v1/authorize?state=synthetic-browser-state':
   'https://untrusted.example.invalid/oauth2/v1/authorize'});
 }
 if(pathname==='/flow/credentials/oauth-sales/check'){
  reconnect=false;return json(res,{ok:true,status:'accepted',message:'Connection accepted.',checked_at:new Date().toISOString()});
 }
 if(pathname==='/flow/credentials/oauth-sales'&&req.method==='DELETE'){
  assert.equal(user,'a');removed=true;return json(res,{ok:true});
 }
 if(pathname==='/flow/credentials'&&failCredentials)return json(res,{error:'Synthetic temporary outage'},503);
 if(pathname==='/flow/credentials')return json(res,{credentials:user==='a'?[
  {id:'legacy-pat',name:'Existing token connection',hostname:'api.airtable.com',auth_type:'bearer'},
  ...(removed?[]:[{...connection,health:reconnect?'reconnect_required':'healthy',reconnect_required:reconnect,
   scopes:['data.records:write','schema.bases:read']}])
 ]:[]});
 if(pathname==='/flow')return json(res,{automations:[]});
 if(pathname.startsWith('/flow/'))return json(res,{components:[],runs:[],connected:false,credentials:[],queue:{},worker:{}});
 const filename=path.resolve(root,'.'+pathname);
 if(filename.startsWith(root+path.sep)&&fs.existsSync(filename)&&fs.statSync(filename).isFile()){
  res.setHeader('content-type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml'})[path.extname(filename)]||'application/octet-stream');
  return res.end(fs.readFileSync(filename));
 }
 json(res,{},404);
});
(async()=>{
 let browser;
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||
   (fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':chromium.executablePath()),args:['--no-sandbox']});
  const context=await browser.newContext({viewport:{width:1440,height:1000}});
  await context.addInitScript(()=>{localStorage.setItem('more_api_base',location.origin);if(!localStorage.getItem('more_api_token'))localStorage.setItem('more_api_token','owner-a');});
  await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  const page=await context.newPage();page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(origin+'/flow.html');
  await page.locator('#airtableReconnectNotice').waitFor({state:'visible'});
  assert.equal(await page.evaluate(()=>document.querySelector('#menuConnect').open),false);
  await page.locator('#airtableReviewConnection').click();
  assert.equal(await page.locator('#apiConnectionDetails').isVisible(),true);
  assert.equal(await page.getByRole('button',{name:'Reconnect Sales <workspace>',exact:true}).isVisible(),true);
  assert.match(await page.locator('#apiConnectionList').textContent(),/Sales <workspace>/);
  assert.equal(await page.locator('#apiConnectionList script').count(),0);
  assert.match(await page.locator('#apiConnectionList').textContent(),/Permissions: write records, browse bases and tables/);
  for(const width of [390,1440]){
   await page.setViewportSize({width,height:1000});
   assert.equal(await page.locator('#apiConnectionList').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  }
  assert.equal(await page.evaluate(()=>moreFlowCredentials.find(c=>c.id==='oauth-sales').hostname),'api.airtable.com');
  // Wrong redirect hosts must be rejected before browser navigation.
  await page.locator('#airtableConnectionName').fill('New sales connection');
  await page.locator('#airtableConnect').click();
  await page.waitForFunction(()=>document.querySelector('#airtableOAuthStatus').textContent.includes('Unexpected'));
  assert.deepEqual(authorizations.at(-1),{name:'New sales connection'});assert(page.url().startsWith(origin));
  await page.getByRole('button',{name:'Reconnect Sales <workspace>',exact:true}).click();
  await page.waitForFunction(()=>!document.querySelector('#airtableConnect').disabled);
  assert.deepEqual(authorizations.at(-1),{credential_id:'oauth-sales'});
  await page.getByRole('button',{name:'Check access for Sales <workspace>',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('#airtableReconnectNotice').hidden);
  assert.match(await page.locator('#apiConnectionStatus').textContent(),/Connection accepted/);
  // Unchanged metadata polling must preserve readiness results and row controls.
  await page.evaluate(()=>{window.airtableCredentialEvents=0;window.addEventListener('more-flow-credentials-changed',()=>window.airtableCredentialEvents++);window.dispatchEvent(new Event('focus'));});
  await page.waitForTimeout(150);
  assert.equal(await page.evaluate(()=>window.airtableCredentialEvents),0);
  failCredentials=true;await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await page.waitForFunction(()=>window.moreFlowCredentials===undefined);
  failCredentials=false;await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await page.waitForFunction(()=>window.moreFlowCredentials?.some(c=>c.id==='oauth-sales'));
  // The permitted redirect is fulfilled locally at its URL, never fetched externally.
  authorizeValid=true;
  await page.route('https://airtable.com/oauth2/v1/authorize?**',route=>route.fulfill({contentType:'text/html',body:'Synthetic Airtable consent'}));
  await page.locator('#airtableAllowRecordReads').check();
  await page.locator('#airtableConnect').click();await page.waitForURL('https://airtable.com/oauth2/v1/authorize?**');
  assert.deepEqual(authorizations.at(-1),{name:'New sales connection',allow_record_reads:true});
  await page.goto(origin+'/flow.html?airtable=denied&keep=1#draft');
  await page.waitForFunction(()=>document.querySelector('#airtableOAuthStatus').textContent.includes('cancelled'));
  assert.equal(new URL(page.url()).searchParams.get('airtable'),null);
  assert.equal(new URL(page.url()).searchParams.get('keep'),'1');assert.equal(new URL(page.url()).hash,'#draft');
  await page.getByRole('button',{name:'Remove Sales <workspace>',exact:true}).waitFor({state:'visible'});
  page.once('dialog',dialog=>dialog.accept());await page.getByRole('button',{name:'Remove Sales <workspace>',exact:true}).click();
  await page.waitForFunction(()=>!moreFlowCredentials.some(c=>c.id==='oauth-sales'));
  assert.equal(await page.evaluate(()=>moreFlowCredentials.some(c=>c.id==='legacy-pat')),true);
  assert.equal(await page.evaluate(()=>JSON.stringify(localStorage).includes('refresh_token')),false);
  await page.evaluate(()=>localStorage.setItem('more_api_token','owner-b'));await page.reload();
  await page.waitForFunction(()=>Array.isArray(window.moreFlowCredentials));
  assert.deepEqual(await page.evaluate(()=>moreFlowCredentials),[]);
  assert.equal(await page.locator('#airtableReconnectNotice').isHidden(),true);
  assert.deepEqual(errors,[]);
  console.log('Airtable OAuth browser: connection selection, safe redirects, stable reconnect requests, health notices, polling, cancellation, removal and account isolation passed');
 }finally{
  await browser?.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
