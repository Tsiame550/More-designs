/* Editable marketing compositions and coordinated campaign layouts. */
(/** Initialize the studio campaign module in its private scope. */ function(g){
 'use strict';
 const F=g.StudioFeatures||(typeof require==='function'?require('./studio-features'):null);
 const clone=/** Clone v. Returns the parsed JSON value. */ v=>JSON.parse(JSON.stringify(v));
 const formats={portrait:{label:'Portrait post',width:1080,height:1350},a4:{label:'Menu / A4',width:794,height:1123},poster:{label:'Poster · A3',width:1123,height:1587},square:{label:'Social post',width:1080,height:1080},story:{label:'Story',width:1080,height:1920},flyer:{label:'Flyer · A5',width:559,height:794},banner:{label:'Landscape',width:1920,height:1080}};
 /** Compute locked. Returns the value selected by the condition. */
 function locked(page,b){return g.StudioLayers?g.StudioLayers.layerState(page,b).locked:b.locked;}
 /** Compute siblings. Returns the result of page.blocks.filter.sort. */
 function siblings(page,b){return page.blocks.filter(/** Complete page.blocks.filter. */ item=>(item.parentId||null)===(b.parentId||null)).sort(/** Complete page.blocks.filter.sort. */ (a,b)=>(a.zIndex||0)-(b.zIndex||0));}
 /** Compute order. */
 function order(items){items.forEach(/** Update b.zIndex from items. */ (b,i)=>b.zIndex=i+1);}
 /** Compute behind text. Returns b. */
 function behindText(page,b,textId){const target=page.blocks.find(/** Match item.id to text id. */ item=>item.id===textId);if(!target||!F.textTypes.has(target.type)||locked(page,b)||locked(page,target)||(target.parentId||null)!==(b.parentId||null))throw new Error('Choose an unlocked text layer in the same group.');const items=siblings(page,b).filter(/** Exclude matching item and b. */ item=>item!==b);items.splice(items.indexOf(target),0,b);order(items);return b;}
 /** Compute breakout. Returns base. */
 function breakout(page,b,frameId,cloneBlock){
  const frame=page.blocks.find(/** Match item.id to frame id. */ item=>item.id===frameId);if(!frame||frame.type!=='shape'||!['rect','ellipse'].includes(frame.shapeKind)||locked(page,b)||locked(page,frame))throw new Error('Choose an unlocked rectangle or ellipse frame.');
  if(frame.shapeStyleId)throw new Error('Unlink the frame style before turning the frame into an outline.');
  if(b.rotation||frame.rotation||b.skewX||b.skewY||b.flipX||b.flipY)throw new Error('Reset photo/frame rotation, flip and skew before creating the breakout.');
  if((frame.parentId||null)!==(b.parentId||null))throw new Error('Photo and frame must be in the same group.');
  if(b.maskDisabled||(!b.layerMask&&!b.textMask))throw new Error('Select or mask the subject first so it can extend beyond the frame.');
  const base=cloneBlock(b),pts=frame.shapeKind==='ellipse'?Array.from({length:48},/** Complete Array.from; build a result tuple. */ (_,i)=>{const angle=i/48*Math.PI*2;return [(frame.x+frame.width/2+Math.cos(angle)*frame.width/2-b.x)/b.width,(frame.y+frame.height/2+Math.sin(angle)*frame.height/2-b.y)/b.height];}):[[frame.x,frame.y],[frame.x+frame.width,frame.y],[frame.x+frame.width,frame.y+frame.height],[frame.x,frame.y+frame.height]].map(/** Build a result tuple. */ ([x,y])=>[(x-b.x)/b.width,(y-b.y)/b.height]);
  if(frame.x+frame.width<b.x||frame.y+frame.height<b.y||frame.x>b.x+b.width||frame.y>b.y+b.height)throw new Error('Move the frame so it overlaps the photo.');
  Object.assign(base,{x:b.x,y:b.y,rotation:b.rotation,parentId:b.parentId,layerName:'Framed photo',textMask:null,imageMask:'',maskDisabled:false,creativeEffects:{},layerMask:{width:b.width,height:b.height,baseHidden:true,strokes:[{polygon:true,reveal:true,points:pts}],revision:1}});
  frame.stroke=frame.stroke&&frame.stroke!=='transparent'?frame.stroke:(frame.fill&&frame.fill!=='transparent'?frame.fill:'#ffffff');frame.strokeWidth=Math.max(2,frame.strokeWidth||0);frame.fill='transparent';frame.gradientFill=null;
  b.layerName=b.layerName||'Foreground subject';b.imageMask='';
  const items=siblings(page,b).filter(/** Exclude matching item and b. */ item=>item!==b);items.splice(items.indexOf(frame),0,base);items.push(b);order(items);page.blocks.push(base);return base;
 }
 /** Compute product shadow. Returns b. */
 function productShadow(b){b.creativeEffects=Object.assign({},b.creativeEffects,{shadow:true,x:0,y:18,softness:22,color:'#00000055'});return b;}
 /** Compute weave. Returns front. */
 function weave(page,b,textId,cloneBlock){
  const text=page.blocks.find(/** Match item.id to text id. */ item=>item.id===textId);
  if(!page.blocks.includes(b)||b.type!=='image'||!b.src||!text||!F.textTypes.has(text.type)||locked(page,b)||locked(page,text)||(text.parentId||null)!==(b.parentId||null))throw new Error('Choose an unlocked photo and text layer in the same group.');
  if(![b.x,b.y,b.width,b.height,text.x,text.y,text.width,text.height].every(Number.isFinite)||b.x+b.width<=text.x||text.x+text.width<=b.x||b.y+b.height<=text.y||text.y+text.height<=b.y)throw new Error('Move the photo and text so they overlap first.');
  const front=cloneBlock(b);
  Object.assign(front,{x:b.x,y:b.y,parentId:b.parentId,layerName:'Overlap foreground · reveal with mask',campaignRole:null,textMask:null,maskDisabled:false,layerMask:{coordinateSpace:'layout',width:b.width,height:b.height,baseHidden:true,strokes:[],feather:0,revision:1}});
  const items=siblings(page,b).filter(/** Exclude matching item and b. */ item=>item!==b),index=items.indexOf(text);items.splice(index,0,b);items.splice(index+2,0,front);order(items);
  page.blocks.push(front);return front;
 }
 /** Compute illustration. */
 function illustration(family){
  const body=family==='product'?'<ellipse cx="200" cy="578" rx="110" ry="12" fill="#1f2019" opacity=".15"/><rect x="152" y="48" width="96" height="65" rx="13" fill="#443d2e"/><rect x="105" y="106" width="190" height="466" rx="48" fill="#f2bf68"/><rect x="116" y="120" width="22" height="420" rx="11" fill="#fff6d3" opacity=".25"/><text x="200" y="270" text-anchor="middle" font-family="Georgia,serif" font-size="48" fill="#332d22">FORM</text><path d="M150 320Q200 280 250 320Q200 365 150 320" fill="#7e853e"/><text x="200" y="400" text-anchor="middle" font-family="Arial" font-size="18" fill="#332d22">DAILY RITUAL</text><text x="200" y="439" text-anchor="middle" font-family="Arial" font-size="14" fill="#332d22">BOTANICAL BODY CARE</text>':family==='event'?'<circle cx="200" cy="220" r="130" fill="#eea85f"/><path d="M120 560L155 330L245 330L285 560" fill="#e9e1d1"/><circle cx="200" cy="245" r="65" fill="#27254e"/><path d="M165 302L65 145M235 302L335 145" stroke="#e9e1d1" stroke-width="32" stroke-linecap="round"/><circle cx="200" cy="245" r="18" fill="#eea85f"/>':'<rect x="72" y="90" width="256" height="440" rx="30" fill="#f8f3e7"/><circle cx="200" cy="220" r="70" fill="#f1bfa1"/><path d="M110 440Q200 270 290 440" fill="#70887d"/><path d="M100 470H300" stroke="#254637" stroke-width="3"/>';
  return 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="620" viewBox="0 0 400 620">'+body+'</svg>');
 }
 /** Create family. Returns an object containing product, version, format, designType, onboardingComplete, pages. */
 function createFamily(id,format='square'){
  const family=id==='event-campaign'?'event':id==='service-campaign'?'service':'product',f=formats[format]||formats.square,w=f.width,h=f.height,landscape=w/h>1.4,tall=h/w>1.5,unit=w/1080;
  const theme=family==='product'?{bg:'#f0e7d8',ink:'#28372d',accent:'#c99c55',title:'Good things.\nEvery day.',sub:'A daily ritual, thoughtfully made.',cta:'EXPLORE THE COLLECTION',brand:'FORM / EVERYDAY ESSENTIALS'}:family==='event'?{bg:'#24254c',ink:'#fff3dc',accent:'#edac67',title:'Make room\nfor good times.',sub:'Friday 18 July · 7pm\nThe Assembly Hall',cta:'BOOK YOUR PLACE',brand:'AFTER HOURS / LIVE SESSIONS'}:{bg:'#e9efe9',ink:'#244738',accent:'#b1c5a2',title:'A little care.\nA lasting feeling.',sub:'Thoughtful services. Personal attention.\nFind the experience that fits you.',cta:'DISCOVER OUR SERVICES',brand:'STILL / TIME FOR YOURSELF'};
  let seq=0;const page={id:'campaign-'+Date.now().toString(36),name:f.label,width:w,height:h,background:theme.bg,margin:w*.07,campaignFamily:id,campaignFormat:format,blocks:[]};
  /** Add role and type and props. Returns b. */
  function add(role,type,props){const b=Object.assign({id:'campaign-block-'+(++seq),type,campaignRole:role,x:0,y:0,width:100,height:100,rotation:0,opacity:1,zIndex:seq,fontFamily:'Arial, sans-serif',fontWeight:400,lineHeight:1.12,color:theme.ink,fill:'transparent',parentId:null},props);if(b.fontSize)b.layoutBaseFont=b.fontSize;page.blocks.push(b);return b;}
  const tx=w*.075,contentW=landscape?w*.49:w*.85,hero=landscape?{x:w*.59,y:h*.12,width:w*.32,height:h*.8}:tall?{x:w*.23,y:h*.36,width:w*.55,height:h*.44}:{x:w*.57,y:h*.22,width:w*.37,height:h*.62};
  add('accent','shape',{shapeKind:'ellipse',x:hero.x-hero.width*.1,y:hero.y+hero.height*.12,width:hero.width*1.2,height:hero.height*.76,fill:theme.accent,opacity:.35});
  add('brand','headline',{text:theme.brand,x:tx,y:h*.06,width:w*.85,height:h*.045,fontSize:landscape?22*unit:20*unit,fontWeight:700,letterSpacing:2*unit});
  add('headline','headline',{text:theme.title,x:tx,y:landscape?h*.21:tall?h*.145:h*.22,width:landscape?contentW:tall?w*.85:w*.49,height:landscape?h*.3:tall?h*.15:h*.27,fontFamily:family==='product'?'Georgia, serif':'Arial, sans-serif',fontWeight:family==='product'?400:700,fontSize:(landscape?(family==='service'?60:family==='event'?70:78):tall?112:family==='service'?64:family==='event'?72:91)*unit});
  add('hero','image',Object.assign({src:illustration(family),objectFit:'contain',fill:'transparent',sourceWidth:400,sourceHeight:620,sourceVector:true,layerName:'Campaign illustration · replace with your photo',creativeEffects:{shadow:true,x:0,y:12*unit,softness:18*unit,color:'#00000022'}},hero));
  add('description','body',{text:theme.sub,x:tx,y:landscape?h*.57:tall?h*.815:h*.65,width:landscape?contentW:tall?w*.85:w*.47,height:landscape?h*.12:tall?h*.065:h*.12,fontSize:(landscape?25:tall?32:26)*unit,lineHeight:1.35});
  add('price','headline',{text:'',x:tx,y:landscape?h*.7:tall?h*.885:h*.78,width:contentW,height:h*.035,fontSize:(tall?30:28)*unit,fontWeight:700});
  const ctaY=landscape?h*.78:tall?h*.92:h*.88,ctaW=landscape?w*.38:tall?w*.85:w*.85;
  add('cta-background','shape',{shapeKind:'rect',x:tx,y:ctaY,width:ctaW,height:h*.058,fill:theme.ink,borderRadius:4*unit});
  add('cta','headline',{text:theme.cta+'  →',x:tx+20*unit,y:ctaY+h*.012,width:ctaW-40*unit,height:h*.04,fontSize:(landscape?19:tall?25:22)*unit,color:theme.bg,fontWeight:700,letterSpacing:1.5*unit});
  return {product:'studio',version:1,format,designType:'Campaigns',onboardingComplete:true,pages:[page],masters:[],textStyles:[],brand:{name:theme.brand.split(' / ')[0],color:theme.ink,font:'Arial, sans-serif'}};
 }
 /** Compute variant. Returns next. */
 function variant(page,format){
  const f=formats[format];if(!f)throw new Error('Unknown campaign format.');
  if(!page.campaignFamily)return F.adaptPage(page,f.width,f.height,'fit');
  const next=createFamily(page.campaignFamily,format).pages[0];next.background=page.background;
  next.blocks.forEach(/** Update geometry.fontSize from next.blocks. */ fresh=>{const old=page.blocks.find(/** Match b.campaign role to fresh.campaign role. */ b=>b.campaignRole===fresh.campaignRole);if(!old)return;const geometry={x:fresh.x,y:fresh.y,width:fresh.width,height:fresh.height,zIndex:fresh.zIndex,id:fresh.id,layoutBaseFont:fresh.layoutBaseFont};if(fresh.fontSize)geometry.fontSize=fresh.fontSize*(old.fontSize/(old.layoutBaseFont||old.fontSize));Object.assign(fresh,clone(old),geometry);if(geometry.fontSize!==undefined&&geometry.fontSize!==old.fontSize){delete fresh.typographyStyleId;delete fresh.textStyleId;}});
  // Keep additional user artwork, fitted proportionally, instead of discarding it.
  const nativeRoles=new Set(next.blocks.map(/** Select b.campaign role. */ b=>b.campaignRole));const extras=F.adaptPage(page,f.width,f.height,'fit').blocks.filter(/** Exclude b.campaign role or exclude native roles.has. */ b=>!b.campaignRole||!nativeRoles.has(b.campaignRole));extras.forEach(/** Update b.zIndex from extras. */ (b,i)=>{b.zIndex=next.blocks.length+i+1;next.blocks.push(b);});return next;
 }
 const api={formats,behindText,breakout,weave,productShadow,createFamily,variant};g.StudioCampaign=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
