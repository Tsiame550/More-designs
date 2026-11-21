/* Resolve returned image references into self-contained native image data. */
(function(root) {
  'use strict';
  function references(plan) {
    const ids=new Set();
    function layer(row){if(row.props?.assetId)ids.add(row.props.assetId);(row.children || []).forEach(layer);}
    for(const step of plan.operation==='batch'?plan.steps:[plan]) {
      (step.updates || []).forEach(row=>{if(row.props?.assetId)ids.add(row.props.assetId);});
      (step.elements || []).forEach(layer);
    }
    if(ids.size>6)throw Error('Use at most six distinct images in one proposal.');
    return [...ids];
  }
  async function resolve(plan, localAssets, cache, signal, base, headers, prime = true, options = {}) {
    const catalog=new Map((plan.assetCatalog || []).map(row=>[row.id,row]));
    for(const row of localAssets)catalog.set('local:'+row.id,{...row,src:row.cloudId?'/assets/'+encodeURIComponent(row.cloudId)+'/file':row.src,id:'local:'+row.id,kind:'upload',credit:'Your upload'});
    const ids=references(plan),controller=new AbortController();
    const abort=()=>controller.abort(signal.reason);
    signal.throwIfAborted();signal.addEventListener('abort',abort,{once:true});
    const timeout=setTimeout(()=>controller.abort(Error('Image loading took too long. Choose another image or retry.')),WebworksAssistantTiming.assets);
    try {
      const loads=ids.map(async id=>{
        if(Object.hasOwn(cache,id))return;
        const asset=catalog.get(id);
        if(!asset || typeof asset.src!=='string')throw Error('The requested image is unavailable. Search again or choose another upload.');
        let src=asset.src;
        let photographic=/^data:image\/jpeg;/.test(src);
        let vector=/^data:image\/svg\+xml[;,]/.test(src);
        if(src.startsWith('data:') && src.length>6000000)throw Error('The upload is too large for this proposal.');
        if(!src.startsWith('data:image/')) {
          const url=new URL(src,new URL(base || location.origin,location.origin));
          if(!['https:','http:'].includes(url.protocol))throw Error('Unsupported image source.');
          const trusted=url.origin===new URL(base || location.origin,location.origin).origin;
          if(!trusted && url.protocol!=='https:')throw Error('Unsupported image source.');
          const response=await fetch(url.href,{signal:controller.signal,credentials:trusted?'include':'omit',headers:trusted?headers:{}});
          if(!response.ok)throw Error('An image could not load. Search again or choose another asset.');
          const blob=await response.blob();
          photographic=blob.type==='image/jpeg';
          vector=blob.type==='image/svg+xml';
          if(!blob.type.startsWith('image/') || blob.size>4*1024*1024)throw Error('The image format or size is unsupported.');
          src=URL.createObjectURL(blob);
        }
        const objectUrl=src.startsWith('blob:')?src:null;
        try {
          const image=await decoded(src,controller.signal);
          const canvas=document.createElement('canvas'),scale=vector?1024/Math.max(image.naturalWidth,image.naturalHeight):Math.min(1,1536/Math.max(image.naturalWidth,image.naturalHeight));
          canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
          const context=canvas.getContext('2d');context.drawImage(image,0,0,canvas.width,canvas.height);
          if(asset.kind==='photo' && !photographic && !vector) {
            const pixels=context.getImageData(0,0,canvas.width,canvas.height).data;
            photographic=true;
            for(let at=3;at<pixels.length;at+=4)if(pixels[at]!==255){photographic=false;break;}
          }
          const format=photographic && !vector && asset.kind!=='logo'?'image/jpeg':'image/png';
          let data=canvas.toDataURL(format,.86);
          while(data.length>750000 && Math.max(canvas.width,canvas.height)>256) {
            const small=document.createElement('canvas');small.width=Math.max(1,Math.round(canvas.width*.75));small.height=Math.max(1,Math.round(canvas.height*.75));
            small.getContext('2d').drawImage(canvas,0,0,small.width,small.height);
            canvas.width=small.width;canvas.height=small.height;context.drawImage(small,0,0);
            data=canvas.toDataURL(format,.86);
          }
          if(data.length>750000)throw Error('The image is too large for this proposal.');
          const loaded=await decoded(data,controller.signal);if(prime)CanvasOverlay.cacheImage(data,loaded);
          controller.signal.throwIfAborted();
          cache[id]={src:data,name:asset.name,kind:asset.kind,source:{id,name:asset.name,credit:asset.credit || '',sourceUrl:asset.sourceUrl || '',license:asset.license || '',licenseUrl:asset.licenseUrl || '',attribution:asset.attribution || ''}};
        } finally {if(objectUrl)URL.revokeObjectURL(objectUrl);}
      });
      if(options.allowPartial === true) {
        // Browsing choices can retain readable images when another result fails.
        // Native design proposals always require every referenced image.
        await Promise.allSettled(loads);
        signal.throwIfAborted();
        if(!ids.some(id=>Object.hasOwn(cache,id)))throw Error('No image previews could load. Try another search or upload an image.');
      } else await Promise.all(loads);
      return cache;
    } finally {clearTimeout(timeout);signal.removeEventListener('abort',abort);controller.abort();}
  }
  function decoded(src,signal) {
    return new Promise((resolve,reject)=>{
      const image=new Image();
      const finish=(fn,value)=>{signal.removeEventListener('abort',abort);image.onload=image.onerror=null;fn(value);};
      const abort=()=>{image.src='';finish(reject,signal.reason);};
      signal.throwIfAborted();signal.addEventListener('abort',abort,{once:true});
      image.onload=()=>image.naturalWidth?finish(resolve,image):finish(reject,Error('Image has no readable pixels.'));
      image.onerror=()=>finish(reject,Error('The image could not be decoded.'));
      image.src=src;
    });
  }
  root.WebworksAssistantAssets={resolve,references};
})(globalThis);
