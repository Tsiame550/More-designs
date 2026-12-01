'use strict';
const replies=require('./webworksAssistantJson');
// May-2026 Interactions SSE protocol: thought steps are never collected or shown.
async function read(response,signal,onOutput,mode='interactions') {
  signal?.throwIfAborted();
  const reader=response.body?.getReader();
  if(!reader)throw replies.failure('INCOMPLETE_REPLY','Gemini did not provide a readable design stream.');
  const decoder=new TextDecoder('utf-8',{fatal:true}),steps=new Map();let buffer='',bytes=0,events=0,characters=0,completed=false,status;
  const incomplete=()=>replies.failure('INCOMPLETE_REPLY','Gemini did not finish its streamed design reply.');
  const abort=()=>{reader.cancel(signal.reason).catch(()=>{});};
  signal?.throwIfAborted();signal?.addEventListener('abort',abort,{once:true});
  function event(packet) {
    if(++events>20000)throw incomplete();
    const data=packet.split(/\r?\n/).filter(line=>line.startsWith('data:')).map(line=>line.slice(5).trimStart()).join('\n');
    if(!data || data==='[DONE]')return;
    let value;try{value=JSON.parse(data);}catch(_){throw incomplete();}
    if(!value || typeof value!=='object')throw incomplete();
    if(mode==='generate-content') {
      if(value.error)throw incomplete();
      const candidate=value.candidates?.[0];if(!candidate)return;
      const text=(candidate.content?.parts || []).filter(part=>!part.thought&&typeof part.text==='string').map(part=>part.text).join('');
      if(text) {
        if(completed)throw incomplete();
        if(!steps.has(0))steps.set(0,{type:'model_output',text:'',stopped:false});
        characters+=text.length;if(characters>120000)throw incomplete();steps.get(0).text+=text;onOutput?.(text.length);
      }
      if(candidate.finishReason&&candidate.finishReason!=='FINISH_REASON_UNSPECIFIED'){completed=true;status=candidate.finishReason==='STOP'?'completed':'incomplete';if(steps.has(0))steps.get(0).stopped=true;}
      return;
    }
    const index=value.index;
    if(value.event_type==='step.start' && Number.isInteger(index) && index>=0 && index<128) {
      if(steps.has(index))throw incomplete();
      steps.set(index,{type:value.step?.type,text:'',stopped:false});
    } else if(value.event_type==='step.delta') {
      const step=steps.get(index);
      if(step?.type==='model_output' && value.delta?.type==='text') {
        if(step.stopped || typeof value.delta.text!=='string' || completed)throw incomplete();
        const text=value.delta.text;characters+=text.length;if(characters>120000)throw incomplete();
        step.text+=text;if(text.length)onOutput?.(text.length);
      }
    } else if(value.event_type==='step.stop' && steps.has(index))steps.get(index).stopped=true;
    else if(value.event_type==='interaction.completed') {completed=true;status=value.interaction?.status;}
    else if(['interaction.failed','error'].includes(value.event_type))throw incomplete();
  }
  try {
    for(;;) {
      signal?.throwIfAborted();const chunk=await reader.read();if(chunk.done)break;
      bytes+=chunk.value.byteLength;if(bytes>2*1024*1024)throw incomplete();
      buffer+=decoder.decode(chunk.value,{stream:true});
      let match;while((match=/\r?\n\r?\n/.exec(buffer))) {event(buffer.slice(0,match.index));buffer=buffer.slice(match.index+match[0].length);if(completed)break;}
      if(completed)break;
      if(buffer.length>250000)throw incomplete();
    }
    if(!completed){buffer+=decoder.decode();if(buffer.trim())event(buffer);}signal?.throwIfAborted();
    const output=[...steps.entries()].filter(([,step])=>step.type==='model_output').sort((a,b)=>a[0]-b[0]).at(-1)?.[1];
    if(!completed || status!=='completed' || !output?.stopped)throw incomplete();
    return {status:'completed',steps:[{type:'model_output',content:[{type:'text',text:output.text}]}]};
  } catch(error) {signal?.throwIfAborted();if(error.code==='INCOMPLETE_REPLY')throw error;throw incomplete();}
  finally {signal?.removeEventListener('abort',abort);await reader.cancel().catch(()=>{});reader.releaseLock();}
}
module.exports={read};
