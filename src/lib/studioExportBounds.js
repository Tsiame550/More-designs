'use strict';
/** Compute outside options. Returns an object containing outside, outsideBackground, outsideColor, outsidePadding. */
function outsideOptions(query={}){
 const outside=query.outside===true||query.outside==='1';if(!outside)return {outside:false};
 const outsideBackground=query.outsideBackground||'transparent',outsideColor=query.outsideColor||'#ffffff',outsidePadding=query.outsidePadding==null?16:Number(query.outsidePadding);
 if(!['transparent','page','custom'].includes(outsideBackground))throw Error('Choose a valid outside-page background.');
 if(!/^#[a-f0-9]{6}$/i.test(outsideColor))throw Error('Choose a six-digit background color.');
 if(!Number.isFinite(outsidePadding)||outsidePadding<0||outsidePadding>200)throw Error('Outside-page padding must be between 0 and 200 pixels.');
 return {outside:true,outsideBackground,outsideColor,outsidePadding};
}
const {paintPadding}=require('../../js/studio-export-policy');
/* Measure rendered transforms first, then expand only the temporary export DOM. */
/** Compute expand export pages. Returns the result of tab.evaluate.catch. */
async function expandExportPages(tab,options={}){
 if(!options.outside)return null;
 return tab.evaluate(/** Complete tab.evaluate; reuse plans. */ ({outsideBackground,outsideColor,outsidePadding,scale})=>{
  const pages=[...document.querySelectorAll('.studio-page')],plans=pages.map(/** Build a result with width, height, offsetX, offsetY, originalWidth, originalHeight. */ page=>{
   const box=page.getBoundingClientRect();let left=0,top=0,right=box.width,bottom=box.height;
   page.querySelectorAll('[data-studio-export-block]').forEach(/** Apply getComputedStyle and Number to this entry. */ node=>{
    const style=getComputedStyle(node);if(style.display==='none'||style.visibility==='hidden'||Number(style.opacity)===0)return;
    const matrix=new DOMMatrixReadOnly(style.transform==='none'?undefined:style.transform),stretch=Math.max(1,Math.abs(matrix.a)+Math.abs(matrix.c),Math.abs(matrix.b)+Math.abs(matrix.d)),pad=Number(node.dataset.studioExportPad||0)*stretch;
    const rectangles=[node.getBoundingClientRect()];if(style.overflow==='visible')node.querySelectorAll('.studio-text-material,.text-flow,svg').forEach(/** Apply child.getBoundingClientRect to this entry. */ child=>rectangles.push(child.getBoundingClientRect()));
    rectangles.forEach(/** Update left, top, right from rectangles. */ rect=>{left=Math.min(left,rect.left-box.left-pad);top=Math.min(top,rect.top-box.top-pad);right=Math.max(right,rect.right-box.left+pad);bottom=Math.max(bottom,rect.bottom-box.top+pad);});
   });
   left=Math.floor(left-outsidePadding);top=Math.floor(top-outsidePadding);right=Math.ceil(right+outsidePadding);bottom=Math.ceil(bottom+outsidePadding);
   return {width:right-left,height:bottom-top,offsetX:-left,offsetY:-top,originalWidth:box.width,originalHeight:box.height};
  });
  if(!plans.length||plans.some(/** Complete plans.some; run every. */ p=>![p.width,p.height,p.offsetX,p.offsetY].every(Number.isFinite)||p.width<1||p.height<1||p.width*scale>8192||p.height*scale>8192)||plans.reduce(/** Accumulate the next expand export pages result. */ (sum,p)=>sum+p.width*p.height*scale*scale,0)>100000000)throw Error('Expanded artwork exceeds the export limit. Move distant artwork closer, reduce padding, or use a smaller image scale.');
  pages.forEach(/** Update inner.className, inner.style.cssText, page.style.width from pages. */ (page,index)=>{
   const plan=plans[index],original=getComputedStyle(page).background,inner=document.createElement('div');
   inner.className='studio-export-original-page';inner.style.cssText='position:absolute;isolation:isolate;overflow:visible;left:'+plan.offsetX+'px;top:'+plan.offsetY+'px;width:'+plan.originalWidth+'px;height:'+plan.originalHeight+'px;background:'+original+';';
   while(page.firstChild)inner.appendChild(page.firstChild);page.appendChild(inner);
   page.style.width=plan.width+'px';page.style.height=plan.height+'px';page.style.flexShrink='0';page.style.overflow='hidden';page.style.margin='0';
   page.style.background=outsideBackground==='page'?original:outsideBackground==='custom'?outsideColor:'transparent';
  });const style=document.createElement('style');style.textContent='.studio-wrap{align-items:flex-start!important;width:max-content;padding:0!important;gap:0!important}';document.head.appendChild(style);return plans;
 },Object.assign({outsideBackground:'transparent',outsideColor:'#ffffff',outsidePadding:16,scale:1},options)).catch(/** Handle a rejected expand export pages operation; run String. */ error=>{if(String(error.message).includes('Expanded artwork exceeds the export limit'))error.status=400;throw error;});
}
module.exports={outsideOptions,paintPadding,expandExportPages};
