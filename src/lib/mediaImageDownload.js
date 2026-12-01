'use strict';
const diagnostics=require('./photoSourceDiagnostics');
const LIMIT=4*1024*1024;
async function readImage(url,signal,validateHost) {
  let current=url;
  for(let hop=0;hop<4;hop++) {
    signal.throwIfAborted();
    const parsed=new URL(current);
    if(parsed.protocol!=='https:' || parsed.username || parsed.password)throw Object.assign(Error('Image host is not allowed'),{status:400});
    await validateHost(parsed.hostname);signal.throwIfAborted();
    const response=await fetch(parsed.href,{redirect:'manual',signal,headers:{'User-Agent':'MoreLibrary/1.0',Accept:'image/*'}});
    if(response.status>=300&&response.status<400) {
      const location=response.headers.get('location');await response.body?.cancel?.();
      if(!location)throw Object.assign(Error('Image redirect is incomplete'),{status:502});
      current=new URL(location,parsed).href;continue;
    }
    if(!response.ok){await response.body?.cancel?.();throw Object.assign(Error('Image source returned an error'),{status:response.status});}
    const mime=(response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if(!mime.startsWith('image/')&&mime!=='application/octet-stream'){await response.body?.cancel?.();throw Object.assign(Error('Image response was not an image'),{code:'PHOTO_RESULT_INVALID'});}
    if(Number(response.headers.get('content-length'))>LIMIT){await response.body?.cancel?.();throw Object.assign(Error('Image is too large'),{status:413});}
    let body;
    if(response.body?.getReader) {
      const reader=response.body.getReader(),chunks=[];let bytes=0;
      try {for(;;){signal.throwIfAborted();const chunk=await reader.read();if(chunk.done)break;bytes+=chunk.value.byteLength;if(bytes>LIMIT)throw Object.assign(Error('Image is too large'),{status:413});chunks.push(Buffer.from(chunk.value));}body=Buffer.concat(chunks);}
      catch(error){await reader.cancel().catch(()=>{});throw error;}
      finally {reader.releaseLock();}
    } else body=Buffer.from(await response.arrayBuffer());
    signal.throwIfAborted();
    if(!body.length||body.length>LIMIT)throw Object.assign(Error('Image bytes are incomplete or too large'),{status:body.length?413:502});
    let actual=mime;
    if(mime==='application/octet-stream') {
      if(body.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))actual='image/png';
      else if(body[0]===255&&body[1]===216)actual='image/jpeg';
      else if(body.subarray(0,6).toString().match(/^GIF8[79]a$/))actual='image/gif';
      else if(body.subarray(0,4).toString()==='RIFF'&&body.subarray(8,12).toString()==='WEBP')actual='image/webp';
      else if(/<svg[\s>]/i.test(body.subarray(0,512).toString()))actual='image/svg+xml';
      else throw Object.assign(Error('Image response type is unknown'),{code:'PHOTO_RESULT_INVALID'});
    }
    return {mime:actual,body};
  }
  throw Object.assign(Error('Too many image redirects'),{status:502});
}
async function download(candidates,{validateHost,signal,timeoutMs=7500}={}) {
  signal?.throwIfAborted();
  const controller=new AbortController(),stop=()=>controller.abort(signal.reason);
  signal?.addEventListener('abort',stop,{once:true});
  const timer=setTimeout(()=>controller.abort(new DOMException('Image download timed out','TimeoutError')),timeoutMs);
  const outcomes=new Map();let onAbort;
  function failed() {
    const imageAttempts=candidates.map(row=>outcomes.get(row.source) || {provider:row.source,state:'timeout'});
    return Object.assign(Error('The photo could not be downloaded. '+imageAttempts.map(diagnostics.describe).join('; ')+'.'),{status:502,code:'IMAGE_DOWNLOAD_FAILED',imageAttempts});
  }
  try {
    const aborted=new Promise((_,reject)=>{onAbort=()=>reject(controller.signal.reason);controller.signal.addEventListener('abort',onAbort,{once:true});});
    const attempts=candidates.map(async row=>{
      try {
        const url=typeof row.url==='function'?await row.url(controller.signal):row.url;
        controller.signal.throwIfAborted();
        if(!url)throw Object.assign(Error('Image source was not available'),{status:404});
        const file=await readImage(url,controller.signal,validateHost);return {...file,downloadSource:row.source};
      } catch(error) {outcomes.set(row.source,diagnostics.failure(row.source,error));throw error;}
    });
    return await Promise.race([Promise.any(attempts),aborted]);
  } catch(error) {signal?.throwIfAborted();throw failed();}
  finally {clearTimeout(timer);signal?.removeEventListener('abort',stop);if(onAbort)controller.signal.removeEventListener('abort',onAbort);controller.abort();}
}
module.exports={download};
