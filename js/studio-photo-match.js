/* Reversible photo matching based on visible pixels, including crop and layer mask. */
(/** Initialize the studio photo match module in its private scope. */ function(g){
 'use strict';
 const clamp=/** Clamp v and a and b. Returns the result of Math.max. */ (v,a,b)=>Math.max(a,Math.min(b,v));
 /** Compute stats. Returns an object containing r, g, b, l, contrast, sat. */
 async function stats(b,neutral=false){
  const image=await moreImageOps.loadImage(b.src),c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d'),sw=image.naturalWidth,sh=image.naturalHeight;
  let crop=b.crop;
  if(!crop){const ratio=b.width/b.height,ir=sw/sh,cw=b.objectFit==='contain'?Math.max(1,ratio/ir):Math.min(1,ratio/ir),ch=b.objectFit==='contain'?Math.max(1,ir/ratio):Math.min(1,ir/ratio);crop={x:(1-cw)/2,y:(1-ch)/2,w:b.objectFit==='fill'?1:cw,h:b.objectFit==='fill'?1:ch};}
  ctx.filter=StudioImages.imageFilterCss(b)||'none';
  ctx.drawImage(image,crop.x*sw,crop.y*sh,crop.w*sw,crop.h*sh,0,0,64,64);ctx.filter='none';
  const url=StudioComposite.maskUrl(b);if(url){const mask=await moreImageOps.loadImage(url);ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,0,0,64,64);ctx.globalCompositeOperation='source-over';}
  const data=ctx.getImageData(0,0,64,64).data;let r=0,g=0,blue=0,l=0,l2=0,s=0,n=0;
  for(let i=0;i<data.length;i+=4){if(data[i+3]<64)continue;const [rr,gg,bb]=StudioComposite.adjustPixel([data[i]/255,data[i+1]/255,data[i+2]/255],neutral?{}:b),v=.2126*rr+.7152*gg+.0722*bb;r+=rr;g+=gg;blue+=bb;l+=v;l2+=v*v;s+=Math.max(rr,gg,bb)-Math.min(rr,gg,bb);n++;}
  if(!n)throw new Error('No visible photo pixels to match. Reveal part of the mask first.');
  return {r:r/n,g:g/n,b:blue/n,l:l/n,contrast:Math.sqrt(Math.max(0,l2/n-(l/n)**2)),sat:s/n};
 }
 /** Compute suggestion. Returns an object containing exposure, temperature, tint, contrast, saturation. */
 function suggestion(source,target){
  return {exposure:clamp(Math.log2((target.l+.02)/(source.l+.02)),-1.25,1.25),temperature:clamp(((target.r-target.b)-(source.r-source.b))*90,-65,65),tint:clamp(((target.g-(target.r+target.b)/2)-(source.g-(source.r+source.b)/2))*35,-15,15),contrast:clamp((target.contrast/Math.max(.05,source.contrast)-1)*50,-35,40),saturation:clamp((target.sat/Math.max(.08,source.sat)-1)*60,-50,50)};
 }
 const presets={neutral:{},warm:{temperature:30,exposure:.12,saturation:8},cool:{temperature:-24,exposure:.08,saturation:-8},bright:{exposure:.35,contrast:-8,saturation:8},dramatic:{exposure:-.2,contrast:30,saturation:-15}};
 g.StudioPhotoMatch={stats,suggestion,presets};
})(window);
