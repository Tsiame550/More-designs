'use strict';
/** Provider probes are simulated with in-memory responses; no credentials leave the test process. */
const assert=require('node:assert/strict');
const {probe}=require('../src/lib/flowConnectionCheck');
(async()=>{
 for(const [host,path,body] of [['api.github.com','/user',{id:123}],['api.airtable.com','/v0/meta/whoami',{id:'usr1234567890ABCD'}],['api.notion.com','/v1/users/me',{object:'user',id:'12345678-1234-1234-1234-123456789012'}]]){
  const result=await probe(host,'Bearer SYNTHETIC_TOKEN',{allowlist:host,lookup:async()=>[{address:'8.8.8.8'}],fetch:async(url,options)=>{
   assert.equal(url,'https://'+host+path);assert.equal(options.method,'GET');assert.equal(options.redirect,'error');assert.equal(options.headers.Authorization,'Bearer SYNTHETIC_TOKEN');return new Response(JSON.stringify(body));
  }});
  assert.equal(result.ok,true);assert(!JSON.stringify(result).includes('SYNTHETIC_TOKEN'));
 }
 let calls=0;
 const deps={allowlist:'api.github.com',lookup:async()=>[{address:'127.0.0.1'}],fetch:async()=>{calls++;throw Error('must not send');}};
 assert.equal((await probe('api.github.com','Bearer test',deps)).status,'blocked');
 assert.equal((await probe('other.example','Bearer test',deps)).status,'unsupported');assert.equal(calls,0);
 assert.equal((await probe('constructor','Bearer test',deps)).status,'unsupported');
 for(const status of [401,403,429,500]){
  const result=await probe('api.github.com','Bearer test',{...deps,lookup:async()=>[{address:'8.8.8.8'}],fetch:async()=>new Response('PRIVATE_PROVIDER_BODY',{status})});
  assert.equal(result.ok,false);assert(!JSON.stringify(result).includes('PRIVATE_PROVIDER_BODY'));
 }
 const oversized=await probe('api.github.com','Bearer test',{...deps,lookup:async()=>[{address:'8.8.8.8'}],fetch:async()=>new Response('x'.repeat(16385))});
 assert.equal(oversized.ok,false);
 console.log('Flow read-only connection endpoint, network and response privacy checks passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
(async()=>{
 const {probeDestination}=require('../src/lib/flowConnectionCheck');
 let calls=0;
 const deps={allowlist:'api.github.com,api.notion.com',lookup:async()=>[{address:'8.8.8.8'}],fetch:async(url,options)=>{
  calls++;assert.equal(options.method,'GET');assert.equal(options.redirect,'error');
  if(url.includes('github')){assert.equal(url,'https://api.github.com/repos/example/demo');return new Response(JSON.stringify({full_name:'example/demo',private:true}));}
  assert.equal(url,'https://api.notion.com/v1/pages/12345678-1234-1234-1234-123456789012');
  return new Response(JSON.stringify({object:'page',id:'12345678-1234-1234-1234-123456789012',private:'PRIVATE_PAGE_BODY'}));
 }};
 assert.equal((await probeDestination('api.github.com','Bearer test',{type:'github_issue',owner:'example',repository:'demo'},deps)).ok,true);
 const notion=await probeDestination('api.notion.com','Bearer test',{type:'notion_page',parent_page_id:'12345678-1234-1234-1234-123456789012'},deps);
 assert.equal(notion.ok,true);assert(!JSON.stringify(notion).includes('PRIVATE_PAGE_BODY'));
 for(const input of [{type:'github_issue',owner:'../../bad',repository:'demo'},{type:'github_issue',owner:'example',repository:'{{repo}}'},{type:'notion_page',parent_page_id:'https://evil.invalid'}])
  assert.equal((await probeDestination('api.github.com','Bearer test',input,deps)).status,'invalid_config');
 assert.equal(calls,2);
})().catch(error=>{console.error(error);process.exitCode=1;});
