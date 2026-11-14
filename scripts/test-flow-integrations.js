'use strict';
// Composite MORE Flow regression: mock provider calls only; never sends network traffic.
// Run: node scripts/test-flow-integrations.js
const assert=require('node:assert/strict');
const engine=require('../js/flow-engine');
const {createIssue}=require('../src/lib/flowGitHub');
const {createRecord}=require('../src/lib/flowAirtable');
const {createPage}=require('../src/lib/flowNotion');

const notionParent='12345678-1234-1234-1234-123456789012';
const pageId='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const baseId='app1234567890ABCD',tableId='tbl1234567890ABCD';
const response=data=>({
  ok:true,status:201,headers:{get:()=>null},body:new Response(JSON.stringify(data)).body
});
const workflow={
  name:'Customer issue tracking',
  nodes:[
    {id:'start',type:'trigger',config:{}},
    {id:'github',type:'github_issue',config:{
      credential_id:'github-connection',owner:'example',repository:'project',
      title:'Report from {{name}}',body:'{{description}}',output:'issue'}},
    {id:'airtable',type:'airtable_create',config:{
      credential_id:'airtable-connection',base_id:baseId,table_id:tableId,
      fields:'{"Customer":"{{name}}","Issue":"{{issue.url}}"}',output:'record'}},
    {id:'notion',type:'notion_page',config:{
      credential_id:'notion-connection',parent_page_id:notionParent,
      title:'Issue {{issue.number}} for {{name}}',
      body:'Airtable record: {{record.id}}',output:'page'}},
    {id:'log',type:'log',config:{message:'Created {{issue.number}}, {{record.id}}, {{page.id}}'}}
  ],
  edges:[
    {from:'start',to:'github'},{from:'github',to:'airtable'},
    {from:'airtable',to:'notion'},{from:'notion',to:'log'}
  ]
};

function integrationOptions(order,failAt=null){
  const setup=(host,responseData,step)=>({
    rateLimiter:{acquire:async()=>{},cooldown:async()=>{}},allowlist:host,
    lookup:async()=>[{address:'8.8.8.8',family:4}],
    bearerHeader:async(userId,id,hostname)=>{
      assert.equal(userId,'user-1');assert.equal(hostname,host);
      assert.equal(id,step+'-connection');
      return 'Bearer mocked';
    },
    fetch:async(url,opts)=>{
      order.push(step);
      assert.equal(opts.redirect,'error');
      assert.equal(opts.headers.authorization,'Bearer mocked');
      if(step===failAt)return {ok:false,status:403};
      if(step==='airtable'){
        const fields=JSON.parse(opts.body).fields;
        assert.equal(fields.Customer,'Ada "QA"');
        assert.equal(fields.Issue,'https://github.com/example/project/issues/12');
      }
      if(step==='notion'){
        const details=JSON.parse(opts.body);
        assert.equal(details.properties.title.title[0].text.content,'Issue 12 for Ada "QA"');
        assert.equal(details.children[0].paragraph.rich_text[0].text.content,
          'Airtable record: rec1234567890ABCD');
      }
      return response(responseData);
    }
  });
  return {
    githubIssue:(n,d,i)=>createIssue('user-1',n,d,i,setup('api.github.com',
      {number:12,html_url:'https://github.com/example/project/issues/12'},'github')),
    airtableCreate:(n,d,i)=>createRecord('user-1',n,d,i,setup('api.airtable.com',
      {id:'rec1234567890ABCD'},'airtable')),
    notionPage:(n,d,i)=>createPage('user-1',n,d,i,setup('api.notion.com',
      {id:pageId,url:'https://www.notion.so/'+pageId},'notion'))
  };
}
async function main(){
  engine.validate(workflow);
  const input={name:'Ada "QA"',description:'Workflow regression'};
  const order=[];
  const result=await engine.run(workflow,input,integrationOptions(order));
  assert.equal(result.status,'success');
  assert.deepEqual(order,['github','airtable','notion']);
  assert.deepEqual(result.logs,['Created 12, rec1234567890ABCD, '+pageId]);
  assert.equal(result.data.issue.number,12);
  assert.equal(result.data.record.id,'rec1234567890ABCD');
  assert.equal(result.data.page.id,pageId);
  assert.equal('authorization' in result.data,false);
  assert.equal(JSON.stringify(result.data).includes('Bearer mocked'),false);
  // Failed provider writes stop the chain; no downstream calls are allowed.
  const failureOrder=[];
  const failed=await engine.run(workflow,input,integrationOptions(failureOrder,'airtable'));
  assert.equal(failed.status,'failed');
  assert.deepEqual(failureOrder,['github','airtable']);
  assert.match(failed.error,/Airtable record creation failed/);
  // Browser execution must not call network-capable actions.
  const local=await engine.run(workflow,input);
  assert.equal(local.status,'failed');
  assert.match(local.error,/cloud execution/);
  console.log('MORE Flow composite integration checks passed');
}
main().catch(e=>{console.error(e);process.exitCode=1});
