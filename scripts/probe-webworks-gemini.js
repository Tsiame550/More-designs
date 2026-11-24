'use strict';
const stream=require('../src/lib/webworksGeminiStream');
const content=require('../src/lib/webworksGeminiContent');
const {runStage}=require('./webworks-live-stage');
const diagnostics=require('../src/lib/photoSourceDiagnostics');
async function probe({cfg,fetcher=fetch,log=console.log,deadline=20000,streaming=cfg?.geminiStream!==false}={}) {
  if(!cfg?.gemini || !cfg.token || !cfg.model){log('The active connection is not native Gemini. No probe was sent.');return 2;}
  log('Model: '+cfg.model.split(cfg.token).join('[redacted]')+'. Two tiny real API calls; configuration and projects are unchanged.');
  log('Streaming: '+(streaming?'enabled':'disabled')+' for this probe.');
  const payload={model:cfg.model.replace(/^models\//,''),input:'Return exactly {"ok":true}.',system_instruction:'Return the requested JSON object only.',store:false,stream:streaming,response_format:{type:'text',mime_type:'application/json'},generation_config:{max_output_tokens:128,thinking_level:'low'}};
  const results=await Promise.all(['interactions','generate-content'].map(async api=>{
    const name=api==='interactions'?'Interactions':'Generate Content';
    try {
      const result=await runStage(name.toUpperCase(),deadline,async signal=>{
        const response=await fetcher(cfg.base+(api==='interactions'?'/interactions':content.path(cfg.model,streaming)),{method:'POST',signal,headers:{'x-goog-api-key':cfg.token,'Content-Type':'application/json',...(api==='interactions'?{'Api-Revision':'2026-05-20'}:{})},body:JSON.stringify(api==='interactions'?payload:content.encode(payload))});
        if(!response.ok){
          let detail='';
          try {
            const raw=response.text?await response.text():JSON.stringify(await response.json?.());
            let parsed;try{parsed=JSON.parse(raw);}catch(_){}
            const error=Array.isArray(parsed)?parsed[0]?.error:parsed?.error;
            const title=raw?.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/<[^>]*>/g,' ');
            detail=typeof error?.message==='string'?error.message:title || (raw?'Non-JSON/error response from the endpoint.':'');
            for(const secret of [cfg.token,encodeURIComponent(cfg.token),encodeURIComponent(encodeURIComponent(cfg.token))])detail=detail.split(secret).join('[redacted]');
            detail=detail.replace(/https?:\/\/[^\s<>"']+/g,'[provider URL]').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').slice(0,600);
          } catch(_){}
          return {ok:false,status:response.status,detail};
        }
        let data=response.headers?.get('content-type')?.toLowerCase().includes('text/event-stream')?await stream.read(response,signal,undefined,api):await response.json();
        if(api==='generate-content'&&data.status===undefined)data=content.decode(data);
        const text=data.steps?.filter(step=>step.type==='model_output').at(-1)?.content?.filter(part=>part.type==='text').map(part=>part.text).join('');
        let value;try{value=JSON.parse(text);}catch(_){}
        return {ok:data.status==='completed'&&value?.ok===true,status:response.status};
      },log);
      log(name+': HTTP '+result.status+(result.ok?' — valid reply':' — no valid probe reply')+(result.detail?'\n  Provider message: '+result.detail:''));return {api,...result};
    } catch(error){log(diagnostics.describe(diagnostics.failure(name,error)));return {api,ok:false};}
  }));
  const interactions=results[0].ok,generate=results[1].ok;
  if(generate&&!interactions)log('Generate Content works for this key/model. To select it explicitly, set GEMINI_API=generate-content in .env, restart the server, then run npm run ai:check.');
  else if(interactions)log('Interactions answered this probe. A full-design check is still needed; no endpoint was changed.');
  else log('Neither endpoint produced a valid reply. Keep the configuration unchanged and share these statuses; another app timeout change will not repair provider unavailability.');
  if((interactions||generate)&&!streaming)log('This probe used non-streamed replies. To use that mode in the app, set GEMINI_STREAM=false in .env, restart the server, then run npm run ai:check.');
  return interactions||generate?0:1;
}
module.exports=probe;
if(require.main===module) {
  require('dotenv').config({path:require('node:path').resolve(__dirname,'../.env'),quiet:true});
  if(process.argv.slice(2).some(arg=>arg!=='--no-stream')){console.error('Usage: npm run ai:probe -- [--no-stream]');process.exit(2);}
  probe({cfg:require('../src/lib/webworksAssistant').config(),streaming:process.argv.includes('--no-stream')?false:undefined}).then(code=>process.exit(code)).catch(error=>{console.error(diagnostics.describe(diagnostics.failure('Gemini probe',error)));process.exit(1);});
}
