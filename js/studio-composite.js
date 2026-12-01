/* Shared, reversible compositing for the editor and all HTML/raster/PDF renderers. */
(/** Initialize the studio composite module in its private scope. */ function (g) {
  'use strict';
  const num = /** Compute num. Returns the value selected by the condition. */ (v, min, max, fallback = 0) => Number.isFinite(Number(v)) ? Math.max(min, Math.min(max, Number(v))) : fallback;
  const esc = /** Escape text before inserting it into generated markup. Returns the transformed text. */ v => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const color = /** Compute color. Returns the value selected by the condition. */ (v, fallback = '#000000') => /^#[\da-f]{3,8}$/i.test(v || '') ? v : fallback;
  const modes = ['normal','multiply','screen','overlay','darken','lighten','color-dodge','color-burn','hard-light','soft-light','difference','exclusion','hue','saturation','color','luminosity'];
  /** Transform b. */
  function transform(b) { return 'rotate(' + num(b.rotation,-36000,36000) + 'deg) skew(' + num(b.skewX,-60,60) + 'deg,' + num(b.skewY,-60,60) + 'deg) scale(' + (b.flipX ? -1 : 1) + ',' + (b.flipY ? -1 : 1) + ')'; }
  /** Compute photo gains. Returns an array. */
  function photoGains(b) {const a=b.photoAdjustments||{},t=num(a.temperature,-100,100)/100,tint=num(a.tint,-60,60)/60;return [1+t*.16,1-tint*.15,1-t*.16];}
  /** Compute grade id. */
  function gradeId(b) {const a=b.photoAdjustments||{};return 'studio_grade_'+String(b.id||'photo').replace(/[^a-z0-9]/gi,'')+'_'+String(num(a.temperature,-100,100)).replace('-','n').replace('.','p')+'_'+String(num(a.tint,-60,60)).replace('-','n').replace('.','p');}
  /** Compute color defs. */
  function colorDefs(b) {const a=b.photoAdjustments||{};if(!a.temperature&&!a.tint)return '';const [r,g,blue]=photoGains(b);return '<svg aria-hidden="true" style="position:absolute;width:0;height:0;pointer-events:none" xmlns="http://www.w3.org/2000/svg"><defs><filter id="'+gradeId(b)+'" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="'+r+' 0 0 0 0 0 '+g+' 0 0 0 0 0 '+blue+' 0 0 0 0 0 1 0"/></filter></defs></svg>';}
  /** Compute adjust pixel. Returns a derived array. */
  function adjustPixel(rgb,b) {const a=b.photoAdjustments||{},gains=photoGains(b),exposure=Math.pow(2,num(a.exposure,-2,2)),contrast=1+num(a.contrast,-80,100)/100,saturation=1+num(a.saturation,-100,100)/100;let v=rgb.map(/** Compute num. */ (value,i)=>num(num(value*exposure,0,1)*gains[i],0,1));v=v.map(/** Compute num. */ value=>num((value-.5)*contrast+.5,0,1));const l=.213*v[0]+.715*v[1]+.072*v[2];return v.map(/** Compute num. */ value=>num(l+(value-l)*saturation,0,1));}
  /** Compute photo filter. Returns the result of filters.join. */
  function photoFilter(b) {
    const filters=[];
    const a=b.photoAdjustments||{};
    if(a.exposure)filters.push('brightness('+Math.pow(2,num(a.exposure,-2,2))+')');
    if(a.temperature||a.tint)filters.push('url(#'+gradeId(b)+')');
    if(a.contrast)filters.push('contrast('+(1+num(a.contrast,-80,100)/100)+')');
    if(a.saturation)filters.push('saturate('+(1+num(a.saturation,-100,100)/100)+')');
    return filters.join(' ');
  }
  /** Compute effect css. */
  function effectCss(b) {
    const e = b.creativeEffects || {}, filters = [];
    const photo=photoFilter(b);if(photo)filters.push(photo);
    if (e.blur) filters.push('blur(' + num(e.blur,0,100) + 'px)');
    if (e.shadow) filters.push('drop-shadow(' + num(e.x,-300,300) + 'px ' + num(e.y,-300,300,12) + 'px ' + num(e.softness,0,150,16) + 'px ' + color(e.color,'#00000066') + ')');
    if (e.glow) filters.push('drop-shadow(0 0 ' + num(e.glowSize,0,100,12) + 'px ' + color(e.glowColor,'#ffffff') + ')');
    return (b.skewX || b.skewY || b.flipX || b.flipY ? 'transform:' + transform(b) + ';transform-origin:center;' : '') + (filters.length ? 'filter:' + filters.join(' ') + ';' : '');
  }
  /** Compute mask svg. */
  function maskSvg(mask, block) {
    mask = mask || {}; const w = num(mask.width,1,8192,1000), h = num(mask.height,1,8192,1000);
    const subject = mask.subject && /^data:image\/png;base64,[a-z0-9+/=]+$/i.test(mask.subject.dataUrl || '') ? mask.subject : null;
    let seed = '';
    if (subject) {
      const frame = block || {width:w,height:h};
      let cw=1,ch=1,cx=0,cy=0;
      if(frame.crop){cw=frame.crop.w||1;ch=frame.crop.h||1;cx=frame.crop.x||0;cy=frame.crop.y||0;}
      else if(frame.objectFit!=='fill'){
        const ratio=(frame.width||w)/(frame.height||h), imageRatio=subject.width/subject.height;
        if(frame.objectFit==='contain'){cw=Math.max(1,ratio/imageRatio);ch=Math.max(1,imageRatio/ratio);}
        else{cw=Math.min(1,ratio/imageRatio);ch=Math.min(1,imageRatio/ratio);}
        cx=(1-cw)/2;cy=(1-ch)/2;
      }
      seed='<image x="'+(-cx/cw*w)+'" y="'+(-cy/ch*h)+'" width="'+(w/cw)+'" height="'+(h/ch)+'" preserveAspectRatio="none" href="'+subject.dataUrl+'"/>';
    }
    let brushDefs='';
    const shapes = (mask.strokes || []).slice(0,1000).map(/** Choose the value for the matching condition. */ (s,index) => {
      const pts = (s.points || []).slice(0,4000).map(/** Complete slice.map; run num. */ p => num(p[0],0,1) * w + ',' + num(p[1],0,1) * h);
      if (!pts.length) return '';
      const ink = s.reveal ? 'white' : 'black';
      const softness=num(s.softness,0,150),attrs=' opacity="'+num(s.opacity,0,1,1)+'"'+(softness?' filter="url(#brush-'+index+')"':'');
      if(softness)brushDefs+='<filter id="brush-'+index+'" filterUnits="userSpaceOnUse" x="'+(-w)+'" y="'+(-h)+'" width="'+(w*3)+'" height="'+(h*3)+'"><feGaussianBlur stdDeviation="'+softness+'"/></filter>';
      return s.polygon ? '<polygon'+attrs+' points="' + pts.join(' ') + '" fill="' + ink + '"/>' : '<polyline'+attrs+' points="' + pts.concat(pts.length === 1 ? pts : []).join(' ') + '" fill="none" stroke="' + ink + '" stroke-width="' + num(s.size,1,2000,30) + '" stroke-linecap="round" stroke-linejoin="round"/>';
    }).join('');
    const directions={right:[0,0,1,0],left:[1,0,0,0],down:[0,0,0,1],up:[0,1,0,0]},direction=directions[mask.fade],density=num(mask.density,0,1,1),slope=mask.inverted?-density:density,intercept=mask.inverted?1:1-density;
    let artwork='<rect width="100%" height="100%" fill="'+(mask.baseHidden||subject?'black':'white')+'"/>'+seed+shapes;
    const fadeDef=direction?'<linearGradient id="fade" x1="'+direction[0]+'" y1="'+direction[1]+'" x2="'+direction[2]+'" y2="'+direction[3]+'"><stop offset="0" stop-color="white"/><stop offset="1" stop-color="black"/></linearGradient><mask id="fade-mask" style="mask-type:luminance"><rect width="100%" height="100%" fill="url(#fade)"/></mask>':'';
    if(direction)artwork='<rect width="100%" height="100%" fill="black"/><g mask="url(#fade-mask)">'+artwork+'</g>';
    const levels='<feComponentTransfer>'+['R','G','B'].map(/** Complete map. */ channel=>'<feFunc'+channel+' type="linear" slope="'+slope+'" intercept="'+intercept+'"/>').join('')+'</feComponentTransfer>';
    return '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'"><defs>'+brushDefs+fadeDef+'<filter id="soft" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="'+num(mask.feather,0,100)+'"/>'+levels+'</filter><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="'+w+'" height="'+h+'" style="mask-type:luminance"><g filter="url(#soft)">'+artwork+'</g></mask></defs><rect width="100%" height="100%" fill="white" mask="url(#m)"/></svg>';
  }
  const maskCache = new WeakMap();
  /** Compute mask url. Returns the value selected by the condition. */
  function maskUrl(b) {
    if (b.maskDisabled) return '';
    if (b.layerMask) {
      const mask=b.layerMask, key=mask.revision==null?null:JSON.stringify([mask.revision,b.width,b.height,b.crop,b.objectFit]);
      const cached=key!==null&&maskCache.get(mask);if(cached&&cached.key===key)return cached.url;
      const url='data:image/svg+xml,' + encodeURIComponent(maskSvg(mask,b)).replace(/'/g,'%27');
      if(key!==null)maskCache.set(mask,{key,url});return url;
    }
    return /^data:image\/png;base64,[a-z0-9+/=]+$/i.test(b.textMask && b.textMask.dataUrl || '') ? b.textMask.dataUrl : '';
  }
  /** Wrap image. Returns html. */
  function wrapImage(b, html) {
    html=colorDefs(b)+html;
    const url = maskUrl(b);
    [url,b._clipMask].filter(Boolean).forEach(/** Update html from filter. */ mask=>{html='<div class="studio-composite-mask" style="position:relative;width:100%;height:100%;mask-image:url(&quot;'+esc(mask)+'&quot;);-webkit-mask-image:url(&quot;'+esc(mask)+'&quot;);mask-size:100% 100%;-webkit-mask-size:100% 100%;mask-repeat:no-repeat;-webkit-mask-repeat:no-repeat">'+html+'</div>';});return html;
  }
  const api = { num, esc, color, modes, transform, photoGains, adjustPixel, photoFilter, effectCss, maskSvg, maskUrl, wrapImage };
  g.StudioComposite = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
