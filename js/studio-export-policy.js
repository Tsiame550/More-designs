/* Shared paint padding and conservative off-page detection for download choices. */
(/** Initialize the studio export policy module in its private scope. */ function(g){
 'use strict';
 /** Paint padding. Returns the result of Math.ceil. */
 function paintPadding(b){
  const num=/** Compute num. Returns the result of Math.max. */ (v,max=1000)=>Math.max(0,Math.min(max,Number(v)||0)),e=b.creativeEffects||{};
  let pad=num(b.strokeWidth,200)/2+num(b.textStrokeWidth,200)+num(b.textShadowBlur,200)*3+Math.max(Math.abs(Number(b.textShadowX)||0),Math.abs(Number(b.textShadowY)||0));
  pad+=num(b.shadowBlur,200)*3+Math.max(Math.abs(Number(b.shadowX)||0),Math.abs(Number(b.shadowY)||0))+num(e.blur,100)*3;
  if(e.shadow)pad+=num(e.softness,150)*3+Math.max(Math.abs(Number(e.x)||0),Math.abs(Number(e.y)||0));
  if(e.glow)pad+=num(e.glowSize,100)*3;
  if(b.textMaterial){const size=(Number(b.fontSize)||64)/80,depth=num(b.textMaterial.depth==null?3:b.textMaterial.depth,12);pad+=(depth*2.5+(depth&&['neon-cyan','neon-pink','fire'].includes(b.textMaterial.id)?(4+depth)*3:0)+1)*size;}
  return Math.ceil(Math.min(pad,2000));
 }
 /** Compute off page artwork. Returns found. */
 function offPageArtwork(doc,ids){const selected=new Set(ids||doc.pages.map(/** Select p.id. */ p=>p.id)),found=[];
  for(const page of doc.pages.filter(/** Check membership in selected. */ p=>selected.has(p.id))){const blocks=g.StudioData?g.StudioData.getEffectiveBlocks(page,doc):page.blocks||[];
   for(const b of blocks){if(b.layerHidden||b.opacity===0||['group','adjustment'].includes(b.type)||b.type==='image'&&!b.src||b.type==='shape'&&b.fill==='transparent'&&!b.gradientFill&&(!b.strokeWidth||b.stroke==='transparent')&&!b.text)continue;
    const w=Number(b.width)||0,h=Number(b.height)||0,x=Number(b.x)||0,y=Number(b.y)||0,angle=(Number(b.rotation)||0)*Math.PI/180,sx=Math.tan(Math.max(-60,Math.min(60,Number(b.skewX)||0))*Math.PI/180),sy=Math.tan(Math.max(-60,Math.min(60,Number(b.skewY)||0))*Math.PI/180),c=Math.cos(angle),s=Math.sin(angle),fx=b.flipX?-1:1,fy=b.flipY?-1:1,a=(c-s*sy)*fx,bb=(s+c*sy)*fx,cc=(c*sx-s)*fy,d=(s*sx+c)*fy,pad=paintPadding(b)*Math.max(1,Math.abs(a)+Math.abs(cc),Math.abs(bb)+Math.abs(d));
    const points=[[0,0],[w,0],[0,h],[w,h]].map(/** Build a result tuple. */ ([xx,yy])=>[x+w/2+a*(xx-w/2)+cc*(yy-h/2),y+h/2+bb*(xx-w/2)+d*(yy-h/2)]);
    if(points.some(/** Complete points.some. */ ([xx,yy])=>xx-pad<-.5||yy-pad<-.5||xx+pad>page.width+.5||yy+pad>page.height+.5))found.push({pageId:page.id,blockId:b.id});
   }
  }return found;
 }
 const api={paintPadding,offPageArtwork};g.StudioExportPolicy=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
