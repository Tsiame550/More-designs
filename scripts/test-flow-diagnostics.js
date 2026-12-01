'use strict';
/* Manual workflow preflight checks; no API, browser, or database required. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const engine=require('../js/flow-engine');
const diagnostics=require('../js/flow-diagnostics');
const page=fs.readFileSync(path.join(__dirname,'..','flow.html'),'utf8');
const cloud=fs.readFileSync(path.join(__dirname,'..','js/flow-cloud.js'),'utf8');
const make=()=>({
 nodes:[
  {id:'start',type:'trigger',config:{}},
  {id:'set',type:'set',config:{key:'name',value:'Hello'}},
  {id:'check',type:'condition',config:{field:'name',operator:'exists'}},
  {id:'yes',type:'log',config:{message:'OK'}},
  {id:'no',type:'log',config:{message:'No'}},
 ],
 edges:[
  {from:'start',to:'set'},
  {from:'set',to:'check'},
  {from:'check',to:'yes',branch:'true'},
  {from:'check',to:'no',branch:'false'},
 ]
});
const base=make();
assert.deepEqual(diagnostics.inspect(base,engine),{ready:true,issues:[]});
const disconnected=make();disconnected.edges.pop();
const result=diagnostics.inspect(disconnected,engine);
assert.equal(result.ready,false);
assert.ok(result.issues.some(i=>i.code==='disconnected'&&i.nodeId==='no'));
assert.ok(result.issues.some(i=>i.code==='missing_branch'&&i.level==='warning'));
const incomplete=make();
incomplete.edges.pop();incomplete.nodes.pop();
const warning=diagnostics.inspect(incomplete,engine);
assert.equal(warning.ready,true,'A deliberately unused condition branch is only a warning');
const badKey=make();badKey.nodes[1].config.key='__proto__';
assert.ok(diagnostics.inspect(badKey,engine).issues.some(i=>i.code==='set_field'));
const badHttp=make();badHttp.nodes[1]={id:'set',type:'http',config:{url:'http://example.com',headers:'{bad',body:'not json',output:'constructor'}};
const bad=diagnostics.inspect(badHttp,engine);
for(const code of ['http_url','http_headers','http_body','output_field'])
 assert.ok(bad.issues.some(i=>i.code===code),code);
const badExternal=make();
badExternal.nodes[1]={id:'set',type:'github_issue',config:{}};
assert.ok(diagnostics.inspect(badExternal,engine).issues.some(i=>i.code==='github_setup'));
const cycle=make();cycle.edges=[{from:'start',to:'set'},{from:'check',to:'yes',branch:'true'},{from:'yes',to:'check'}];
assert.ok(diagnostics.inspect(cycle,engine).issues.some(i=>i.code==='invalid_graph'));
const snapshot=JSON.stringify(base);
diagnostics.inspect(base,engine);
assert.equal(JSON.stringify(base),snapshot,'Preflight must not mutate workflow');
assert.match(page,/id="validateFlow"/);
assert.match(page,/id="flowValidation"/);
assert.match(page,/validateDefinition\(options=\{\}\)/);
assert.match(page,/validateCurrent\(\{focus:true\}\)/);
assert.match(cloud,/editor\.validateDefinition\(\)/);
for(const script of page.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g))
 if(script[1].trim())new Function(script[1]);
console.log('MORE Flow preflight diagnostics checks passed.');

const connected={nodes:[{id:'t',type:'trigger'},{id:'a',type:'github_issue',config:{credential_id:'test',owner:'example',repository:'demo',title:'Test'}}],edges:[{from:'t',to:'a'}]};
assert.equal(diagnostics.inspect(connected,engine,{cloud:true,credentials:[]}).ready,false);
assert.equal(diagnostics.inspect(connected,engine,{credentials:[]}).ready,true,'Local guidance must not block drafts');
assert.equal(diagnostics.inspect(connected,engine,{cloud:true,credentials:[{id:'test',hostname:'api.github.com'}]}).ready,true);
assert(diagnostics.inspect(connected,engine,{cloud:true,credentials:[{id:'test',hostname:'wrong.example'}]}).issues.some(i=>i.code==='connection_host'));
connected.nodes[1]={id:'a',type:'slack_message',config:{channel:'C12345678',message:'Hello'}};
assert.equal(diagnostics.inspect(connected,engine,{cloud:true,slackConnected:false}).ready,false);
assert.equal(diagnostics.inspect(connected,engine,{cloud:true,slackConnected:true}).ready,true);
