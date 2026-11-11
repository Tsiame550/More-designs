/* MORE Flow Testing Lab: input validation, synthetic provider fixtures and
   privacy-preserving reports. This module never sends data to the server. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 root.MoreFlowSimulation=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const EXTERNAL=new Set(['http','slack_message','github_issue','airtable_create','notion_page']);
 const RESERVED=new Set(['__proto__','constructor','prototype']);
 const MAX_INPUT=128*1024,MAX_MOCKS=64*1024,MAX_MOCK=16*1024;
 const bytes=value=>new TextEncoder().encode(JSON.stringify(value)).byteLength;
 function parseInput(raw){
  const source=String(raw||'{}');
  // Reject oversized serialized data before JSON.parse allocates a value.
  if(new TextEncoder().encode(source).byteLength>MAX_INPUT)
   throw Error('Sample input exceeds the 128 KB test limit.');
  let input;
  try{input=JSON.parse(source);}catch(_){throw Error('Sample input must be valid JSON.');}
  if(!input||typeof input!=='object'||Array.isArray(input))
   throw Error('Sample input must be a JSON object.');
  if(bytes(input)>MAX_INPUT)throw Error('Sample input exceeds the 128 KB test limit.');
  assertKeys(input);
  return input;
 }
 function assertKeys(value,depth=0){
  if(!value||typeof value!=='object')return;
  if(depth>32)throw Error('Mock output nesting exceeds the safe test limit.');
  for(const [key,item] of Object.entries(value)){
   if(RESERVED.has(key))throw Error('Mock outputs cannot contain reserved property names.');
   assertKeys(item,depth+1);
  }
 }
 function parseMocks(raw,flow){
  const source=String(raw||'{}');
  if(new TextEncoder().encode(source).byteLength>MAX_MOCKS)
   throw Error('All mock responses must fit within 64 KB.');
  let value;
  try{value=JSON.parse(source);}catch(_){throw Error('Mock responses must be valid JSON.');}
  if(!value||typeof value!=='object'||Array.isArray(value))
   throw Error('Mock responses must be a JSON object keyed by action node IDs.');
  if(bytes(value)>MAX_MOCKS)throw Error('All mock responses must fit within 64 KB.');
  const allowed=new Set((flow?.nodes||[]).filter(node=>EXTERNAL.has(node.type)).map(node=>node.id));
  const outputs=Object.create(null);
  for(const [id,response] of Object.entries(value)){
   if(!allowed.has(id))throw Error('A mock response references an unknown external action.');
   if(response===null||typeof response!=='object'||Array.isArray(response))
    throw Error('Each mock response must be a JSON object.');
   if(bytes(response)>MAX_MOCK)throw Error('Each mock response must fit within 16 KB.');
   assertKeys(response);
   outputs[id]=response;
  }
  return outputs;
 }
 // Failure fixtures accept fixed categories, never executable code or error text.
 function parseFailures(raw,flow){
  const source=String(raw||'{}');
  if(new TextEncoder().encode(source).byteLength>16*1024)
   throw Error('Mock failures exceed the 16 KB limit.');
  let value;
  try{value=JSON.parse(source);}catch(_){throw Error('Mock failures must be valid JSON.');}
  if(!value||typeof value!=='object'||Array.isArray(value))
   throw Error('Mock failures must be an object keyed by action node IDs.');
  const nodes=new Set(flow.nodes.filter(node=>EXTERNAL.has(node.type)).map(node=>node.id));
  for(const [id,kind] of Object.entries(value)){
   if(!nodes.has(id)||RESERVED.has(id)||!['error','timeout','rate_limit'].includes(kind))
    throw Error('Mock failures require known external actions and error, timeout or rate_limit.');
  }
  return value;
 }
 function report(flow,result){
  const nodes=new Map(flow.nodes.map(n=>[n.id,n]));
  const seen=new Set();
  const steps=(result.events||[]).map((event,index)=>{
   seen.add(event.nodeId);
   const node=nodes.get(event.nodeId);
   const simulated=event.simulated===true;
   return {number:index+1,nodeId:event.nodeId,
    type:node?.type||event.type,
    label:String(node?.label||node?.type||event.nodeId).slice(0,80),
    status:event.status==='error'?'failed':simulated?(event.mocked?'mocked':'placeholder'):'passed',
    failureKind:['error','timeout','rate_limit'].includes(event.failureKind)?event.failureKind:null,
    branch:['true','false'].includes(event.branch)?event.branch:null};
  });
  const skipped=flow.nodes.filter(node=>!seen.has(node.id)).map(node=>({
   nodeId:node.id,type:node.type,label:String(node.label||node.type).slice(0,80)
  }));
  const actions=steps.filter(s=>EXTERNAL.has(s.type));
  const fields=Object.keys(result.data||{}).filter(key=>
   /^[A-Za-z_]\w*$/.test(key)&&!RESERVED.has(key)).sort().slice(0,100)
    .map(key=>({field:key,type:Array.isArray(result.data[key])?'array':
     result.data[key]===null?'null':typeof result.data[key]}));
  return {
   status:result.status==='success'?'completed':'failed',
   steps,skipped,fields,
   visited:seen.size,total:flow.nodes.length,
   mocked:actions.filter(s=>s.status==='mocked').length,
   placeholders:actions.filter(s=>s.status==='placeholder').length,
   branchCount:steps.filter(s=>s.branch!==null).length,
   warning:actions.length?
    'Simulated external actions do not verify provider access, delivery or real responses.':
    'This simulation uses local logic and sample input only.'
  };
 }
 // Parse a small in-memory test suite. Raw scenario data never enters
 // reports and is cleared when the Testing Lab closes.
 function parseSuite(raw,flow){
  if(typeof raw!=='string'||new TextEncoder().encode(raw).byteLength>256*1024)
   throw Error('Test suite exceeds the 256 KB limit.');
  let candidates;
  try{candidates=JSON.parse(raw);}catch(_){throw Error('Test suite must be valid JSON.');}
  if(!Array.isArray(candidates)||candidates.length<1||candidates.length>10)
   throw Error('Test suite must contain between 1 and 10 cases.');
  const ids=new Set((flow?.nodes||[]).map(node=>node.id));
  const cases=[],names=new Set();
  for(let i=0;i<candidates.length;i++){
   const item=candidates[i];
   if(!item||typeof item!=='object'||Array.isArray(item))
    throw Error('Each test case must be a JSON object.');
   const name=String(item.name||'').trim();
   if(!name||name.length>40||/[\u0000-\u001f]/.test(name)||names.has(name))
    throw Error('Each test case needs a unique name of 1–40 characters.');
   names.add(name);
   const input=parseInput(JSON.stringify(item.input===undefined?{}:item.input));
   const mocks=parseMocks(JSON.stringify(item.mocks===undefined?{}:item.mocks),flow);
   const expected=item.expected===undefined?'':item.expected;
   if(typeof expected!=='string'||(expected!==''&&!ids.has(expected)))
    throw Error('Expected final step must be a node ID in this workflow.');
   const failures=parseFailures(JSON.stringify(item.failures===undefined?{}:item.failures),flow);
   const expectedStatus=item.expectedStatus===undefined?'completed':item.expectedStatus;
   if(!['completed','failed'].includes(expectedStatus))throw Error('Each test expectedStatus must be completed or failed.');
   cases.push({name,input,mocks,failures,expectedStatus,expected,assertions:parseAssertions(item.assertions,flow)});
  }
  return cases;
 }
 // Assertions inspect execution metadata only, never private samples or outputs.
 function parseAssertions(value,flow){
  if(value===undefined)return [];
  if(!Array.isArray(value)||value.length>50)
   throw Error('Each test case supports up to 50 step assertions.');
  const nodes=new Map(flow.nodes.map(node=>[node.id,node]));
  return value.map(item=>{
   if(!item||typeof item!=='object'||Array.isArray(item)||
      Object.keys(item).some(key=>!['node','check','value'].includes(key))||
      !nodes.has(item.node))throw Error('Each test assertion needs a valid node ID.');
   const {node,check}=item;
   if(check==='visited'||check==='notVisited'){
    if(item.value!==undefined)throw Error('Each test visit assertion omits value.');
    return {node,check};
   }
   if(check==='branch'&&nodes.get(node).type==='condition'&&
      ['true','false'].includes(item.value))return {node,check,value:item.value};
   if(check==='status'&&['passed','failed','mocked','placeholder'].includes(item.value))
    return {node,check,value:item.value};
   throw Error('Each test assertion must check visited, notVisited, branch or status.');
  });
 }
 function checkAssertions(report,assertions=[]){
  return assertions.map(assertion=>{
   const steps=report.steps.filter(step=>step.nodeId===assertion.node);
   const passed=assertion.check==='visited'?steps.length>0:
    assertion.check==='notVisited'?steps.length===0:
    steps.some(step=>step[assertion.check]===assertion.value);
   return {...assertion,passed};
  });
 }
 // Coverage is observational, not proof of correctness: each scenario explores
 // only a single execution path. Count each condition outcome separately.
 function coverage(flow,records){
  const steps=new Set(),branches=new Set();
  for(const record of records){
   for(const step of record?.report?.steps||[]){
    steps.add(step.nodeId);
    if(step.type==='condition'&&step.branch!==null)
     branches.add(step.nodeId+':'+step.branch);
   }
  }
  const branchDefinitions=[];
  for(const node of flow.nodes||[]){
   if(node.type!=='condition')continue;
   for(const outcome of ['true','false']){
    const connected=flow.edges.some(edge=>edge.from===node.id&&edge.branch===outcome);
    branchDefinitions.push({nodeId:node.id,outcome,connected,
      covered:connected&&branches.has(node.id+':'+outcome)});
   }
  }
  return {nodesCovered:steps.size,nodesTotal:(flow.nodes||[]).length,
   branchOutcomesCovered:branchDefinitions.filter(b=>b.covered).length,
   branchOutcomesTotal:branchDefinitions.length,
   untestedBranches:branchDefinitions.filter(b=>!b.covered)};
 }
 function suiteSummary(flow,records){
  const cases=records.map(record=>{
   const expected=expectation(record.report,record.expected);
   const assertions=checkAssertions(record.report,record.assertions);
   return {name:record.name,
    status:record.report.status,
    checked:expected.checked,
    passed:record.report.simulationError!==true&&record.report.status===(record.expectedStatus||'completed')&&(!expected.checked||expected.passed)&&assertions.every(item=>item.passed),
    assertions,
    expected:expected.checked?expected.expected:null,
    finishedAt:record.report.steps.length?
     record.report.steps[record.report.steps.length-1].nodeId:null,
    mocked:record.report.mocked,
    placeholders:record.report.placeholders};
  });
  return {count:cases.length,passed:cases.filter(c=>c.passed).length,
   failed:cases.filter(c=>!c.passed).length,cases,
   coverage:coverage(flow,records)};
 }
 function exampleMocks(flow){
  const presets={
   http:{ok:true,status:'example',approved:true},
   slack_message:{ok:true,channel:'example-channel',ts:'example-timestamp'},
   github_issue:{number:123,html_url:'https://example.invalid/issue/123'},
   airtable_create:{id:'rec_example',created:true},
   notion_page:{id:'example-page-id',created:true}
  };
  const result=Object.create(null);
  for(const node of flow?.nodes||[]){
   if(EXTERNAL.has(node.type))result[node.id]={...presets[node.type]};
  }
  return result;
 }
 // Locally generated fixtures contain deliberately fake values only.
 // The two examples differ in a conventional "approved" field; users can
 // edit them to match their workflow's particular output schema.
 function exampleSuite(flow){
  const approved=exampleMocks(flow);
  const rejected=exampleMocks(flow);
  for(const value of Object.values(rejected))value.approved=false;
  for(const value of Object.values(approved))value.approved=true;
  return [
   {name:'Example approved',input:{sample:'example-a'},mocks:approved,expected:''},
   {name:'Example alternative',input:{sample:'example-b'},mocks:rejected,expected:''}
  ];
 }
 function expectation(report,expectedNodeId=''){
  if(!expectedNodeId)return {checked:false,passed:null};
  const last=report.steps.length?report.steps[report.steps.length-1].nodeId:null;
  return {checked:true,passed:report.status==='completed'&&last===expectedNodeId,
   expected:expectedNodeId,actual:last};
 }
 return {parseInput,parseMocks,parseFailures,parseSuite,parseAssertions,checkAssertions,report,expectation,coverage,suiteSummary,exampleMocks,exampleSuite};
});
