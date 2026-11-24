'use strict';
// Use an isolated native_template_check_* Postgres database, or an explicit PGlite module.
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),http=require('http'),express=require('express');
(async()=>{
  let engine,client;
  if(process.env.NATIVE_CATALOG_TEST_ENGINE){const {PGlite}=require(process.env.NATIVE_CATALOG_TEST_ENGINE);engine=new PGlite();}
  else{
    const url=process.env.NATIVE_CATALOG_TEST_URL;
    assert(url&&new URL(url).pathname.startsWith('/native_template_check_'),'Set NATIVE_CATALOG_TEST_URL to an isolated native_template_check_* database.');
    const {Client}=require('pg');client=new Client({connectionString:url});await client.connect();engine={query:(...args)=>client.query(...args),close:()=>client.end()};
  }
  let server,browser,failInsert=false;
  const sqlParams=sql=>{let i=0;return sql.replace(/\?/g,()=>'$'+(++i));};
  const db={
    run:async(sql,params)=>{if(failInsert&&sql.startsWith('INSERT INTO templates'))throw Error('Injected insert failure');return engine.query(sqlParams(sql),params);},
    get:async(sql,params)=>(await engine.query(sqlParams(sql),params)).rows[0],
    all:async(sql,params)=>(await engine.query(sqlParams(sql),params)).rows,
    transaction:async fn=>{await engine.query('BEGIN');try{const result=await fn(db);await engine.query('COMMIT');return result;}catch(e){await engine.query('ROLLBACK');throw e;}}
  };
  try{
    await engine.query('CREATE TABLE templates(id TEXT PRIMARY KEY,name TEXT,category TEXT,description TEXT,preview_url TEXT,code TEXT,featured INT,published INT,created_at TEXT,updated_at TEXT)');
    await engine.query("INSERT INTO templates(id,name,published) VALUES ('old','Previous template',1)");
    const dbFile=require.resolve('../src/lib/db');require.cache[dbFile]={id:dbFile,filename:dbFile,loaded:true,exports:db};
    const {adminRouter,publicRouter}=require('../src/routes/templates'),{requireAdmin}=require('../src/middleware/admin');
    const app=express();app.use(express.json({limit:'10mb'}));app.use(express.urlencoded({extended:false}));process.env.RATE_LIMIT_STORE='memory';app.use('/forms',require('../src/routes/forms').publicRouter);
    app.use('/admin/templates',(req,res,next)=>{const role=req.headers['x-test-role'];if(role)req.user={role,id:'test-owner'};next();},requireAdmin,adminRouter);
    app.use('/templates',publicRouter);app.get('/__test',(req,res)=>res.type('html').send('<!doctype html><html><body></body></html>'));app.use(express.static(path.resolve(__dirname,'..')));
    server=http.createServer(app);await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
    const request=(method='POST',body={replaceExisting:true},role='owner')=>fetch(origin+'/admin/templates/publish-native-collection',{method,headers:{'Content-Type':'application/json',...(role?{'x-test-role':role}:{})},...(method==='POST'?{body:JSON.stringify(body)}:{})});
    assert.equal((await request('POST',{},null)).status,401);
    assert.equal((await request('POST',{},'user')).status,403);
    assert.equal((await request('POST',{})).status,400);
    await fetch(origin+'/templates');assert.equal((await db.get('SELECT COUNT(*)::int n FROM templates')).n,1,'public reads do not publish');
    failInsert=true;assert.equal((await request()).status,500);failInsert=false;
    assert.equal((await db.get('SELECT name FROM templates WHERE id=$1',['old'])).name,'Previous template','failed replacement rolls back deletion');
    const {chromium}=require('playwright');browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
    const context=await browser.newContext({extraHTTPHeaders:{'x-test-role':'owner'}}),page=await context.newPage();
    const source=fs.readFileSync(path.join(__dirname,'../admin.html'),'utf8');const start=source.indexOf('function templatePreviewCode'),end=source.indexOf('/** Filter tpl category.',start);
    await page.goto(origin+'/__test');
    await page.setContent('<button id="publish" onclick="publishNativeCollection(this)">Replace old templates &amp; publish new collection</button><span id="badge-templates"></span><div id="templates-list"></div><p id="status"></p>');
    await page.addScriptTag({url:origin+'/js/native-library.js'});
    await page.evaluate(({origin,script})=>{
      window.api=async(method,route,body)=>{const response=await fetch(origin+route,{method,headers:{'Content-Type':'application/json','x-test-role':'owner'},...(body?{body:JSON.stringify(body)}:{})});const data=await response.json();if(!response.ok)throw Error(data.error);return data;};
      window.renderTemplates=()=>{};window.toast=message=>document.getElementById('status').textContent=message;
      window._allTpl=[];window.eval(script);
    },{origin,script:source.slice(start,end)});
    page.on('dialog',dialog=>dialog.accept());
    await page.getByRole('button',{name:'Replace old templates & publish new collection'}).click();
    await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Published 3'));
    await engine.query('CREATE TABLE files(id TEXT PRIMARY KEY, owner_id TEXT, hidden INT DEFAULT 0)');
    await engine.query('CREATE TABLE file_canvas(file_id TEXT PRIMARY KEY,data TEXT,revision INT,updated_at TEXT)');
    await engine.query('CREATE TABLE form_submissions(id TEXT PRIMARY KEY,file_id TEXT,payload TEXT,ip TEXT,created_at TEXT)');
    const nativeDocument=JSON.parse(require('../src/lib/nativeTemplateCatalog').templates()[0].code);
    await engine.query('INSERT INTO files(id,owner_id) VALUES ($1,$2)',['native-form-check','owner']);
    await engine.query('INSERT INTO file_canvas(file_id,data,revision) VALUES ($1,$2,1)',['native-form-check',JSON.stringify(nativeDocument)]);
    const send=body=>fetch(origin+'/forms/native-form-check/submit',{method:'POST',body:new URLSearchParams(body)});
    assert.equal((await send({})).status,400,'Native form selection is required');
    assert.equal((await send({_more_form:'moss-contact',name:'Test'})).status,400,'Required native fields are checked on the server');
    assert.equal((await send({_more_form:'moss-contact',name:'Test',email:'bad',message:'Hello'})).status,400,'Email checked on the server');
    assert.equal((await send({_more_form:'moss-contact',name:'Test',email:'test@example.test',message:'Integration test'})).status,201);
    const saved=await db.get('SELECT payload FROM form_submissions WHERE file_id=$1',['native-form-check']);
    assert.deepEqual(JSON.parse(saved.payload),{name:'Test',email:'test@example.test',message:'Integration test'},'Actual endpoint stores the form values without internal routing fields');
    for(let i=0;i<8;i++)assert.equal((await send({})).status,400);
    assert.equal((await send({})).status,429,'Form endpoint still enforces its hourly request limit');
    const rows=(await(await fetch(origin+'/templates')).json()).templates;
    assert.deepEqual(rows.map(t=>t.id).sort(),['native-form','native-moss','native-orbit']);
    assert.equal((await(await fetch(origin+'/templates?category=saas')).json()).templates.length,1);
    assert.equal((await(await fetch(origin+'/templates?q=Moss')).json()).templates[0].id,'native-moss');
    for(const t of rows){
      assert.equal(t.format,'native');assert.equal((await fetch(origin+t.preview_url)).status,200,'cover is bundled');
      const detail=(await(await fetch(origin+'/templates/'+t.id)).json()).template;
      const doc=require('../src/lib/htmlToCanvas').canvasFromTemplateCode(detail.code);
      assert.equal(doc.moreNativeTemplate,1);assert(doc.pages[0].frameHeight>900);assert.equal(doc.pages[0].rawPageHtml,null);
      const rendered=await page.evaluate(code=>templatePreviewCode(code),detail.code);assert(rendered.includes('native-library-scene'));assert(!rendered.includes('"moreNativeTemplate"'));
    }
    assert.equal((await fetch(origin+'/templates/old')).status,404);
    assert.equal((await request()).status,200);assert.equal((await db.get('SELECT COUNT(*)::int n FROM templates')).n,3,'repeat publishing does not duplicate');
    console.log('Native catalog: admin UI publishes exactly three; authorization, atomic rollback, public visibility, bundled previews and native payloads and actual form submission storage passed');
  }finally{if(browser)await browser.close();if(server){server.closeAllConnections();await new Promise(r=>server.close(r));}await engine.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
