/* Local subject masks and bounded, edge-aware refinement. */
(/** Initialize the studio subject module in its private scope. */ function(g){
 'use strict';
 let worker=null, job=null, sequence=0, idleTimer=null;
 const cache=new Map();
 /** Compute canvas. Returns c. */
 function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
 /** Stop the supplied value. */
 function stop(){clearTimeout(idleTimer);if(worker)worker.terminate();worker=null;if(job){const pending=job;job=null;clearTimeout(pending.timer);pending.cleanup();pending.reject(new Error('Subject selection cancelled.'));}}
 /** Compute infer. Returns a new Promise value. */
 function infer(pixels,onProgress,signal){
  clearTimeout(idleTimer);
  if(job)return Promise.reject(new Error('Wait for the current selection to finish.'));
  if(signal&&signal.aborted)return Promise.reject(new Error('Subject selection cancelled.'));
  if(!worker){worker=new Worker('/js/studio-subject-worker.js');worker.onmessage=/** Compute worker.onmessage. */ event=>{const value=event.data;if(!job||job.id!==value.id)return;if(value.progress){job.progress(value.progress);return;}const current=job;job=null;clearTimeout(current.timer);current.cleanup();idleTimer=setTimeout(/** Defer infer work until this scheduled callback. */ ()=>{if(!job){worker?.terminate();worker=null;}},60000);if(value.error)current.reject(new Error(value.error));else current.resolve(new Uint8ClampedArray(value.alpha));};worker.onerror=/** Compute worker.onerror. */ ()=>{if(job){const current=job;job=null;clearTimeout(current.timer);current.cleanup();current.reject(new Error('Subject selection could not start. Try again or use a manual mask.'));}worker?.terminate();worker=null;};}
  return new Promise(/** Connect completion and rejection for the infer promise. */ (resolve,reject)=>{const id=++sequence, abort=/** Compute abort. Returns the result of stop. */ ()=>stop();if(signal)signal.addEventListener('abort',abort,{once:true});job={id,resolve,reject,progress:onProgress||(/** Use an empty fallback when this callback has no work. */ ()=>{}),cleanup:/** Clean up the supplied value. */ ()=>signal&&signal.removeEventListener('abort',abort),timer:setTimeout(/** Defer stop until this scheduled callback. */ ()=>stop(),90000)};worker.postMessage({id,pixels:pixels.buffer},[pixels.buffer]);});
 }
 /** Compute box. Returns result. */
 function box(values,w,h,r){
  const stride=w+1, sum=new Float64Array((w+1)*(h+1)), result=new Float32Array(w*h);
  for(let y=0;y<h;y++){let row=0;for(let x=0;x<w;x++){row+=values[y*w+x];sum[(y+1)*stride+x+1]=sum[y*stride+x+1]+row;}}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const x0=Math.max(0,x-r),x1=Math.min(w,x+r+1),y0=Math.max(0,y-r),y1=Math.min(h,y+r+1);result[y*w+x]=(sum[y1*stride+x1]-sum[y0*stride+x1]-sum[y1*stride+x0]+sum[y0*stride+x0])/((x1-x0)*(y1-y0));}
  return result;
 }
 // Guided filtering aligns the low-resolution model alpha to source-image luminance edges.
 /** Compute guided. Returns out. */
 function guided(rgba,alpha,w,h,radius=4,shift=0){
  radius=Math.max(1,Math.min(16,Math.round(Number(radius)||4)));shift=Math.max(-30,Math.min(30,Number(shift)||0));
  const n=w*h,I=new Float32Array(n),p=new Float32Array(n),II=new Float32Array(n),Ip=new Float32Array(n);
  for(let i=0;i<n;i++){I[i]=(.2126*rgba[i*4]+.7152*rgba[i*4+1]+.0722*rgba[i*4+2])/255;p[i]=alpha[i]/255;II[i]=I[i]*I[i];Ip[i]=I[i]*p[i];}
  const mi=box(I,w,h,radius),mp=box(p,w,h,radius),mii=box(II,w,h,radius),mip=box(Ip,w,h,radius),a=new Float32Array(n),b=new Float32Array(n);
  for(let i=0;i<n;i++){a[i]=(mip[i]-mi[i]*mp[i])/(mii[i]-mi[i]*mi[i]+.002);b[i]=mp[i]-a[i]*mi[i];}
  const ma=box(a,w,h,radius),mb=box(b,w,h,radius),out=new Uint8ClampedArray(n);
  for(let i=0;i<n;i++){const v=Math.max(0,Math.min(1,ma[i]*I[i]+mb[i]));out[i]=v<.003?0:v>.997?255:255/(1+((1-v)/v)*Math.exp(-shift/12));}return out;
 }
 /** Compute alpha canvas. Returns c. */
 function alphaCanvas(alpha,w,h){const c=canvas(w,h),ctx=c.getContext('2d'),data=ctx.createImageData(w,h);for(let i=0;i<alpha.length;i++){data.data[i*4]=data.data[i*4+1]=data.data[i*4+2]=255;data.data[i*4+3]=alpha[i];}ctx.putImageData(data,0,0);return c;}
 /** Select src and on progress and signal. Returns the result of structuredClone. */
 async function select(src,onProgress,signal){
  if(signal?.aborted)throw new Error('Subject selection cancelled.');
  if(cache.has(src)){const cached=cache.get(src);cache.delete(src);cache.set(src,cached);return structuredClone(cached);}
  const image=await moreImageOps.loadImage(src),input=canvas(320,320);input.getContext('2d').drawImage(image,0,0,320,320);
  const alpha=await infer(input.getContext('2d').getImageData(0,0,320,320).data,onProgress,signal);
  if(signal?.aborted)throw new Error('Subject selection cancelled.');
  const scale=Math.min(1,1024/Math.max(image.naturalWidth,image.naturalHeight)),w=Math.max(1,Math.round(image.naturalWidth*scale)),h=Math.max(1,Math.round(image.naturalHeight*scale));
  const low=alphaCanvas(alpha,320,320),high=canvas(w,h),ctx=high.getContext('2d');ctx.drawImage(low,0,0,w,h);const up=ctx.getImageData(0,0,w,h),source=canvas(w,h);source.getContext('2d').drawImage(image,0,0,w,h);const rgba=source.getContext('2d').getImageData(0,0,w,h).data,values=new Uint8ClampedArray(w*h);for(let i=0;i<values.length;i++)values[i]=up.data[i*4+3];
  const dataUrl=alphaCanvas(guided(rgba,values,w,h,4,0),w,h).toDataURL('image/png');
  const result={dataUrl,originalDataUrl:dataUrl,width:image.naturalWidth,height:image.naturalHeight,alphaWidth:w,alphaHeight:h,model:'u2netp-1',radius:4,shift:0};
  cache.set(src,result);while(cache.size>3)cache.delete(cache.keys().next().value);return structuredClone(result);
 }
 /** Compute refine. Returns a merged object. */
 async function refine(src,mask,radius,shift,contrast=0){
  const [image,matte]=await Promise.all([moreImageOps.loadImage(src),moreImageOps.loadImage(mask.originalDataUrl||mask.dataUrl)]),w=matte.naturalWidth,h=matte.naturalHeight;
  const c=canvas(w,h),ctx=c.getContext('2d');ctx.drawImage(matte,0,0);const data=ctx.getImageData(0,0,w,h).data,alpha=new Uint8ClampedArray(w*h);for(let i=0;i<alpha.length;i++)alpha[i]=data[i*4+3];ctx.clearRect(0,0,w,h);ctx.drawImage(image,0,0,w,h);const rgba=ctx.getImageData(0,0,w,h).data;
  const refined=guided(rgba,alpha,w,h,radius,shift),strength=Math.max(0,Math.min(100,Number(contrast)||0));
  if(strength)for(let i=0;i<refined.length;i++)refined[i]=255*Math.max(0,Math.min(1,(refined[i]/255-.5)*(1+strength/100*3)+.5));
  return Object.assign({},mask,{radius,shift,contrast:strength,dataUrl:alphaCanvas(refined,w,h).toDataURL('image/png')});
 }
 /** Compute color mask. Returns an object containing dataUrl, originalDataUrl, width, height, alphaWidth, alphaHeight. */
 async function colorMask(src,color,tolerance=35,softness=35){
  if(!/^#[a-f0-9]{6}$/i.test(color))throw Error('Choose a background color.');const image=await moreImageOps.loadImage(src),scale=Math.min(1,1024/Math.max(image.naturalWidth,image.naturalHeight)),w=Math.max(1,Math.round(image.naturalWidth*scale)),h=Math.max(1,Math.round(image.naturalHeight*scale)),c=canvas(w,h),ctx=c.getContext('2d');ctx.drawImage(image,0,0,w,h);const rgba=ctx.getImageData(0,0,w,h).data,rgb=color.slice(1).match(/../g).map(/** Parse int. */ v=>parseInt(v,16)),alpha=new Uint8ClampedArray(w*h);tolerance=Math.max(0,Math.min(255,Number(tolerance)||0));softness=Math.max(1,Math.min(200,Number(softness)||1));for(let i=0;i<alpha.length;i++){const d=Math.sqrt(rgb.reduce(/** Accumulate the next color mask result. */ (sum,v,k)=>sum+(v-rgba[i*4+k])**2,0));alpha[i]=rgba[i*4+3]?255*Math.max(0,Math.min(1,(d-tolerance)/softness)):0;}const dataUrl=alphaCanvas(alpha,w,h).toDataURL('image/png');return {dataUrl,originalDataUrl:dataUrl,width:image.naturalWidth,height:image.naturalHeight,alphaWidth:w,alphaHeight:h,model:'color-key',color,tolerance,softness};
 }
 g.StudioSubject={select,refine,colorMask,cancel:stop,guided};
})(typeof window!=='undefined'?window:globalThis);
