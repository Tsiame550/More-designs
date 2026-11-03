'use strict';
function outsideOptions(query={}){
 const outside=query.outside===true||query.outside==='1';if(!outside)return {outside:false};
 const outsideBackground=query.outsideBackground||'transparent',outsideColor=query.outsideColor||'#ffffff',outsidePadding=query.outsidePadding==null?16:Number(query.outsidePadding);
 if(!['transparent','page','custom'].includes(outsideBackground))throw Error('Choose a valid outside-page background.');
 if(!/^#[a-f0-9]{6}$/i.test(outsideColor))throw Error('Choose a six-digit background color.');
 if(!Number.isFinite(outsidePadding)||outsidePadding<0||outsidePadding>200)throw Error('Outside-page padding must be between 0 and 200 pixels.');
 return {outside:true,outsideBackground,outsideColor,outsidePadding};
}
function paintPadding(b){
 const num=(v,max=1000)=>Math.max(0,Math.min(max,Number(v)||0)),e=b.creativeEffects||{};
 let pad=num(b.strokeWidth,200)/2+num(b.textStrokeWidth,200)+num(b.textShadowBlur,200)*3+Math.max(Math.abs(Number(b.textShadowX)||0),Math.abs(Number(b.textShadowY)||0));
 pad+=num(b.shadowBlur,200)*3+Math.max(Math.abs(Number(b.shadowX)||0),Math.abs(Number(b.shadowY)||0))+num(e.blur,100)*3;
 if(e.shadow)pad+=num(e.softness,150)*3+Math.max(Math.abs(Number(e.x)||0),Math.abs(Number(e.y)||0));
 if(e.glow)pad+=num(e.glowSize,100)*3;
 if(b.textMaterial){const size=(Number(b.fontSize)||64)/80,depth=num(b.textMaterial.depth==null?3:b.textMaterial.depth,12);pad+=(depth*2.5+(depth&&['neon-cyan','neon-pink','fire'].includes(b.textMaterial.id)?(4+depth)*3:0)+1)*size;}
 return Math.ceil(Math.min(pad,2000));
}
/* Measure rendered transforms first, then expand only the temporary export DOM. */
async function expandExportPages(tab,options={}){
 if(!options.outside)return null;
 return tab.evaluate(({outsideBackground,outsideColor,outsidePadding,scale})=>{
  const pages=[...document.querySelectorAll('.studio-page')],plans=pages.map(page=>{
   const box=page.getBoundingClientRect();let left=0,top=0,right=box.width,bottom=box.height;
   page.querySelectorAll('[data-studio-export-block]').forEach(node=>{
    const style=getComputedStyle(node);if(style.display==='none'||style.visibility==='hidden'||Number(style.opacity)===0)return;
    const matrix=new DOMMatrixReadOnly(style.transform==='none'?undefined:style.transform),stretch=Math.max(1,Math.abs(matrix.a)+Math.abs(matrix.c),Math.abs(matrix.b)+Math.abs(matrix.d)),pad=Number(node.dataset.studioExportPad||0)*stretch;
    const rectangles=[node.getBoundingClientRect()];if(style.overflow==='visible')node.querySelectorAll('.studio-text-material,.text-flow,svg').forEach(child=>rectangles.push(child.getBoundingClientRect()));
    rectangles.forEach(rect=>{left=Math.min(left,rect.left-box.left-pad);top=Math.min(top,rect.top-box.top-pad);right=Math.max(right,rect.right-box.left+pad);bottom=Math.max(bottom,rect.bottom-box.top+pad);});
   });
   left=Math.floor(left-outsidePadding);top=Math.floor(top-outsidePadding);right=Math.ceil(right+outsidePadding);bottom=Math.ceil(bottom+outsidePadding);
   return {width:right-left,height:bottom-top,offsetX:-left,offsetY:-top,originalWidth:box.width,originalHeight:box.height};
  });
  if(!plans.length||plans.some(p=>![p.width,p.height,p.offsetX,p.offsetY].every(Number.isFinite)||p.width<1||p.height<1||p.width*scale>8192||p.height*scale>8192)||plans.reduce((sum,p)=>sum+p.width*p.height*scale*scale,0)>100000000)throw Error('Expanded artwork exceeds the export limit. Move distant artwork closer, reduce padding, or use a smaller image scale.');
  pages.forEach((page,index)=>{
   const plan=plans[index],original=getComputedStyle(page).background,inner=document.createElement('div');
   inner.className='studio-export-original-page';inner.style.cssText='position:absolute;isolation:isolate;overflow:visible;left:'+plan.offsetX+'px;top:'+plan.offsetY+'px;width:'+plan.originalWidth+'px;height:'+plan.originalHeight+'px;background:'+original+';';
   while(page.firstChild)inner.appendChild(page.firstChild);page.appendChild(inner);
   page.style.width=plan.width+'px';page.style.height=plan.height+'px';page.style.flexShrink='0';page.style.overflow='hidden';page.style.margin='0';
   page.style.background=outsideBackground==='page'?original:outsideBackground==='custom'?outsideColor:'transparent';
  });const style=document.createElement('style');style.textContent='.studio-wrap{align-items:flex-start!important;width:max-content;padding:0!important;gap:0!important}';document.head.appendChild(style);return plans;
 },Object.assign({outsideBackground:'transparent',outsideColor:'#ffffff',outsidePadding:16,scale:1},options)).catch(error=>{if(String(error.message).includes('Expanded artwork exceeds the export limit'))error.status=400;throw error;});
}
module.exports={outsideOptions,paintPadding,expandExportPages};
