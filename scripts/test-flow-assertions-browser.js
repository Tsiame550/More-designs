'use strict';
/** Exercise local step assertions in the real Testing Lab, without a cloud account. */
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
  await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  await page.goto(origin+'/flow.html');
  await page.waitForFunction(()=>!!window.moreFlowEditorReady);
  await page.evaluate(()=>window.moreFlowEditorReady);
  await page.evaluate(()=>moreFlowEditor.loadDefinition({name:'Synthetic checks',nodes:[
   {id:'start',type:'trigger',x:100,y:100,config:{}},
   {id:'done',type:'log',x:400,y:100,config:{message:'Synthetic'}}
  ],edges:[{from:'start',to:'done'}]}));
  await page.locator('#testFlow').click();
  await page.locator('.simulation-suite-details > summary').click();
  await page.locator('#simulationCases').fill(JSON.stringify([
   {name:'Passing checks',input:{private:'PRIVATE_BROWSER_SAMPLE'},assertions:[{node:'done',check:'visited'}]},
   {name:'Failing checks',assertions:[{node:'done',check:'notVisited'}]}
  ]));
  await page.locator('#simulationRunSuite').click();
  await page.waitForFunction(()=>document.querySelector('#simulationSummary').textContent.includes('1/2 passed'));
  assert.match(await page.locator('#simulationSuiteResults').textContent(),/checks 1\/1/);
  await page.locator('#simulationSuiteResults button').nth(1).click();
  assert.match(await page.locator('#simulationSummary').textContent(),/Failed checks: done notVisited/);
  assert(!(await page.locator('.simulation-report').textContent()).includes('PRIVATE_BROWSER_SAMPLE'));
  await page.locator('#simulationClose').click();
  await page.waitForFunction(()=>document.querySelector('#simulationCases').value==='');
  await page.evaluate(()=>moreFlowEditor.loadDefinition({name:'Failure checks',nodes:[
   {id:'start',type:'trigger',x:100,y:100,config:{}},
   {id:'request',type:'http',x:300,y:100,config:{method:'GET',url:'https://example.invalid',output:'response'}},
   {id:'done',type:'log',x:500,y:100,config:{message:'Synthetic'}}
  ],edges:[{from:'start',to:'request'},{from:'request',to:'done'}]}));
  await page.locator('#testFlow').click();
  if(!await page.locator('#simulationCases').isVisible())await page.locator('.simulation-suite-details > summary').click();
  await page.locator('#simulationCases').fill(JSON.stringify([{name:'Timeout expected',failures:{request:'timeout'},
   expectedStatus:'failed',assertions:[{node:'request',check:'status',value:'failed'},{node:'done',check:'notVisited'}]}]));
  await page.locator('#simulationRunSuite').click();
  await page.waitForFunction(()=>document.querySelector('#simulationSummary').textContent.includes('1/1 passed'));
  assert.match(await page.locator('#simulationSteps').textContent(),/timeout/);
  await page.locator('#simulationClose').click();
  await page.waitForFunction(()=>document.querySelector('#simulationFailures').value==='');
  console.log('Flow browser step assertions, failure details and close-time privacy cleanup passed');
 }finally{
  if(browser)await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
