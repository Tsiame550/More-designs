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
  let input;
  try{input=JSON.parse(String(raw||'{}'));}catch(_){throw Error('Sample input must be valid JSON.');}
  if(!input||typeof input!=='object'||Array.isArray(input))
   throw Error('Sample input must be a JSON object.');
  if(bytes(input)>MAX_INPUT)throw Error('Sample input exceeds the 128 KB test limit.');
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
  let value;
  try{value=JSON.parse(String(raw||'{}'));}catch(_){throw Error('Mock responses must be valid JSON.');}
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
 function expectation(report,expectedNodeId=''){
  if(!expectedNodeId)return {checked:false,passed:null};
  const last=report.steps.length?report.steps[report.steps.length-1].nodeId:null;
  return {checked:true,passed:report.status==='completed'&&last===expectedNodeId,
   expected:expectedNodeId,actual:last};
 }
 return {parseInput,parseMocks,report,expectation};
});
