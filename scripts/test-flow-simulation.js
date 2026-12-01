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
 // Engine validation must remain effective for direct callers that skip
 // the Testing Lab parser entirely.
 const nestedUnsafe=JSON.parse('{"__proto__":{"dangerous":true}}');
 const directUnsafe=await engine.run(flow,input,{dryRun:true,snapshots:false,
  mockOutputs:{request:nestedUnsafe},...callbacks});
 assert.equal(directUnsafe.status,'failed');
 assert.equal(effects,0);
 assert.equal({}.dangerous,undefined);
 assert.throws(()=>lab.parseInput('{"__proto__":{"polluted":true}}'));
 const suite=lab.parseSuite(JSON.stringify([
  {name:'Approved path',input:{secret:'PRIVATE-SUITE-INPUT'},
   mocks:{request:{approved:true,token:'PRIVATE-MOCK-OUTPUT'}},expected:'accepted'},
  {name:'Rejected path',input:{secret:'PRIVATE-SUITE-INPUT'},
   mocks:{request:{approved:false}},expected:'rejected'}
 ]),flow);
 assert.equal(suite.length,2);
 const records=[];
 for(const scenario of suite){
  const execution=await engine.run(flow,scenario.input,{dryRun:true,snapshots:false,
   mockOutputs:scenario.mocks,...callbacks});
  records.push({name:scenario.name,expected:scenario.expected,
   report:lab.report(flow,execution)});
 }
 const summary=lab.suiteSummary(flow,records);
 assert.equal(summary.count,2);
 assert.equal(summary.passed,2);
 assert.equal(summary.failed,0);
 assert.equal(summary.coverage.nodesCovered,5);
 assert.equal(summary.coverage.nodesTotal,5);
 assert.equal(summary.coverage.branchOutcomesCovered,2);
 assert.equal(summary.coverage.branchOutcomesTotal,2);
 assert.deepEqual(summary.coverage.untestedBranches,[]);
 const incomplete=JSON.parse(JSON.stringify(flow));
 incomplete.edges=incomplete.edges.filter(edge=>edge.branch!=='false');
 const incompleteCoverage=lab.coverage(incomplete,records.slice(0,1));
 assert.equal(incompleteCoverage.branchOutcomesTotal,2);
 assert.equal(incompleteCoverage.branchOutcomesCovered,1);
 assert.equal(incompleteCoverage.untestedBranches.length,1);
 assert.equal(incompleteCoverage.untestedBranches[0].connected,false);
 assert(!JSON.stringify(summary).includes('PRIVATE-SUITE-INPUT'));
 assert(!JSON.stringify(summary).includes('PRIVATE-MOCK-OUTPUT'));
 assert.equal(lab.suiteSummary(flow,[{...records[1],expected:'accepted'}]).failed,1);
 assert.equal(effects,0);
 const assertions=lab.parseAssertions([
  {node:'request',check:'visited'},
  {node:'rejected',check:'notVisited'},
  {node:'decision',check:'branch',value:'true'},
  {node:'request',check:'status',value:'mocked'}
 ],flow);
 assert(lab.checkAssertions(report,assertions).every(check=>check.passed));
 assert.equal(lab.suiteSummary(flow,[{...records[0],assertions}]).passed,1);
 assert.equal(lab.suiteSummary(flow,[{...records[1],assertions}]).failed,1);
 assert.equal(lab.checkAssertions(report,[{node:'rejected',check:'status',value:'passed'}])[0].passed,false);
 assert.equal(lab.parseSuite(JSON.stringify([{name:'Checks',assertions}]),flow)[0].assertions.length,4);
 for(const invalid of [null,{},Array(51).fill({node:'request',check:'visited'}),
  [{node:'unknown',check:'visited'}],[{node:'request',check:'branch',value:'true'}],
  [{node:'decision',check:'branch',value:true}],
  [{node:'request',check:'visited',value:'ignored'}],
  [{node:'request',check:'status',value:'unknown'}],
  [{node:'request',check:'visited',secret:'PRIVATE'}]])
  assert.throws(()=>lab.parseAssertions(invalid,flow));
 for(const kind of ['error','timeout','rate_limit']){
  const failures=lab.parseFailures(JSON.stringify({request:kind}),flow);
  const failed=await engine.run(flow,input,{dryRun:true,snapshots:false,mockFailures:failures,...callbacks});
  assert.equal(failed.status,'failed');
  assert.deepEqual(failed.events.map(event=>event.nodeId),['start','request']);
  const failureReport=lab.report(flow,failed);
  assert.equal(failureReport.steps[1].failureKind,kind);
  assert.equal(failureReport.steps[1].status,'failed');
  assert.equal(lab.suiteSummary(flow,[{name:'Expected failure',report:failureReport,expectedStatus:'failed',
   assertions:[{node:'request',check:'status',value:'failed'},{node:'accepted',check:'notVisited'}]}]).passed,1);
  assert.equal(lab.suiteSummary(flow,[{name:'Unexpected failure',report:failureReport}]).failed,1);
 }
 assert.equal(effects,0);
 for(const invalid of ['null','[]','{"accepted":"error"}','{"request":"arbitrary private text"}'])
  assert.throws(()=>lab.parseFailures(invalid,flow));
 const negative=lab.parseSuite(JSON.stringify([{name:'Timeout',failures:{request:'timeout'},expectedStatus:'failed'}]),flow)[0];
 assert.equal(negative.expectedStatus,'failed');
 assert.equal(negative.failures.request,'timeout');
 assert.throws(()=>lab.parseSuite(JSON.stringify([{name:'Invalid',expectedStatus:'success'}]),flow));
 assert.equal(lab.suiteSummary(flow,[{name:'Harness failure',expectedStatus:'failed',
  report:{...report,status:'failed',simulationError:true}}]).passed,0);
 const generated=lab.exampleSuite(flow);
 assert.equal(generated.length,2);
 assert.equal(generated[0].mocks.request.approved,true);
 assert.equal(generated[1].mocks.request.approved,false);
 assert.equal(lab.parseSuite(JSON.stringify(generated),flow).length,2);
 assert(!JSON.stringify(generated).includes('PRIVATE-TEST-VALUE'));
 const examples=lab.exampleMocks(flow);
 assert.equal(examples.request.ok,true);
 assert.deepEqual(Object.keys(examples),['request']);
 assert.equal(lab.parseMocks(JSON.stringify(examples),flow).request.approved,true);
 for(const invalidSuite of [
   '[]','{}','{invalid}',
   JSON.stringify([{name:'',input:{}}]),
   JSON.stringify([{name:'A',input:{}},{name:'A',input:{}}]),
   JSON.stringify([{name:'A',input:[],mocks:{}}]),
   JSON.stringify([{name:'A',input:{},mocks:{unknown:{a:1}}}]),
   JSON.stringify([{name:'A',input:{},expected:'not-a-node'}]),
   JSON.stringify(Array.from({length:11},(_,i)=>({name:'Scenario'+i})))
 ])assert.throws(()=>lab.parseSuite(invalidSuite,flow));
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
 assert.match(editor,/id="simulationCases"/);
 assert.match(editor,/id="simulationRunSuite"/);
 assert.match(editor,/MoreFlowSimulation\.exampleSuite\(flow\)/);
 assert.match(editor,/MoreFlowSimulation\.suiteSummary\(flow,completed\)/);
 assert.match(editor,/MoreFlowSimulation\.coverage\(flow,simulationRecords\)/);
 assert.match(editor,/MoreFlowSimulation\.parseMocks/);
 assert.match(editor,/MoreFlowEngine\.run\(flow,input,\{dryRun:true,snapshots:false/);
 assert.match(editor,/simulationDialog\.addEventListener\('close',clearSimulation\)/);
 const browserHelper=fs.readFileSync(path.join(__dirname,'../js/flow-simulation.js'),'utf8');
 new Function(browserHelper);
 console.log('MORE Flow Testing Lab scenarios, privacy and zero-provider-call checks passed.');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
