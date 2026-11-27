'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path'),AdmZip=require('adm-zip');
(async()=>{
  const modulePath=process.env.SITE_RELEASE_TEST_ENGINE;
  assert(modulePath,'Set SITE_RELEASE_TEST_ENGINE to an isolated @electric-sql/pglite installation.');
  const {PGlite}=require(modulePath),engine=new PGlite(),root=fs.mkdtempSync(path.join(os.tmpdir(),'more-releases-'));
  process.env.HOSTED_SITES_DIR=root;process.env.NODE_ENV='test';process.env.APP_ORIGIN='http://localhost:3001';delete process.env.HOSTING_ORIGIN;
  let failAudit=false,server,browser;
  const params=sql=>{let i=0;return sql.replace(/\?/g,()=>'$'+(++i));};
  const db={get:async(sql,p)=>(await engine.query(params(sql),p)).rows[0],all:async(sql,p)=>(await engine.query(params(sql),p)).rows,run:async(sql,p)=>{if(failAudit&&sql.includes('INSERT INTO deploy_history'))throw Error('Injected audit failure');return engine.query(params(sql),p);},transaction:async fn=>{await engine.query('BEGIN');try{const value=await fn(db);await engine.query('COMMIT');return value;}catch(e){await engine.query('ROLLBACK');throw e;}}};
  const inject=(name,exports)=>{const file=require.resolve(name);require.cache[file]={id:file,filename:file,loaded:true,exports};};
  inject('../src/lib/db',db);inject('../src/lib/deployLimits',{assertDeployAllowed:async()=>({ok:true})});
  try{
    await engine.exec(`CREATE TABLE users(id TEXT PRIMARY KEY);CREATE TABLE files(id TEXT PRIMARY KEY,owner_id TEXT,deploy_url TEXT,updated_at TEXT,hidden INT DEFAULT 0);CREATE TABLE file_canvas(file_id TEXT PRIMARY KEY,data TEXT,revision INT,updated_at TEXT);CREATE TABLE hosted_sites(id TEXT PRIMARY KEY,user_id TEXT,file_id TEXT,slug TEXT UNIQUE,disk_path TEXT,url TEXT,created_at TEXT);CREATE TABLE deploy_history(id TEXT,user_id TEXT,provider TEXT,status TEXT,url TEXT,message TEXT,format TEXT,error_detail TEXT,created_at TEXT);CREATE TABLE form_submissions(id TEXT PRIMARY KEY,file_id TEXT,payload TEXT,ip TEXT,created_at TEXT);`);
    const service=require('../src/lib/siteReleases'),host=require('../src/lib/moreHost');await engine.exec(service.SCHEMA_SQL);
    await db.run("INSERT INTO files(id,owner_id) VALUES ('project','owner'),('foreign','other')");
    const form=name=>({elements:{box:{id:'box',type:'form-container',formName:name,formDestination:'project'},email:{id:'email',type:'form-input',formRef:name,name:'email',inputType:'email',required:true}}});
    await db.run('INSERT INTO file_canvas(file_id,data,revision) VALUES (?,?,1)',['project',JSON.stringify(form('old-form'))]);
    function zip(label,empty=false){const zip=new AdmZip();if(!empty){zip.addFile('index.html',Buffer.from('<h1>'+label+'</h1><a href="about.html">About</a><link rel="stylesheet" href="assets/style.css"><form data-more-project-form="1" action="http://localhost:3001/forms/project/submit"></form>'));zip.addFile('about.html',Buffer.from('<h1>About '+label+'</h1>'));zip.addFile('assets/style.css',Buffer.from('body{color:blue}'));}const file=path.join(root,label+'.zip');zip.writeZip(file);return file;}
    const one=await service.publish('owner',zip('one'),{fileId:'project',title:'Test',baseReleaseId:'',sourceRevision:1});assert.equal(one.version,1);
    assert(fs.readFileSync(path.join(one.siteDir,'index.html'),'utf8').includes('release='+one.release_id));
    await db.run('UPDATE file_canvas SET data=?,revision=2 WHERE file_id=?',[JSON.stringify(form('new-form')),'project']);
    const two=await service.publish('owner',zip('two'),{fileId:'project',baseReleaseId:one.release_id,sourceRevision:2});assert.equal(one.url,two.url);assert.equal(two.version,2);
    assert.equal(fs.readFileSync(host.resolveSiteFile(await service.publishedDir(one.slug),'about.html'),'utf8'),'<h1>About two</h1>');
    await assert.rejects(service.publish('owner',zip('stale'),{fileId:'project',baseReleaseId:one.release_id}),e=>e.status===409);
    await assert.rejects(service.publish('owner',zip('revision'),{fileId:'project',sourceRevision:1}),e=>e.status===409);
    await assert.rejects(service.publish('owner',zip('empty',true),{fileId:'project'}),/index.html/);
    await assert.rejects(service.publish('other',zip('foreign'),{fileId:'project'}),e=>e.status===404);
    await assert.rejects(service.releases('other',one.id),e=>e.status===404);
    await assert.rejects(service.rollback('owner',one.id,one.release_id,'stale'),e=>e.status===409);
    failAudit=true;await assert.rejects(service.publish('owner',zip('failure'),{fileId:'project',baseReleaseId:two.release_id}),/Injected/);failAudit=false;
    assert.equal(await service.publishedDir(one.slug),two.siteDir,'failed SQL leaves prior files live');assert.equal((await service.releases('owner',one.id)).releases.length,2);
    await service.rollback('owner',one.id,one.release_id,two.release_id);assert.equal(await service.publishedDir(one.slug),one.siteDir);assert.equal((await db.get("SELECT revision FROM file_canvas WHERE file_id='project'")).revision,2,'restore does not rewind draft');
    fs.writeFileSync(path.join(root,'secret'),'secret');fs.symlinkSync(path.join(root,'secret'),path.join(one.siteDir,'escape'));assert.equal(host.resolveSiteFile(one.siteDir,'escape'),null);fs.unlinkSync(path.join(one.siteDir,'escape'));assert.equal(host.resolveSiteFile(one.siteDir,'../secret'),null);
    fs.appendFileSync(path.join(two.siteDir,'index.html'),'tampered');await assert.rejects(service.rollback('owner',one.id,two.release_id,one.release_id),/files changed/);
    const unsafe=new AdmZip();unsafe.addFile('index.html',Buffer.from('test'));unsafe.addFile('.env',Buffer.from('hidden'));unsafe.writeZip(path.join(root,'unsafe.zip'));await assert.rejects(service.publish('owner',path.join(root,'unsafe.zip'),{}),/unsafe path/);
    await db.run("INSERT INTO files(id,owner_id) VALUES ('legacy','owner')");const legacyDir=path.join(root,'legacy-site');fs.mkdirSync(legacyDir);fs.writeFileSync(path.join(legacyDir,'index.html'),'Previous live website');
    await db.run('INSERT INTO hosted_sites(id,user_id,file_id,slug,disk_path,url,created_at) VALUES (?,?,?,?,?,?,?)',['legacy-site','owner','legacy','legacy-site',legacyDir,'http://localhost:3001/h/legacy-site/',new Date().toISOString()]);
    const migrated=await service.publish('owner',zip('migrated'),{fileId:'legacy',baseReleaseId:''});const history=await service.releases('owner','legacy-site');assert.equal(migrated.version,2);assert.equal(history.releases[1].kind,'legacy');await service.rollback('owner','legacy-site',history.releases[1].id,migrated.release_id);assert.equal(fs.readFileSync(path.join(await service.publishedDir('legacy-site'),'index.html'),'utf8'),'Previous live website');
    const express=require('express'),app=express();app.use(express.urlencoded({extended:false}));app.use(express.json());process.env.RATE_LIMIT_STORE='memory';app.use('/forms',require('../src/routes/forms').publicRouter);
    inject('../src/middleware/auth',{requireAuth:(req,res,next)=>{const id=req.headers.authorization?.replace('Bearer ','');if(!id)return res.status(401).json({error:'Sign in'});req.user={id};next();}});
    const upload=require('multer')({dest:root});let uploaded;
    app.post('/deploy/more',upload.single('zip'),async(req,res)=>{try{uploaded=req.body;const result=await service.publish('owner',req.file.path,{fileId:req.body.file_id,baseReleaseId:req.body.base_release_id,sourceRevision:req.body.source_revision,label:req.body.release_label});res.json(result);}catch(e){res.status(e.status||500).json({error:e.message});}finally{if(req.file)fs.rmSync(req.file.path,{force:true});}});
    app.use('/deploy',require('../src/routes/deploy'));
    const hosting=require('../src/lib/siteHosting');app.use(hosting.visitorOriginOnly);app.use(hosting.staticGuard(path.resolve(__dirname,'..')));app.get('/h/:slug',hosting.serveHosted);app.get('/h/:slug/*path',hosting.serveHosted);
    let blocked=false;hosting.staticGuard(path.dirname(root))({path:'/'+path.basename(root)+'/secret'},{sendStatus:code=>{assert.equal(code,404);blocked=true;}},()=>{});assert(blocked,'editor static routes cannot expose hosted bytes');
    app.get('/test',(_req,res)=>res.send('<!doctype html><body></body>'));app.use('/js',express.static(path.resolve(__dirname,'../js')));
    server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const origin='http://127.0.0.1:'+server.address().port;
    assert.equal((await fetch(origin+'/h/'+one.slug+'/assets/style.css')).status,200);
    assert.equal(await (await fetch(origin+'/h/'+one.slug+'/about.html')).text(),'<h1>About one</h1>');
    assert.equal((await fetch(origin+'/h/'+one.slug,{redirect:'manual'})).status,308);
    let response=await fetch(origin+'/forms/project/submit?release='+one.release_id,{method:'POST',body:new URLSearchParams({_more_form:'old-form',email:'test@example.test'})});assert.equal(response.status,201,'restored form uses saved release schema');
    response=await fetch(origin+'/forms/project/submit?release='+two.release_id,{method:'POST',body:new URLSearchParams({_more_form:'new-form',email:'test@example.test'})});assert.equal(response.status,409,'inactive form version is refused');
    // Browser panel calls real release reads/restores; compilation/upload is covered separately.
    const {chromium}=require('playwright');browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--no-sandbox']});const page=await browser.newPage();await page.goto(origin+'/test');
    const third=await service.publish('owner',zip('three'),{fileId:'project',baseReleaseId:one.release_id,sourceRevision:2});
    await page.evaluate(()=>{window.ApiBridge={fileId:'project'};window.Deploy={apiBase:()=>'',token:()=> 'owner'};});await page.addScriptTag({url:origin+'/js/site-publishing.js'});await page.evaluate(()=>SitePublishing.open());await page.getByText('v3 · Version 3 · Live',{exact:false}).waitFor();assert(await page.getByText('local preview; other people cannot visit this URL.',{exact:false}).isVisible());
    page.on('dialog',d=>d.accept());await page.getByRole('button',{name:'Restore v1',exact:true}).click();await page.getByText('Version 1 is live. Your editor draft is unchanged.',{exact:true}).waitFor();assert.equal(await service.publishedDir(one.slug),one.siteDir);
    await page.getByRole('button',{name:'Close',exact:true}).click();await page.locator('#site-publishing').waitFor({state:'detached'});
    assert.equal((await fetch(origin+'/deploy/more/sites/'+one.id+'/releases')).status,401);
    assert.equal((await fetch(origin+'/deploy/more/sites/'+one.id+'/releases',{headers:{Authorization:'Bearer other'}})).status,404);
    // Real deploy client sends a ZIP plus optimistic release and saved-revision metadata.
    await page.addScriptTag({url:origin+'/js/deploy.js'});
    await page.evaluate(({origin,bytes})=>{
      localStorage.setItem('more_api_token','owner');window._more_API_BASE=origin;
      window.State={getAllElements:()=>({node:{}})};
      window.API={cloudSave:{push:async()=>true,getRevision:()=>2}};
      window.ExportZip={collectLiveHtmlPages:()=>[{}],buildZipBlob:async()=>new Blob([Uint8Array.from(atob(bytes),c=>c.charCodeAt(0))],{type:'application/zip'})};
      SitePublishing.open();
    },{origin,bytes:fs.readFileSync(zip('browser')).toString('base64')});
    await page.getByRole('button',{name:'Publish update',exact:true}).waitFor();await page.locator('[data-label]').fill('Browser release');await page.getByRole('button',{name:'Publish update',exact:true}).click();await page.getByText('Website published. The URL above opens the live release.',{exact:true}).waitFor();
    assert.equal(uploaded.base_release_id,one.release_id);assert.equal(uploaded.source_revision,'2');assert.equal(uploaded.scope,'full');assert.equal(uploaded.release_label,'Browser release');
    assert.equal((await service.releases('owner',one.id)).releases[0].version,4);
    process.env.NODE_ENV='production';assert.throws(()=>service.hostingOrigin(),/separate HTTPS/);process.env.HOSTING_ORIGIN='https://published.example.test';assert.equal(service.hostingOrigin(),'https://published.example.test');
    assert.equal((await fetch(origin+'/h/'+one.slug+'/',{redirect:'manual'})).headers.get('location'),'https://published.example.test/h/'+one.slug+'/');
    assert.equal(await new Promise((resolve,reject)=>{require('http').get(origin+'/test',{headers:{Host:'published.example.test'}},res=>{res.resume();resolve(res.statusCode);}).on('error',reject);}),404);
    console.log('PASS: immutable releases, stable URLs, full pages/assets, restore, SQL failure recovery, stale revision guards, ownership, path confinement, release-pinned forms and browser restore panel.');
  }finally{if(browser)await browser.close();if(server){server.closeAllConnections();await new Promise(r=>server.close(r));}await engine.close();fs.rmSync(root,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
