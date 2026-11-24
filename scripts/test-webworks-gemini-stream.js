'use strict';
const assert=require('node:assert/strict');
const {read}=require('../src/lib/webworksGeminiStream');
const budgets=require('../src/lib/webworksAssistantWorkBudget');
const event=value=>'data: '+JSON.stringify(value)+'\r\n\r\n';
const start=(index,type)=>event({event_type:'step.start',index,step:{type}});
const delta=(index,text,type='text')=>event({event_type:'step.delta',index,delta:{type,text}});
const stop=index=>event({event_type:'step.stop',index});
const complete=event({event_type:'interaction.completed',interaction:{status:'completed'}});
function response(text,{chunk=13,close=true,onCancel=()=>{}}={}) {
  const bytes=new TextEncoder().encode(text);
  return {body:new ReadableStream({start(controller){for(let i=0;i<bytes.length;i+=chunk)controller.enqueue(bytes.subarray(i,i+chunk));if(close)controller.close();},cancel:onCancel})};
}
(async()=>{
  const json=JSON.stringify({kind:'reply',operation:'reply',message:'Élan 🎨'});let characters=0,cancelled=false;
  const stream=start(0,'thought')+delta(0,'PRIVATE THOUGHT','thought_summary')+stop(0)+start(1,'model_output')+delta(1,json.slice(0,20))+delta(1,json.slice(20))+stop(1)+complete;
  const result=await read(response(stream,{close:false,onCancel:()=>{cancelled=true;}}),undefined,count=>{characters+=count;});
  assert.equal(JSON.parse(result.steps[0].content[0].text).message,'Élan 🎨');assert.equal(characters,json.length);assert(!JSON.stringify(result).includes('PRIVATE THOUGHT'));assert(cancelled,'authoritative completion does not wait for a kept-open connection');
  for(const invalid of [start(0,'model_output')+delta(0,json),start(0,'model_output')+delta(0,json)+complete,start(0,'model_output')+delta(0,json)+stop(0)+'data: [DONE]\n\n',start(0,'model_output')+'data: invalid\n\n'])await assert.rejects(read(response(invalid)),error=>error.code==='INCOMPLETE_REPLY');
  const incomplete=event({event_type:'interaction.completed',interaction:{status:'incomplete'}});await assert.rejects(read(response(start(0,'model_output')+delta(0,json)+stop(0)+incomplete)),/did not finish/);
  const controller=new AbortController(),reason=Error('Stop streaming');let source;
  cancelled=false;const pending=read({body:new ReadableStream({start(value){source=value;},cancel(){cancelled=true;}})},controller.signal);controller.abort(reason);await assert.rejects(pending,error=>error===reason);
  assert(source);assert(cancelled);
  // Actual output can earn a bounded allowance; a quiet model cannot.
  let clock=0;const active=budgets.create(undefined,{now:()=>clock});
  await active.run('design-generation',async()=>{clock=55000;active.transport({type:'output',characters:128});clock=75000;});
  assert.equal(active.snapshot().modelLimitMs,90000);assert.equal(active.snapshot().modelMs,75000);
  clock=0;const quiet=budgets.create(undefined,{now:()=>clock});await assert.rejects(quiet.run('design-generation',async()=>{clock=60001;}),/No design text was received/);assert.equal(quiet.snapshot().modelLimitMs,60000);
  const stalled=budgets.create(undefined,{modelMs:500,activeModelMs:700,idleMs:15});
  await assert.rejects(stalled.run('design-generation',()=>{stalled.transport({type:'output',characters:128});return new Promise(()=>{});}),error=>{assert.equal(error.code,'AI_MODEL_IDLE_TIMEOUT');assert.equal(error.workTrace.outputCharacters,128);return true;});
  const busy=budgets.create(undefined,{modelMs:15});await assert.rejects(busy.run('design-generation',()=>{busy.transport({type:'attempt'});busy.transport({type:'headers',status:503});return new Promise(()=>{});}),/Latest provider response: HTTP 503/);
  console.log('Gemini streams: chunked UTF-8/CRLF, thought exclusion, terminal validation, completion without EOF, truncation rejection, Stop, activity-only allowance and idle timeout passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
