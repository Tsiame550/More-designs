/* MORE Flow GitHub issue action unit checks.
 * Run: node scripts/test-flow-github.js
 * All provider calls are mocked; this never creates a real issue.
 */
'use strict';
const assert=require('node:assert/strict');
const {createIssue}=require('../src/lib/flowGitHub');
const engine=require('../js/flow-engine');
async function main(){
  let captured=null;
  const deps={
    allowlist:'api.github.com',
    lookup:async()=>[{address:'8.8.8.8',family:4}],
    bearerHeader:async(userId,id,hostname)=>{
      assert.equal(userId,'owner-1');
      assert.equal(id,'credential-1');
      assert.equal(hostname,'api.github.com');
      return 'Bearer test-token';
    },
    fetch:async(url,opts)=>{
      captured={url,opts};
      return {ok:true,status:201,headers:{get:()=>null},body:new Response(JSON.stringify({
        number:17,html_url:'https://github.com/example/project/issues/17'
      })).body};
    }
  };
  const node={id:'issue',type:'github_issue',config:{
    credential_id:'credential-1',owner:'example',repository:'project',
    title:'Bug: {{title}}',body:'Report: {{description}}',output:'created_issue'
  }};
  const result=await createIssue('owner-1',node,{title:'broken flow',description:'debug text'},
    engine.interpolate,deps);
  assert.deepEqual(result,{number:17,url:'https://github.com/example/project/issues/17'});
  assert.equal(captured.url,'https://api.github.com/repos/example/project/issues');
  assert.equal(captured.opts.redirect,'error');
  assert.equal(captured.opts.method,'POST');
  assert.equal(captured.opts.headers.authorization,'Bearer test-token');
  assert.equal(captured.opts.headers['x-github-api-version'],'2022-11-28');
  assert.deepEqual(JSON.parse(captured.opts.body),{title:'Bug: broken flow',body:'Report: debug text'});
  for(const owner of ['.','../other','bad/name','a?x']){
    await assert.rejects(createIssue('owner-1',{config:{...node.config,owner}}, {},engine.interpolate,deps),/Invalid GitHub/);
  }
  await assert.rejects(createIssue('owner-1',node,{},engine.interpolate,{
    ...deps,lookup:async()=>[{address:'127.0.0.1',family:4}],
    fetch:async()=>{throw Error('network should not be called');}
  }),/blocked address/);
  await assert.rejects(createIssue('owner-1',node,{},engine.interpolate,{
    ...deps,allowlist:'another.example.com'
  }),/allowlisted/);
  // A lookalike origin or mismatched repository must not enter workflow data.
  for(const url of [
    'https://github.com.evil.example/example/project/issues/17',
    'https://github.com/different/project/issues/17',
    'https://github.com/example/project/issues/18'
  ]){
    await assert.rejects(createIssue('owner-1',node,{},engine.interpolate,{
      ...deps,fetch:async()=>({ok:true,status:201,headers:{get:()=>null},
        body:new Response(JSON.stringify({number:17,html_url:url})).body})
    }),/unexpected issue record/);
  }
  const workflow={nodes:[{id:'start',type:'trigger',config:{}},node,
    {id:'log',type:'log',config:{message:'Issue #{{created_issue.number}}'}}],
    edges:[{from:'start',to:'issue'},{from:'issue',to:'log'}]};
  engine.validate(workflow);
  const done=await engine.run(workflow,{title:'broken flow',description:'debug text'},{
    githubIssue:(n,data,interpolate)=>createIssue('owner-1',n,data,interpolate,deps)
  });
  assert.equal(done.status,'success');
  assert.deepEqual(done.logs,['Issue #17']);
  const local=await engine.run(workflow,{title:'test'});
  assert.equal(local.status,'failed');
  assert.match(local.error,/cloud execution/);
  console.log('MORE Flow GitHub issue: all checks passed');
}
main().catch(e=>{console.error(e);process.exitCode=1});
