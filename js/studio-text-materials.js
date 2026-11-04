/* Editable, deterministic text materials shared by editor and exports. */
(/** Initialize the studio text materials module in its private scope. */ function(g){
 'use strict';
 const clamp=/** Clamp v and a and b and f. Returns the value selected by the condition. */ (v,a,b,f)=>Number.isFinite(Number(v))?Math.max(a,Math.min(b,Number(v))):f;
 const hex=/** Compute hex. Returns the value selected by the condition. */ (v,f)=>/^#[a-f0-9]{6}$/i.test(v||'')?v:f;
 const esc=/** Escape text before inserting it into generated markup. Returns the transformed text. */ v=>String(v).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
 const groups=[
 ['Metals',[
  ['chrome','Chrome','metal','#aebdca','#ffffff','#252d38'],['gold','Gold','metal','#d6a63d','#fff2b0','#69430e'],['silver','Brushed silver','grain','#bbc5cd','#ffffff','#697883'],['copper','Copper','metal','#c57650','#ffe1b8','#61342e'],['bronze','Bronze','metal','#9c7741','#e9c990','#3e3027']]],
 ['Glass & crystal',[
  ['glass','Clear glass','glass','#a8dce8','#ffffff','#446278'],['frosted','Frosted glass','grain','#b9d9e8','#f7ffff','#7797b5'],['ice','Ice','cracks','#9bdcf4','#ffffff','#336aa0'],['crystal','Crystal','facet','#c1a9eb','#ffffff','#61529e'],['opal','Opal','iridescent','#c9ebd8','#ffe7ff','#80a8c5']]],
 ['Light & energy',[
  ['neon-cyan','Cyan neon','light','#36eaff','#e3ffff','#0c657e'],['neon-pink','Pink neon','light','#ff5caf','#ffe6ff','#8d2468'],['fire','Flame','flame','#ff9e25','#fff4a2','#b7280d'],['electric','Electric','cracks','#85aaff','#f1f8ff','#3336a1'],['plasma','Plasma','iridescent','#bb67f0','#ffe0ff','#352c9a']]],
 ['Nature',[
  ['wood','Wood grain','wood','#b8854d','#ebca93','#634125'],['bark','Bark','wood','#76533c','#b9956b','#352d23'],['moss','Moss','grain','#638238','#b5c67d','#253c29'],['leaves','Leaf canopy','leaf','#4b975e','#b4d68d','#194d39'],['fur','Fur','fur','#b99c7c','#f5e2bf','#66513f']]],
 ['Fabric',[
  ['velvet','Velvet','fiber','#904075','#e4a4ce','#3d153d'],['denim','Denim','weave','#45719e','#a3bdd8','#203b62'],['leather','Leather','grain','#885742','#c99b78','#3c281f'],['knit','Cable knit','knit','#be9d82','#f5dfc1','#775d4b'],['wool','Wool','fur','#bbb6ab','#f7f2de','#74716b']]],
 ['Liquids',[
  ['water','Water','ripple','#4ca4d7','#d6f9ff','#1e5185'],['mercury','Liquid mercury','ripple','#b4c4d2','#ffffff','#34455c'],['oil','Oil slick','iridescent','#558da3','#efb1e2','#293c61'],['gel','Glossy gel','glass','#e176a4','#ffe2ef','#972c65'],['lava','Lava','cracks','#e95a24','#ffc461','#3f1715']]],
 ['Stone & clay',[
  ['marble','Marble','marble','#e1dbd2','#fffdf3','#857e77'],['granite','Granite','grain','#90938c','#d9d8cc','#41453e'],['concrete','Concrete','grain','#a6aaa6','#e1e2da','#666c68'],['slate','Slate','wood','#596c75','#a0b2b9','#28363d'],['ceramic','Glazed ceramic','glass','#6da6a4','#e6faf0','#35595c']]],
 ['Sweet shop',[
  ['chocolate','Chocolate','glass','#7a432a','#d6a479','#341f19'],['honey','Honey','ripple','#d99b28','#fff0a4','#80501a'],['candy','Candy cane','stripe','#e86673','#fff6ec','#b82b49'],['sugar','Sugar crystals','facet','#efc4d5','#ffffff','#c48da7'],['jelly','Jelly','glass','#9c5acb','#f0caff','#562a82']]],
 ['Print & craft',[
  ['ink','Ink wash','marble','#536d86','#a6beca','#233e52'],['paper','Cut paper','fiber','#deb194','#fff0d8','#af785c'],['foil','Holographic foil','iridescent','#87cbd1','#f4d5ff','#7a8ccc'],['halftone','Halftone','dots','#e69147','#ffdda4','#9c4b2e'],['letterpress','Letterpress','grain','#6c7884','#c1c8ce','#344451']]],
 ['Playful',[
  ['bubble','Bubblegum','glass','#ed91c0','#ffe7f4','#b44a85'],['balloon','Balloon','glass','#f0af4f','#fff0bd','#b56a29'],['rubber','Rubber','grain','#40545e','#8597a2','#1c2c34'],['pixel','Pixel blocks','pixel','#66af98','#d2e7aa','#2c706d'],['confetti','Confetti','confetti','#e3749e','#f3d980','#557cb5']]]
 ];
 const presets=groups.flatMap(/** Complete groups.flatMap; transform the collection into result values. */ ([category,rows])=>rows.map(/** Build a result with id, label, category, texture, base, light. */ ([id,label,texture,base,light,dark])=>({id,label,category,texture,base,light,dark})));
 const lookup=new Map(presets.map(/** Build a result tuple. */ p=>[p.id,p]));
 /** Compute settings. Returns the value selected by the condition. */
 function settings(block){const e=block.textMaterial,p=lookup.get(e?.id);return p?{p,color:hex(e.color,p.base),scale:clamp(e.scale,24,500,140),depth:clamp(e.depth,0,12,3),intensity:clamp(e.intensity,0,100,65)}:null;}
 /** Compute texture. */
 function texture(s){
  const {p,color}=s,l=p.light,d=p.dark;let art='';
  const path=/** Compute path. */ (dta,ink,width=1,opacity=.5)=>'<path d="'+dta+'" fill="none" stroke="'+ink+'" stroke-width="'+width+'" opacity="'+opacity+'"/>';
  switch(p.texture){
   case 'metal':art='<linearGradient id="g" x2="0" y2="1"><stop stop-color="'+d+'"/><stop offset=".25" stop-color="'+l+'"/><stop offset=".44" stop-color="'+color+'"/><stop offset=".5" stop-color="'+d+'"/><stop offset=".61" stop-color="'+l+'"/><stop offset="1" stop-color="'+color+'"/></linearGradient><rect width="128" height="128" fill="url(#g)"/>';break;
   case 'glass':art=path('M-20 80L80 -20M0 128L128 0M75 150L150 75',l,13,.55)+path('M0 110L110 0',l,2,.9);break;
   case 'fur':case 'fiber':for(let i=0;i<120;i++){const x=(i*37)%145-8,y=(i*61)%144-8;art+=path('M'+x+' '+y+'q-9 10 2 23q8 10 2 19',i%3?l:d,p.texture==='fur'?1.5:.7,.45);}break;
   case 'weave':for(let i=-128;i<256;i+=5)art+=path('M'+i+' 0l128 128',l,1,.65)+path('M'+i+' 0l-128 128',d,2,.45);break;
   case 'knit':for(let y=-12;y<144;y+=18)for(let x=-8;x<144;x+=16)art+=path('M'+x+' '+y+'q18 9 8 18q-18-9-8-18',l,3,.7)+path('M'+(x+1)+' '+y+'l7 18',d,1,.5);break;
   case 'wood':for(let i=-10;i<150;i+=7)art+=path('M0 '+i+'Q32 '+(i-16)+' 64 '+i+'T128 '+i,i%2?l:d,2,.45);break;
   case 'marble':case 'cracks':for(let i=0;i<8;i++)art+=path('M'+(i*24-30)+' -10l18 32-9 21 30 18-17 35 23 42',i%2?l:d,p.texture==='marble'?2:1.5,.7);break;
   case 'ripple':for(let i=0;i<140;i+=12)art+=path('M-20 '+i+'Q20 '+(i-24)+' 64 '+i+'T150 '+i,l,4,.55)+path('M-20 '+(i+5)+'Q20 '+(i-19)+' 64 '+(i+5)+'T150 '+(i+5),d,1,.5);break;
   case 'leaf':for(let i=0;i<24;i++){const x=(i*37)%128,y=(i*59)%128;art+='<ellipse cx="'+x+'" cy="'+y+'" rx="7" ry="16" transform="rotate('+(i*41)+' '+x+' '+y+')" fill="'+(i%2?l:d)+'" opacity=".5"/>'; }break;
   case 'stripe':for(let i=-128;i<256;i+=32)art+=path('M'+i+' 0l128 128',l,16,.95);break;
   case 'dots':for(let y=0;y<128;y+=12)for(let x=0;x<128;x+=12)art+='<circle cx="'+x+'" cy="'+y+'" r="3" fill="'+d+'" opacity=".7"/>';break;
   case 'pixel':case 'confetti':case 'facet':for(let i=0;i<56;i++){const x=(i*31)%128,y=(i*53)%128;art+='<'+(p.texture==='facet'?'path d="M'+x+' '+y+'l14 -8 7 21z"':'rect x="'+x+'" y="'+y+'" width="'+(p.texture==='confetti'?4:10)+'" height="12" transform="rotate('+(p.texture==='confetti'?i*17:0)+' '+x+' '+y+')"')+' fill="'+(i%2?l:d)+'" opacity=".65"/>'; }break;
   case 'iridescent':art='<linearGradient id="g" x2="1" y2="1"><stop stop-color="'+color+'"/><stop offset=".25" stop-color="#eed2ff"/><stop offset=".5" stop-color="#b2f1df"/><stop offset=".75" stop-color="#fff0bc"/><stop offset="1" stop-color="'+d+'"/></linearGradient><rect width="128" height="128" fill="url(#g)"/>';break;
   case 'flame':for(let i=-10;i<150;i+=17)art+='<path d="M'+i+' 128q-25-40 3-85q-5 35 14 45q12 25 1 40z" fill="'+(i%2?l:color)+'" opacity=".8"/>';break;
   case 'light':art=path('M0 32H128M0 96H128',l,1,.6);break;
   default:art='<filter id="n"><feTurbulence baseFrequency=".42" numOctaves="3" seed="8"/><feColorMatrix type="saturate" values="0"/></filter><rect width="128" height="128" filter="url(#n)" opacity=".55"/>';
  }
  return 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">'+art+'</svg>').replace(/'/g,'%27');
 }
 /** Compute css. */
 function css(block){const s=settings(block);if(!s)return '';const {p,color,depth,intensity,scale}=s,size=clamp(block.fontSize,4,500,64),unit=size/80,shadows=[];
  if(depth){shadows.push('drop-shadow(0 '+(depth*unit)+'px '+(depth*.5*unit)+'px '+p.dark+')');if(p.texture==='light'||p.texture==='flame')shadows.push('drop-shadow(0 0 '+((4+depth)*unit)+'px '+color+')');}
  const matte=['Nature','Fabric','Stone & clay','Print & craft'].includes(p.category)&&p.id!=='foil',gradient=matte?'linear-gradient(135deg,'+color+' 0%,'+color+' 65%,'+p.dark+' 100%)':'linear-gradient(165deg,'+p.light+' 0%,'+color+' 36%,'+p.dark+' 72%,'+p.light+' 100%)';
  return 'display:block;color:transparent;-webkit-text-fill-color:transparent;background-color:'+color+';background-image:url("'+texture(s)+'"),'+gradient+';background-size:'+scale+'px '+scale+'px,100% 100%;background-repeat:repeat,no-repeat;background-blend-mode:'+(['metal','iridescent','fur','knit','weave','wood','marble','leaf'].includes(p.texture)?'normal':'soft-light')+';background-clip:text;-webkit-background-clip:text;-webkit-text-stroke:'+((p.category==='Glass & crystal'?.65:.15)*unit)+'px '+p.light+';filter:contrast('+(0.8+intensity/150)+') '+shadows.join(' ')+';';
 }
 /** Wrap b and html. Returns the value selected by the condition. */
 function wrap(b,html){return settings(b)?'<div class="studio-text-material" data-material="'+b.textMaterial.id+'" style="'+esc(css(b))+'">'+html+'</div>':html;}
 const api={presets,groups:groups.map(/** Reuse name. */ ([name])=>name),settings,css,wrap};g.StudioTextMaterials=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
