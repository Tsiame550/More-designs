/* MORE Flow Notion create-page regression tests.
 * Run: node scripts/test-flow-notion.js
 * Mocked requests only; no real Notion pages are created.
 */
'use strict';
const assert=require('node:assert/strict');
const {createPage}=require('../src/lib/flowNotion');
const engine=require('../js/flow-engine');
const parent='12345678-1234-1234-1234-123456789012';
const pageId='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
async function main(){
  let requests=0,request;
  const deps={
    allowlist:'api.notion.com',
    lookup:async()=>[{address:'8.8.8.8',family:4}],
    bearerHeader:async(user,id,hostname)=>{
      assert.equal(user,'user-1');assert.equal(id,'credential-1');
      assert.equal(hostname,'api.notion.com');return 'Bearer test-token';
    },
    fetch:async(url,options)=>{
      requests++;request={url,options};
      return {ok:true,status:200,headers:{get:()=>null},
        body:new Response(JSON.stringify({id:pageId,url:'https://www.notion.so/'+pageId})).body};
    }
  };
  const node={id:'page',type:'notion_page',config:{
    credential_id:'credential-1',parent_page_id:parent,
    title:'New note for {{name}}',body:'Summary: {{summary}}',output:'created'
  }};
  const workflow={nodes:[{id:'start',type:'trigger',config:{}},node,
    {id:'log',type:'log',config:{message:'Notion page: {{created.id}}'}}],
    edges:[{from:'start',to:'page'},{from:'page',to:'log'}]};
  engine.validate(workflow);
  const result=await engine.run(workflow,{name:'Ada',summary:'Ready'},{
    notionPage:(n,data,interpolate)=>createPage('user-1',n,data,interpolate,deps)
  });
  assert.equal(result.status,'success');
  assert.deepEqual(result.logs,['Notion page: '+pageId]);
  assert.equal(request.url,'https://api.notion.com/v1/pages');
  assert.equal(request.options.method,'POST');
  assert.equal(request.options.redirect,'error');
  assert.equal(request.options.headers['notion-version'],'2022-06-28');
  assert.equal(request.options.headers.authorization,'Bearer test-token');
  const payload=JSON.parse(request.options.body);
  assert.deepEqual(payload.parent,{type:'page_id',page_id:parent});
  assert.equal(payload.properties.title.title[0].text.content,'New note for Ada');
  assert.equal(payload.children[0].paragraph.rich_text[0].text.content,'Summary: Ready');

  const initial=requests;
  const local=await engine.run(workflow,{name:'Ada'});
  assert.equal(local.status,'failed');
  assert.match(local.error,/cloud execution/);
  for(const invalid of [
    {...node.config,parent_page_id:'../../secret'},
    {...node.config,title:''},
    {...node.config,body:'x'.repeat(2001)}
  ])await assert.rejects(createPage('user-1',{config:invalid},{},engine.interpolate,deps));
  assert.equal(requests,initial,'Invalid input may not send a request');
  const invalidOutput=await engine.run({
    nodes:[workflow.nodes[0],{...node,config:{...node.config,output:'not valid'}}],
    edges:[{from:'start',to:'page'}]
  },{}, {notionPage:()=>{requests++;return {};}});
  assert.equal(invalidOutput.status,'failed');
  assert.equal(requests,initial,'Invalid output name must not call provider');
  await assert.rejects(createPage('user-1',node,{},engine.interpolate,{
    ...deps,lookup:async()=>[{address:'127.0.0.1',family:4}]
  }),/blocked address/);
  await assert.rejects(createPage('user-1',node,{},engine.interpolate,{
    ...deps,allowlist:'other.example.com'
  }),/allowlisted/);
  console.log('MORE Flow Notion page checks passed.');
}
main().catch(err=>{console.error(err);process.exitCode=1;});
