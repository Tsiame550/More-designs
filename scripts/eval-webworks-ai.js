#!/usr/bin/env node
'use strict';
// Runs the real browser executor against configured providers; never modifies user files.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
require('dotenv').config({path:path.join(root,'.env'),quiet:true});
const router=require('../src/lib/aiRouter');
const briefs=require('./fixtures/ai-eval/briefs.json');
const args=process.argv.slice(2),synthetic=args.includes('--self-test');
const selected=args.find(/** Compute starts with. */ a=>a.startsWith('--case='))?.split('=')[1];
const cap=Number(process.env.AI_EVAL_MAX_CALLS||12);
const out=path.resolve(process.env.AI_EVAL_OUTPUT||path.join(root,'artifacts/ai-eval',new Date().toISOString().replace(/[:.]/g,'-')));
const report={mode:synthetic?'synthetic-runner-check':'live-provider-evaluation',startedAt:new Date().toISOString(),configured:router.configured(),chain:router.providerChain(false),model:router.textModel(),maxCalls:cap,scope:'Isolated editor/executor with real provider calls. Auth, billing and file endpoints are test stubs; Library is deliberately empty and external assets are blocked. This evaluates text/shape design and editing, not production service integration or photo quality.',calls:[],results:[],creativeReview:'Not assessed automatically. Review screenshots for hierarchy, spacing, typography, distinctiveness and fidelity to the brief.'};
const esc=/** Escape text before inserting it into generated markup. Returns the transformed text. */ value=>String(value).replace(/[&<>"']/g,/** Complete String.replace; select c. */ c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/** Write report. Accesses filesystem data. */
function writeReport(){
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));
 const rows=report.results.map(/** Build the formatted text. */ r=>`<article><h2>${esc(r.id)}</h2><p>${esc(r.prompt)}</p><p>${esc(r.error||r.message||'')}</p><pre>${esc(JSON.stringify(r.checks||{},null,2))}</pre>${r.screenshots?.map(/** Build the formatted text. */ file=>`<a href="${esc(file)}"><img style="max-width:100%;max-height:600px" src="${esc(file)}" alt="${esc(file)}"></a>`).join('')||''}<p>Human review: hierarchy __/5 · spacing __/5 · typography __/5 · distinctiveness __/5 · brief fidelity __/5</p></article>`).join('');
 fs.writeFileSync(path.join(out,'index.html'),`<!doctype html><meta charset="utf-8"><title>Webworks AI evaluation</title><style>body{font:14px system-ui;max-width:1100px;margin:40px auto;padding:0 20px;color:#25232c;background:#fafafa}article{background:white;border:1px solid #ddd;border-radius:10px;padding:20px;margin:20px 0}pre{white-space:pre-wrap}h1{font-size:26px}</style><h1>${esc(report.mode)}</h1><p>${esc(report.blocked||report.creativeReview)}</p><p>Provider calls: ${report.calls.length}/${cap}. Synthetic checks do not evaluate creative quality.</p>${rows}`);
}
/** Compute synthetic plan. Returns an object containing mode, width, height, elements. */
function syntheticPlan(request){
 const input=JSON.parse(request.messages.at(-1).content),n=report.calls.length;
 if(input.LIVE_CONTEXT.workflow==='review')return {mode:'chat',message:'Consider aligning the contact action with the heading.',actions:[]};
 if(input.LIVE_CONTEXT.workflow==='finish')return {mode:'edit',actions:[{tool:'set_page_height',height:1600},{tool:'create_element',ref:'services',type:'text',props:{x:80,y:1000,width:700,height:100,text:'Services and contact',fontSize:32}}]};
 if(/Change only the page background/.test(input.request))return {mode:'edit',actions:[{tool:'set_page_background',color:'#008000'}]};
 return {mode:'design',width:1440,height:1000,elements:[{ref:'heading',type:'text',x:80+n*10,y:80,width:800,height:100,text:'Amina Studio — synthetic runner fixture',fontSize:48},{ref:'body',type:'text',x:80,y:250+n*10,width:640,height:100,text:'This fixture checks the evaluation runner, not model quality.',fontSize:20},{ref:'action',type:'button',x:80,y:450,width:220,height:48,text:'Contact us'}]};
}
(/** Initialize the eval webworks ai module in its private scope. Accesses filesystem data. */ async()=>{
 if(!Number.isInteger(cap)||cap<1||cap>100)throw new Error('AI_EVAL_MAX_CALLS must be an integer from 1 to 100.');
 if(selected&&!briefs.some(/** Match b.id to selected. */ b=>b.id===selected))throw new Error('Unknown case: '+selected);
 if(!synthetic&&!router.configured()){
   report.blocked='No provider credentials configured. Add Gemini or Cloudflare credentials to the local .env, then rerun. No live evaluation was performed.';writeReport();console.log(report.blocked+'\nReport: '+path.join(out,'index.html'));process.exitCode=2;return;
 }
 fs.mkdirSync(out,{recursive:true});
 let browser;
 const server=http.createServer(/** Complete http.createServer; run URL and res.setHeader. Accesses filesystem data and writes the HTTP response. */ async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  res.setHeader('Access-Control-Allow-Origin',req.headers.origin||'*');res.setHeader('Access-Control-Allow-Credentials','true');res.setHeader('Access-Control-Allow-Headers','*');res.setHeader('Access-Control-Allow-Methods','GET,POST,PUT,OPTIONS');
  if(req.method==='OPTIONS'){res.end();return;}
  res.setHeader('Content-Type','application/json');
  if(url.pathname==='/ai/messages'){
   if(report.calls.length>=cap){res.statusCode=429;res.end(JSON.stringify({error:'Evaluation call budget reached'}));return;}
   let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>2000000){res.statusCode=413;res.end('{}');return;}}
   const call={index:report.calls.length+1,startedAt:new Date().toISOString()};report.calls.push(call);const start=Date.now();
   try{const body=JSON.parse(raw);const result=synthetic?{text:JSON.stringify(syntheticPlan(body)),provider:'synthetic',model:'runner-fixture'}:await router.complete(body);fs.writeFileSync(path.join(out,'call-'+call.index+'.json'),JSON.stringify({text:result.text,provider:result.provider,model:result.model,finish_reason:result.finish_reason},null,2));Object.assign(call,{provider:result.provider,model:result.model,finishReason:result.finish_reason,latencyMs:Date.now()-start});res.end(JSON.stringify(result));}
   catch(error){call.error=error.message;call.latencyMs=Date.now()-start;res.statusCode=error.status||502;res.end(JSON.stringify({error:error.message}));}return;
  }
  if(url.pathname==='/billing/summary'){res.end(JSON.stringify({plan:'pro',feature_flags:{ai:true}}));return;}
  if(url.pathname==='/media/items'){res.end(JSON.stringify({items:[]}));return;}
  const filename=path.resolve(root,'.'+decodeURIComponent(url.pathname));
  if(/^\/(?:app\.html$|(?:js|css|img|fonts|assets|scripts\/fixtures)\/)/.test(url.pathname)&&filename.startsWith(root+path.sep)&&fs.existsSync(filename)&&fs.statSync(filename).isFile()){
   res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'})[path.extname(filename)]||'application/octet-stream');
   let bytes=fs.readFileSync(filename);if(url.pathname==='/app.html')bytes=bytes.toString().replace('<!-- MORE_EDITOR_SCRIPTS -->',require('./editor-scripts').map(/** Complete require.map. */ src=>'<script src="/'+src+'"></script>').join('\n'));res.end(bytes);return;
  }
  res.end(JSON.stringify({ok:true,user:{id:'ai-evaluation',name:'Evaluator',plan:'pro'},files:[],assets:[],kits:[],templates:[],notifications:[]}));
 });
 try{
  await new Promise(/** Connect completion and rejection for the eval webworks ai promise. */ resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
  const cases=briefs.filter(/** Exclude selected or match b.id to selected. */ b=>!selected||b.id===selected);
  for(const brief of synthetic&&!selected?cases.slice(0,1):cases){
   const context=await browser.newContext({viewport:{width:1440,height:1000}});
   await context.addInitScript(/** Complete context.addInitScript; run localStorage.setItem. Updates browser storage. */ ()=>{try{localStorage.setItem('more_api_token','isolated-evaluation');}catch(_){}});
   await context.route('**/*',/** Complete context.route; compute abort. Performs a network request. */ route=>{const u=new URL(route.request().url());if(u.hostname==='localhost'&&u.port==='3001')return route.continue({url:origin+u.pathname+u.search});if(u.origin===origin||['data:','blob:','about:'].includes(u.protocol))return route.continue();return route.abort();});
   const page=await context.newPage();const pageErrors=[];page.on('pageerror',/** Handle pageerror for page. */ e=>pageErrors.push(e.message));
   await page.goto(origin+'/app.html',{waitUntil:'domcontentloaded'});await page.waitForFunction(/** Complete page.waitForFunction; run document.querySelector. */ ()=>typeof Canvas!=='undefined'&&typeof State!=='undefined'&&document.querySelector('#canvas-viewport'));
   await page.evaluate(/** Complete page.evaluate; run LazyLoader.ai and State.selectElement. */ async seed=>{await LazyLoader.ai();State.set('elements',{});State.set('layerOrder',[]);State.set('rawPageHtml',null);State.set('frameWidth',1440);State.set('frameHeight',900);State.selectElement(null);if(seed)State.addElement({type:'text',text:'Thoughtful spaces',fontFamily:'Arial',fontSize:48,fill:'#333333',x:80,y:80,width:900,height:100});Canvas.renderAll();},brief.seed);
   report.plannedCases=briefs.filter(/** Exclude selected or match b.id to selected. */ b=>!selected||b.id===selected).map(/** Select b.id. */ b=>b.id);
   const steps=[{prompt:brief.prompt,workflow:brief.workflow,kind:'create'},...(synthetic?[]:brief.steps)];
   let stepIndex=0;
   for(const step of steps){
    if(report.calls.length>=cap)break;
    const id=brief.id+'-'+(++stepIndex),entry={id,prompt:step.prompt,kind:step.kind};report.results.push(entry);const start=Date.now();
    console.log('Evaluating '+id+'…');
    try{
     const result=await page.evaluate(/** Complete page.evaluate; build a result with error, message, statuses, elements, checks, html. */ async ({step,requiredText,login})=>{
      const before=JSON.stringify(State.peekElements()),history=State.get('history')?.past?.length||0,statuses=[];
      let outcome,error;
      try{outcome=await AICanvasAgent.execute(step.prompt,{workflow:step.workflow,onStatus:/** Handle status. Returns the result of statuses.push. */ status=>statuses.push(status)});}catch(e){error=e.message;}
      const elements=State.peekElements();const nodes=[];const walk=/** Walk list. Returns the result of list.forEach. */ list=>list.forEach(/** Apply walk to this entry. */ n=>{nodes.push(n);walk(n.children||[]);});walk(Object.values(elements));
      const text=nodes.map(/** Select n.text or build the formatted text. */ n=>n.text||'').join(' '),after=JSON.stringify(elements);
      const signature=AICanvasAgent.signature(elements,State.get('frameWidth'),State.get('frameHeight'));
      const repetition=window.__evalSignature?AICanvasAgent.similarity(window.__evalSignature,signature):null;window.__evalSignature=signature;
      return {error,message:outcome?.message,statuses,elements:structuredClone(elements),checks:{changed:before!==after,structuralSimilarityToPrevious:step.kind==='redesign'?repetition:null,reviewUnchanged:step.workflow==='review'?before===after:null,errorPreservedCanvas:error?before===after:null,requiredCopy:requiredText.every(/** Check membership in text.to lower case. */ t=>text.toLowerCase().includes(t.toLowerCase())),placeholderCopy:/lorem ipsum|text content|your headline here/i.test(text),nativeEmail:login?nodes.some(/** Check n.input type against email. */ n=>n.inputType==='email'):null,nativePassword:login?nodes.some(/** Check n.input type against password. */ n=>n.inputType==='password'):null,nodeCount:nodes.length,textCount:nodes.filter(/** Check n.type against text and select n.text. */ n=>n.type==='text'&&n.text).length,oneHistoryEntry:outcome?.changed?(State.get('history')?.past?.length||0)-history===1:null},html:CodeGen.generatePage('html')};
     },{step,requiredText:brief.requiredText,login:brief.login});
     entry.latencyMs=Date.now()-start;entry.message=result.message;entry.error=result.error;entry.statuses=result.statuses;entry.checks=result.checks;entry.pageErrors=[...pageErrors];
     fs.writeFileSync(path.join(out,id+'.json'),JSON.stringify(result.elements,null,2));fs.writeFileSync(path.join(out,id+'.html'),result.html);
     entry.screenshots=[];await page.screenshot({path:path.join(out,id+'-editor.png')});entry.screenshots.push(id+'-editor.png');
     const preview=await context.newPage();entry.renderChecks={};
     for(const [label,width]of [['desktop',1440],['mobile',390]]){
      await preview.setViewportSize({width,height:1000});await preview.setContent(result.html,{waitUntil:'domcontentloaded'});await preview.evaluate(/** Complete preview.evaluate; select document.fonts.ready. */ ()=>document.fonts.ready);await preview.screenshot({path:path.join(out,id+'-'+label+'.png'),fullPage:true});entry.screenshots.push(id+'-'+label+'.png');
      entry.renderChecks[label]=await preview.evaluate(/** Complete preview.evaluate; build a result with viewportWidth, documentWidth, brokenImages, formFields, unnamedFields, horizontalOverflow. */ ()=>({viewportWidth:innerWidth,documentWidth:document.documentElement.scrollWidth,brokenImages:[...document.images].filter(/** Exclude img.complete or exclude img.natural width. */ img=>!img.complete||!img.naturalWidth).length,formFields:document.querySelectorAll('input,textarea,select').length,unnamedFields:[...document.querySelectorAll('input:not([type=hidden]),textarea,select')].filter(/** Exclude el.get attribute and exclude el.labels.length and exclude el.get attribute. */ el=>!el.getAttribute('aria-label')&&!el.labels?.length&&!el.getAttribute('aria-labelledby')).length,horizontalOverflow:document.documentElement.scrollWidth>innerWidth+2}));
     }
     await preview.close();
    }catch(error){entry.error=error.message;entry.latencyMs=Date.now()-start;}
    writeReport();
   }
   await context.close();if(report.calls.length>=cap)break;
  }
  if(synthetic&&(!report.calls.length||report.results.some(/** Select r.error or exclude r.screenshots.length or exclude r.checks.one history entry against true or select r.render checks.mobile.horizontal overflow. */ r=>r.error||!r.screenshots?.length||r.checks?.oneHistoryEntry!==true||r.renderChecks?.mobile?.horizontalOverflow)))throw new Error('Synthetic runner check failed; inspect the generated report.');
  report.finishedAt=new Date().toISOString();report.budgetExhausted=report.calls.length>=cap;writeReport();console.log('Report: '+path.join(out,'index.html'));
 }finally{await browser?.close();await new Promise(/** Connect completion and rejection for the eval webworks ai promise. */ resolve=>server.close(resolve));}
})().catch(/** Handle a rejected eval webworks ai operation; run writeReport. */ error=>{report.blocked=error.message;writeReport();console.error(error.message);process.exitCode=1;});
