'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),express=require('express');
(async()=>{
  const app=express();let posts=0;
  app.get('/test',(_req,res)=>res.send('<!doctype html><body></body>'));app.use('/js',express.static(path.resolve(__dirname,'../js')));
  app.get('/deploy/more/site',(_req,res)=>res.json({site:null}));app.post('/deploy/more',(_req,res)=>{posts++;res.json({job_id:'queued-job'});});app.get('/jobs/queued-job',(_req,res)=>res.json({job:{id:'queued-job',status:'queued'}}));
  const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));let browser;
  try{
    const origin='http://127.0.0.1:'+server.address().port,{chromium}=require('playwright');browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--no-sandbox']});const page=await browser.newPage();
    await page.goto(origin+'/test');await page.addScriptTag({url:origin+'/js/deploy.js'});await page.addScriptTag({url:origin+'/js/site-publishing.js'});
    await page.evaluate(origin=>{window._more_API_BASE=origin;localStorage.setItem('more_api_token','owner');window.ApiBridge={fileId:'project'};window.API={cloudSave:{push:async()=>true,getRevision:()=>1}};window.State={getAllElements:()=>({node:{}})};window.ExportZip={collectLiveHtmlPages:()=>[{}],buildZipBlob:()=>new Promise(resolve=>window.finishExport=resolve)};SitePublishing.open();},origin);
    await page.getByRole('button',{name:'Publish website',exact:true}).click();await page.getByText('Preparing all pages and assets…',{exact:true}).waitFor();assert(await page.getByRole('button',{name:'Close',exact:true}).isEnabled());await page.getByRole('button',{name:'Close',exact:true}).click();await page.locator('#site-publishing').waitFor({state:'detached'});
    await page.evaluate(()=>window.finishExport(new Blob(['zip'])));assert.equal(posts,0,'closing during preparation never starts an upload');
    await page.clock.install();await page.evaluate(()=>{ExportZip.buildZipBlob=async()=>new Blob(['zip']);SitePublishing.open();});
    await page.getByRole('button',{name:'Publish website',exact:true}).click();await page.getByText('Publish queued — waiting for a worker',{exact:false}).waitFor({timeout:5000}).catch(async e=>{console.error(await page.locator('#site-publishing [role=status]').textContent());throw e;});await page.clock.fastForward(22000);await page.getByText('The publish is queued but no worker has picked it up.',{exact:false}).waitFor();assert(await page.getByRole('button',{name:'Publish website',exact:true}).isEnabled());assert(await page.getByRole('button',{name:'Refresh',exact:true}).isEnabled());assert.equal(posts,1);
    console.log('PASS: stalled export remains closable; closing prevents a late upload; queued publishing reports a missing worker and unlocks Refresh.');
  }finally{if(browser)await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
