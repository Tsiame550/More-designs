'use strict';
/* Workflow Testing Lab: scenarios can control branches without side effects.
 * No application server, Postgres, or real provider access is required. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const engine=require('../js/flow-engine');
const lab=require('../js/flow-simulation');

const flow={name:'Synthetic',
 nodes:[
  {id:'start',type:'trigger',config:{}},
  {id:'request',type:'http',config:{output:'response'}},
  {id:'decision',type:'condition',config:{field:'response.approved',operator:'equals',value:'true'}},
  {id:'accepted',type:'log',config:{message:'ACCEPTED PRIVATE INPUT: {{secret}}'}},
  {id:'rejected',type:'log',config:{message:'REJECTED PRIVATE INPUT: {{secret}}'}}
 ],
 edges:[
  {from:'start',to:'request'},
  {from:'request',to:'decision'},
  {from:'decision',to:'accepted',branch:'true'},
  {from:'decision',to:'rejected',branch:'false'}
 ]};
async function main(){
 const before=JSON.stringify(flow);
 const input=lab.parseInput('{"secret":"PRIVATE-TEST-VALUE"}');
 const yes=lab.parseMocks('{"request":{"approved":true,"private":"MOCK-SECRET"}}',flow);
 let effects=0;
 const callbacks={httpAction:()=>{effects++;throw Error('Should never contact provider');},
  slackMessage:()=>{effects++;},githubIssue:()=>{effects++;},
  airtableCreate:()=>{effects++;},notionPage:()=>{effects++;}};
 const approved=await engine.run(flow,input,{dryRun:true,snapshots:false,
  mockOutputs:yes,...callbacks});
 assert.equal(effects,0,'Test mode must never execute a provider callback');
 assert.equal(approved.status,'success');
 assert.equal(approved.data.response.approved,true);
 assert.deepEqual(approved.events.map(x=>x.nodeId),
  ['start','request','decision','accepted']);
 assert.equal(approved.events.find(x=>x.nodeId==='request').mocked,true);
 const report=lab.report(flow,approved);
 assert.equal(report.visited,4);
 assert.equal(report.total,5);
 assert.equal(report.mocked,1);
 assert.equal(report.placeholders,0);
 assert.equal(report.branchCount,1);
 assert.equal(report.steps.find(x=>x.nodeId==='decision').branch,'true');
 assert.equal(report.skipped[0].nodeId,'rejected');
 assert.equal(report.status,'completed');
 assert.equal(lab.expectation(report,'accepted').passed,true);
 assert.equal(lab.expectation(report,'rejected').passed,false);
 assert.equal(lab.expectation(report).checked,false);
 assert(!JSON.stringify(report).includes('PRIVATE-TEST-VALUE'));
 assert(!JSON.stringify(report).includes('MOCK-SECRET'));
 assert.deepEqual(report.fields.map(x=>x.field),['response','secret']);
 assert.equal(JSON.stringify(flow),before);
 const rejected=await engine.run(flow,input,{dryRun:true,snapshots:false,
  mockOutputs:lab.parseMocks('{"request":{"approved":false}}',flow),...callbacks});
 assert.deepEqual(rejected.events.map(x=>x.nodeId),
  ['start','request','decision','rejected']);
 assert.equal(lab.report(flow,rejected).steps.find(x=>x.nodeId==='decision').branch,'false');
 assert.equal(lab.expectation(lab.report(flow,rejected),'rejected').passed,true);
 const placeholder=await engine.run(flow,input,{dryRun:true,snapshots:false,...callbacks});
 assert.equal(placeholder.data.response.simulated,true);
 assert.equal(lab.report(flow,placeholder).placeholders,1);
 assert.equal(effects,0);
 for(const invalid of [
  '{not-json}','[]','null','true','"string"'
 ])assert.throws(()=>lab.parseInput(invalid));
 assert.throws(()=>lab.parseInput(JSON.stringify({data:'x'.repeat(131072)})),/128 KB/);
 for(const invalid of [
  '{not-json}','[]','null',
  '{"unknown":{"approved":true}}',
  '{"request":null}',
  '{"request":42}',
  '{"request":{"__proto__":{"polluted":true}}}',
  '{"request":{"nested":{"constructor":{"value":1}}}}',
  JSON.stringify({request:{payload:'X'.repeat(17000)}})
 ])assert.throws(()=>lab.parseMocks(invalid,flow));
 assert.equal({}.polluted,undefined);
 const editor=fs.readFileSync(path.join(__dirname,'../flow.html'),'utf8');
 assert.match(editor,/id="flowSimulationDialog"/);
 assert.match(editor,/id="simulationMocks"/);
 assert.match(editor,/id="simulationInput"/);
 assert.match(editor,/id="simulationSteps"/);
 assert.match(editor,/MoreFlowSimulation\.parseMocks/);
 assert.match(editor,/MoreFlowEngine\.run\(flow,input,\{dryRun:true,snapshots:false/);
 assert.match(editor,/simulationDialog\.addEventListener\('close',clearSimulation\)/);
 const browserHelper=fs.readFileSync(path.join(__dirname,'../js/flow-simulation.js'),'utf8');
 new Function(browserHelper);
 console.log('MORE Flow Testing Lab scenarios, privacy and zero-provider-call checks passed.');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
