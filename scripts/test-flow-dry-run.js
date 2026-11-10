'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const engine=require('../js/flow-engine');
const providers=[
 ['http','httpAction','http_result'],
 ['slack_message','slackMessage','slack_result'],
 ['github_issue','githubIssue','github_issue'],
 ['airtable_create','airtableCreate','airtable_record'],
 ['notion_page','notionPage','notion_page']
];
const nodes=[{id:'start',type:'trigger',config:{}}];
const edges=[];
for(let i=0;i<providers.length;i++){
 const [type]=providers[i],id='action'+i;
 nodes.push({id,type,config:{}});
 edges.push({from:i===0?'start':'action'+(i-1),to:id});
}
nodes.push({id:'branch',type:'condition',config:{field:'http_result.simulated',operator:'equals',value:'true'}});
edges.push({from:'action4',to:'branch'});
nodes.push({id:'yes',type:'log',config:{message:'SIMULATION_SECRET_MUST_NOT_BE_RENDERED'}});
nodes.push({id:'no',type:'log',config:{message:'Unexpected'}});
edges.push({from:'branch',to:'yes',branch:'true'},{from:'branch',to:'no',branch:'false'});
const definition={nodes,edges};
async function main(){
 let providerCalls=0;
 const options={dryRun:true,snapshots:false,
  httpAction:async()=>{providerCalls++;throw Error('HTTP must not run')},
  slackMessage:async()=>{providerCalls++;throw Error('Slack must not run')},
  githubIssue:async()=>{providerCalls++;throw Error('GitHub must not run')},
  airtableCreate:async()=>{providerCalls++;throw Error('Airtable must not run')},
  notionPage:async()=>{providerCalls++;throw Error('Notion must not run')}
 };
 const before=JSON.stringify(definition);
 const result=await engine.run(definition,{example:'SENSITIVE_INPUT'},options);
 assert.equal(result.status,'success');
 assert.equal(result.dryRun,true);
 assert.equal(result.simulatedActions.length,providers.length);
 assert.equal(providerCalls,0,'No provider callback may run during simulation');
 assert.deepEqual(result.events.filter(x=>x.simulated).map(x=>x.type),providers.map(x=>x[0]));
 assert.equal(result.events.find(x=>x.nodeId==='branch').branch,'true');
 assert.equal(result.events.some(x=>x.nodeId==='no'),false);
 assert.equal(result.data.http_result.simulated,true);
 assert.equal(result.data.notion_page.status,'skipped');
 assert.equal(result.logs.length,1);
 assert.equal(JSON.stringify(definition),before,'Simulation must not mutate workflow definition');
 assert(result.events.every(x=>x.snapshot===undefined));
 const summary=require('../js/flow-debug-view').summarize(result);
 assert.equal(summary.dryRun,true);
 assert.equal(summary.events.filter(event=>event.simulated).length,providers.length);
 // Normal preview continues refusing external effects; only dry-run skips.
 const live=await engine.run(definition,{}, {snapshots:false});
 assert.equal(live.status,'failed');
 assert.match(live.error,/cloud execution/);
 const invalid=JSON.parse(before);
 invalid.nodes[1].config.output='__proto__';
 const unsafe=await engine.run(invalid,{},options);
 assert.equal(unsafe.status,'failed');
 assert.equal(providerCalls,0);
 const editor=fs.readFileSync(path.join(__dirname,'../flow.html'),'utf8');
 assert.match(editor,/id="testFlow"/);
 assert.match(editor,/MoreFlowEngine\.run\(flow,input,\{dryRun:true,snapshots:false/);
 assert.match(editor,/Mock outputs are placeholders/);
 console.log('MORE Flow safe simulation tests passed; no external provider callbacks invoked.');
}
main().catch(error=>{console.error(error);process.exitCode=1});
