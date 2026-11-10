'use strict';
/**
 * Privacy regression tests: no raw run values may survive cloud persistence
 * or appear in the local/cloud step debugger.
 */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Module=require('node:module');
const debug=require('../js/flow-debug-view');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');

const example={
 status:'success',
 logs:['SECRET_LOG_VALUE_117'],
 data:{customer_email:'private@example.invalid',api_token:'SECRET_TOKEN_117',
       order:{number:'PRIVATE_NUMBER_117'},count:42},
 events:[{nodeId:'start',type:'trigger',status:'success',at:'2026-11-08T00:00:00.000Z',
  snapshot:{customer_email:'private@example.invalid',api_token:'SECRET_TOKEN_117'}},
  {nodeId:'next',type:'set',status:'success',at:'2026-11-08T00:00:01.000Z',
   snapshot:{customer_email:'private@example.invalid',api_token:'SECRET_TOKEN_117',
    count:42,order:{number:'PRIVATE_NUMBER_117'}}}]
};
const summary=debug.summarize(example);
const serialized=JSON.stringify(summary);
for(const privateValue of ['private@example.invalid','SECRET_TOKEN_117','SECRET_LOG_VALUE_117','PRIVATE_NUMBER_117'])
 assert.ok(!serialized.includes(privateValue),'Leaked sensitive content: '+privateValue);
assert.ok(!serialized.includes('api_token'),'Secret-looking field name must be omitted');
assert.deepEqual(summary.fields,[
 {field:'customer_email',type:'string'},{field:'order',type:'object'},{field:'count',type:'number'}
]);
assert.equal(summary.events.length,2);
assert.deepEqual(debug.dataShape({nil:null,arr:[],flag:true}),[
 {field:'nil',type:'null'},{field:'arr',type:'array'},{field:'flag',type:'boolean'}
]);
const db={
 async get(sql){return sql.includes('flow_automations')?
  {id:'flow-one',user_id:'user-one',definition:{nodes:[],edges:[]}}:null;},
 async all(){return []},async run(){}
};
const engine={run:async()=>example};
const original=Module._load;
Module._load=function(request,parent,isMain){
 const parentFile=(parent?.filename||'').replaceAll('\\','/');
 if(parentFile.endsWith('/src/lib/flowAutomations.js')){
  if(request==='./db')return db;
  if(request==='../../js/flow-engine')return engine;
  if(request==='./jobs')return {enqueue:async()=>({id:'fake'})};
  if(request==='./flowHttpAction')return {httpAction:async()=>{}};
  if(['./flowSlack','./flowGitHub','./flowAirtable','./flowNotion','./flowApiCredentials']
    .includes(request))return {};
  if(request==='uuid')return {v4:()=> 'test-id'};
 }
 return original.call(this,request,parent,isMain);
};
let automations;
try{automations=require('../src/lib/flowAutomations');}
finally{Module._load=original;}
(async()=>{
 const saved=await automations.execute({
  user_id:'user-one',payload:{automationId:'flow-one',input:{},definitionFingerprint:require('../src/lib/flowRevision').fingerprint({nodes:[],edges:[]})}
 });
 assert.deepEqual(saved,summary);
 const persisted=JSON.stringify(saved);
 assert.ok(!persisted.includes('private@example.invalid'));
 assert.ok(!persisted.includes('SECRET_TOKEN_117'));
 assert.ok(!persisted.includes('SECRET_LOG_VALUE_117'));
 const page=read('flow.html'),cloud=read('js/flow-cloud.js');
 assert.match(page,/MoreFlowDebugView\.summarize\(result\)/);
 assert.match(page,/MoreFlowDebugView\.dataShape\(trace\.snapshot\)/);
 assert.doesNotMatch(page,/JSON\.stringify\(trace\.snapshot,null,2\)/);
 assert.doesNotMatch(page,/for\(const msg of result\.logs\)/);
 assert.doesNotMatch(page,/JSON\.stringify\(result\.data,null,2\)/);
 assert.doesNotMatch(cloud,/result\.logs\.join\('\\n'\)/);
 assert.doesNotMatch(cloud,/JSON\.stringify\(result\.data, null, 2\)/);
 assert.match(cloud,/Array\.isArray\(result\.fields\)/);
 for(const tag of page.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g))
  if(tag[1].trim())new Function(tag[1]);
 console.log('MORE Flow private debugger checks passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
