/* Photo-art compositions. Imported as drafts only through the secured admin API. */
'use strict';
const BASE='/template-assets/studio-art/';
/** Compute design. Returns an object containing doc, page, text, shape, photo. */
function design(slug,name,category,width,height,bg,purpose){
 let seq=0;const page={id:slug+'-page',name,width,height,background:bg,margin:60,blocks:[]},doc={product:'studio',version:1,format:'portrait',designType:category,marketingPurpose:purpose,pages:[page],masters:[],textStyles:[],brand:{},customFonts:[{id:'art-display',family:'StudioArtDisplay',label:'Studio Art Display',stack:'"StudioArtDisplay", sans-serif',dataUrl:BASE+'display.ttf'}],artDirection:{collection:'Photo Art / Volume 01',sourceImagery:'Generated photographic assets; typography, masks and composition remain editable.'}};
 /** Add type and props. Returns b. */
 function add(type,props){const b=Object.assign({id:slug+'-'+(++seq),type,x:0,y:0,width:100,height:100,zIndex:seq,rotation:0,opacity:1,fill:'transparent',fontFamily:'Arial, sans-serif',fontWeight:400,fontSize:24,lineHeight:1.2,color:'#171715'},props);page.blocks.push(b);return b;}
 const text=/** Compute text. Returns the result of add. */ (value,x,y,w,h,size,extra)=>add('headline',Object.assign({text:value,x,y,width:w,height:h,fontSize:size,templateSlot:'text-'+(seq+1)},extra));
 const shape=/** Compute shape. Returns the result of add. */ (kind,x,y,w,h,fill,extra)=>add('shape',Object.assign({shapeKind:kind,x,y,width:w,height:h,fill,stroke:'transparent',strokeWidth:0},extra));
 const photo=/** Compute photo. Returns the result of add. */ (file,x,y,w,h,extra)=>add('image',Object.assign({src:BASE+file+'.png',x,y,width:w,height:h,objectFit:'contain',sourceWidth:1024,sourceHeight:1536,templateSlot:'hero',layerName:'Photographic subject',assetCredit:{name:name+' photographic asset',provider:'More Studio · generated photographic asset',meta:{generation:'AI-generated source imagery',sourceUrl:'',collection:'Photo Art / Volume 01'}}},extra));
 return {doc,page,text,shape,photo};
}
/** Compute dance. Returns doc. */
function dance(){const {doc,text,shape,photo}=design('kinetic-flow','Kinetic / Flow','Posters',1080,1620,'#ffe846','event');
 text('KINETIC / MOVEMENT SERIES',64,65,900,55,22,{letterSpacing:4,fontWeight:700,campaignRole:'brand'});
 shape('ellipse',490,1470,300,25,'#111111',{opacity:.23,creativeEffects:{blur:13},layerName:'Soft floor shadow'});
 photo('dancer',-15,80,1100,1480,{layerName:'Dancer · behind typography',campaignRole:'hero'});
 text('F\nL\nO\nW',340,230,450,1120,295,{fontFamily:'"StudioArtDisplay", sans-serif',fontWeight:700,lineHeight:.86,align:'center',layerName:'Vertical headline',campaignRole:'headline'});
 photo('dancer',-15,80,1100,1480,{layerName:'Dancer · foreground intersections',campaignRole:'hero',layerMask:{coordinateSpace:'layout',width:1100,height:1480,baseHidden:true,revision:1,strokes:[{polygon:true,reveal:true,points:[[0,.26],[1,.26],[1,.40],[0,.40]]},{polygon:true,reveal:true,points:[[0,.44],[.85,.44],[.85,.58],[0,.58]]}]}});
 text('MOVE BEYOND THE ORDINARY',65,1460,490,65,25,{fontWeight:700,campaignRole:'description'});
 text('18 JUL / THE MOVEMENT HALL',65,1540,750,45,20,{letterSpacing:2,campaignRole:'cta'});text('01',920,1515,100,70,40,{fontFamily:'Georgia, serif',align:'right'});return doc;}
/** Compute portrait. Returns doc. */
function portrait(){const {doc,text,shape,photo}=design('afterlight-portrait','Afterlight / New voices','Events',1080,1350,'#2d3032','event');
 photo('portrait',-180,-50,1260,1580,{templateSlot:'hero',layerName:'Soft atmospheric portrait',campaignRole:'hero',opacity:.26,brightness:65,blur:28});
 text('AFTERLIGHT / NEW VOICES',65,65,900,50,20,{letterSpacing:4,color:'#f7f2e9',fontWeight:700,campaignRole:'brand'});
 shape('rect',575,125,330,1015,'#111111',{layerName:'Portrait frame background'});
 photo('portrait',355,140,700,1050,{layerName:'Portrait · framed',campaignRole:'hero',layerMask:{coordinateSpace:'layout',width:700,height:1050,baseHidden:true,revision:1,strokes:[{polygon:true,reveal:true,points:[[.314,0],[.786,0],[.786,.953],[.314,.953]]}]}});
 shape('rect',575,125,330,1015,'transparent',{stroke:'#f6f2e9',strokeWidth:3,layerName:'Fine frame border'});
 photo('portrait',355,140,700,1050,{layerName:'Portrait · beyond frame',campaignRole:'hero',layerMask:{coordinateSpace:'layout',width:700,height:1050,baseHidden:true,revision:1,strokes:[{polygon:true,reveal:true,points:[[.786,0],[1,0],[1,1],[.786,1]]}]}});
 text('AMARA\nSOUND',65,400,475,225,88,{fontFamily:'"StudioArtDisplay", sans-serif',fontWeight:700,lineHeight:1.02,color:'#fff8ed',campaignRole:'headline'});
 text('NEW VOICE. NO BOUNDARIES.',68,665,430,50,21,{fontWeight:700,color:'#d8bb6c'});
 text('An intimate night of future soul,\nslow grooves and stories that stay\nwith you long after the lights fade.',68,745,425,220,27,{lineHeight:1.5,color:'#d8dcdb',campaignRole:'description'});
 text('LIVE / FRIDAY 18 JULY',68,1115,440,75,27,{color:'#f7f2e9',fontWeight:700,campaignRole:'price'});shape('rect',68,1230,300,3,'#d8bb6c');text('RESERVE YOUR PLACE  →',68,1250,650,45,20,{color:'#d8bb6c',letterSpacing:2,campaignRole:'cta'});return doc;}
/** Compute bag. Returns doc. */
function bag(){const {doc,text,shape,photo}=design('arc-essentials','Arc / Everyday essentials','Retail',1080,1350,'#f5f2ec','product');
 shape('rect',60,65,960,340,'#792d31',{borderRadius:30,layerName:'Oxblood brand panel',campaignRole:'cta-background'});
 text('MADE FOR\nEVERY DAY.',95,110,800,205,86,{fontFamily:'Georgia, serif',fontWeight:400,lineHeight:1.05,color:'#fff7e9',campaignRole:'headline'});
 text('ARC / LEATHER GOODS',98,345,750,42,20,{letterSpacing:4,color:'#ead9ce',campaignRole:'brand'});
 shape('ellipse',290,1190,520,48,'#24241f',{opacity:.23,creativeEffects:{blur:19},layerName:'Contact shadow'});
 photo('handbag',20,230,1040,1060,{layerName:'Leather handbag · over brand panel',campaignRole:'hero'});
 text('Soft-grain leather',80,500,325,55,29,{fontWeight:700,campaignRole:'description'});text('Structured. Effortless.',80,560,330,52,23,{color:'#646660'});
 shape('path',95,625,220,100,'none',{pathData:'M0 0 C80 70 130 -20 215 70 M200 50 L215 70 L190 72',stroke:'#7f8179',strokeWidth:2,layerName:'Product detail callout'});
 text('2',860,490,150,130,108,{fontFamily:'Georgia, serif',fontWeight:700});text('ways\nto wear',860,630,155,120,27,{lineHeight:1.2});
 text('THE ARC COLLECTION',75,1265,750,50,22,{letterSpacing:3,fontWeight:700,campaignRole:'cta'});text('$149',845,1250,170,65,40,{fontFamily:'Georgia, serif',align:'right',campaignRole:'price'});return doc;}
/** Compute skincare. Returns doc. */
function skincare(){const {doc,text,shape,photo}=design('sol-golden-hour','Sol / Golden hour','Retail',1080,1350,'#673d1c','product');
 shape('rect',0,0,1080,1350,'#7b481f',{gradientFill:{from:'#dba951',to:'#3c210e',angle:150},layerName:'Golden atmosphere'});
 text('GLOW',40,95,1000,330,265,{fontFamily:'"StudioArtDisplay", sans-serif',fontWeight:700,letterSpacing:8,color:'#fff2c6',opacity:.2,layerName:'Oversized background typography'});
 shape('ellipse',290,260,540,750,'#ffd85a',{opacity:.27,creativeEffects:{blur:90},layerName:'Warm product halo'});shape('ellipse',310,1060,500,50,'#1e160d',{opacity:.5,creativeEffects:{blur:24},layerName:'Grounding shadow'});
 text('SOL / BODY RITUALS',70,62,900,45,22,{letterSpacing:4,color:'#fff5d8',fontWeight:700,campaignRole:'brand'});
 photo('skincare',120,145,840,960,{layerName:'Amber skincare & mango still life',campaignRole:'hero'});
 text('Instant\nradiance.',65,670,225,120,34,{color:'#fff5dc',lineHeight:1.15,campaignRole:'price'});text('300 ml',815,670,220,65,40,{color:'#fff0ce',letterSpacing:3});shape('rect',815,740,170,2,'#edc06c');
 text('Your daily golden hour.',70,1150,940,95,65,{fontFamily:'Georgia, serif',color:'#fff7e3',align:'center',campaignRole:'headline'});
 text('A little softness. A brighter kind of everyday.',70,1250,940,55,28,{color:'#f0ddbd',align:'center',campaignRole:'description'});return doc;}
const definitions=[dance(),portrait(),bag(),skincare()];definitions[0].format='custom';
module.exports=definitions.map(/** Build a result with slug, name, description, category, format, theme. */ (document,i)=>({slug:document.pages[0].id.replace(/-page$/,''),name:document.pages[0].name,description:['Photography woven through bold typography. Editable foreground masks, oversized letters and a soft floor shadow.','A cinematic portrait that escapes a fine frame. Editable atmosphere, cutout layers and artist copy.','A premium accessories promotion with tactile product photography, callouts and layered strap placement.','An amber beauty campaign with photographic mango still life, warm lighting and oversized background type.'][i],category:document.designType,format:document.format,theme:'classic',publication_mode:'design',preview_url:BASE+['kinetic-flow','afterlight-portrait','arc-essentials','sol-golden-hour'][i]+'-preview.png',pages:document.pages.map(/** Build a result with name. */ p=>({name:p.name})),featured:true,sort_order:i,content:{document,images:{hero:{src:BASE+['dancer','portrait','handbag','skincare'][i]+'.png',credit:'More Studio · generated photographic source asset'}},text:{}}}));
module.exports=module.exports.concat(require('./studio-showcase-pack'));
module.exports=module.exports.concat(require('./studio-mask-pack'));
module.exports=module.exports.concat(require('./studio-signature-pack'));
