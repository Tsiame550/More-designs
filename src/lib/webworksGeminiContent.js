'use strict';
// Explicit stateless Gemini surface. Same key/model/JSON contract; no fallback.
function encode(payload) {
  const parts=(Array.isArray(payload.input)?payload.input:[{type:'text',text:payload.input}]).map(part=>{
    if(part.type==='text')return {text:part.text};
    if(part.type==='image')return {inlineData:{mimeType:part.mime_type,data:part.data}};
    throw Error('Unsupported Gemini input part.');
  });
  return {systemInstruction:{parts:[{text:payload.system_instruction}]},contents:[{role:'user',parts}],generationConfig:{maxOutputTokens:payload.generation_config.max_output_tokens,responseMimeType:'application/json'}};
}
function decode(data) {
  const candidate=data.candidates?.[0];
  return {status:candidate?.finishReason==='STOP'?'completed':candidate?.finishReason==='MAX_TOKENS'?'incomplete':'failed',steps:[{type:'model_output',content:[{type:'text',text:(candidate?.content?.parts || []).filter(part=>!part.thought&&typeof part.text==='string').map(part=>part.text).join('')}]}]};
}
function path(model,stream) {return '/models/'+encodeURIComponent(model.replace(/^models\//,''))+(stream?':streamGenerateContent?alt=sse':':generateContent');}
module.exports={encode,decode,path};
