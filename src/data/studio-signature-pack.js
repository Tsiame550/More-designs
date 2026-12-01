/* Signature campaigns: generated photography plus native, editable artwork. */
'use strict';
const {composition,DISPLAY}=require('./studio-art-builder');
const mask=/** Compute mask. Returns a merged object. */ (w,h,props={})=>Object.assign({coordinateSpace:'layout',width:w,height:h,baseHidden:false,strokes:[],feather:0,density:1,revision:1},props);
const revealBand=/** Compute reveal band. Returns an object containing polygon, reveal, points. */ (top,bottom)=>({polygon:true,reveal:true,points:[[0,top],[1,top],[1,bottom],[0,bottom]]});
/** Compute rouge. Returns the result of c.finish. */
function rouge(){
 const c=composition('rouge-silk-after-dark','Rouge / Silk after dark','Retail','product'),{text,shape,photo}=c;
 c.page('Fragrance / Silk after dark',1080,1350,'#eedbd5');
 shape('rect',0,0,1080,1350,'#eedbd5',{gradientFill:{from:'#f7e9df',to:'#cda19b',angle:125},layerName:'Rose studio / editable gradient'});
 text('MAISON / ROUGE',60,48,750,50,23,{letterSpacing:5,fontWeight:700,color:'#591d2b',campaignRole:'brand'});
 text('EAU DE PARFUM',730,55,290,45,18,{align:'right',letterSpacing:3,color:'#591d2b'});
 shape('rect',60,137,960,2,'#a16f72');
 text('An unforgettable kind of close.',60,178,960,55,33,{fontFamily:'Georgia, serif',color:'#591d2b',align:'center',campaignRole:'description'});
 shape('ellipse',225,395,670,670,'transparent',{stroke:'#a77879',strokeWidth:1.5,layerName:'Fragrance halo / fine vector ring'});
 shape('ellipse',300,1173,520,38,'#652533',{opacity:.2,creativeEffects:{blur:22},layerName:'Glass / soft contact shadow'});
 photo('perfume',135,290,825,940,{layerName:'Ruby glass and silk / behind masthead'});
 text('ROUGE',36,280,1010,240,174,{fontFamily:'Georgia, serif',letterSpacing:5,color:'#652332',lineHeight:1,campaignRole:'headline'});
 photo('perfume',135,290,825,940,{layerName:'Silver cap and silk / foreground intersections',layerMask:mask(825,940,{baseHidden:true,feather:.8,strokes:[revealBand(.015,.255)]})});
 text('R / 01',320,823,350,90,61,{fontFamily:'Georgia, serif',color:'#f3d6c5',align:'center',layerName:'Editable bottle label / monogram'});
 text('CHERRY.\nVELVET.\nAFTER DARK.',64,925,255,140,25,{color:'#652332',letterSpacing:2,lineHeight:1.5});
 text('50 ML\n$89',855,1015,165,105,29,{fontFamily:'Georgia, serif',color:'#652332',align:'right',lineHeight:1.4,campaignRole:'price'});
 shape('rect',60,1242,960,2,'#a16f72');
 text('LEAVE A LITTLE MYSTERY  →',60,1280,900,45,22,{letterSpacing:3,color:'#591d2b',fontWeight:700,campaignRole:'cta'});
 return c.finish('perfume','Ruby glass, translucent silk and glossy cherries in a blush luxury campaign. A silver cap weaves through live serif typography; bottle monogram, labels, halo and shadows remain editable.',['Luxury still-life compositing','Foreground cap reveal mask','Editable bottle label','Native serif masthead','Soft grounding shadow']);
}
/** Compute muse. Returns the result of c.finish. */
function muse(){
 const c=composition('muse-cobalt-couture','Muse / Cobalt couture','Posters','event'),{text,shape,photo}=c;
 c.page('Couture / A study in bold',1080,1350,'#e9edce');
 text('MUSE / INDEPENDENT FASHION',60,48,960,50,22,{fontWeight:700,letterSpacing:3,campaignRole:'brand'});
 shape('rect',60,135,960,2,'#8f9877');
 text('COLLECTION 04',62,180,450,45,20,{letterSpacing:4});
 photo('fashion',140,160,940,1110,{layerName:'Cobalt couture / behind display type'});
 text('BOLD',34,255,1010,310,274,{fontFamily:DISPLAY,fontWeight:700,lineHeight:1,color:'#143832',campaignRole:'headline'});
 photo('fashion',140,160,940,1110,{layerName:'Model / revealed head and satin shoulder',layerMask:mask(940,1110,{baseHidden:true,feather:1.2,strokes:[revealBand(0,.375)]})});
 text('BY\nDESIGN.',60,650,390,180,77,{fontFamily:'Georgia, serif',lineHeight:1.04,color:'#173b35'});
 text('VOLUME.\nMOVEMENT.\nATTITUDE.',63,940,240,140,22,{letterSpacing:1.5,fontWeight:700,lineHeight:1.5,color:'#355046',campaignRole:'description'});
 text('THE NEW\nEXPRESSION',63,1125,340,85,26,{fontFamily:'Georgia, serif',lineHeight:1.3,color:'#173b35'});
 shape('rect',60,1250,960,2,'#8f9877');
 text('EXPLORE THE COLLECTION  →',60,1288,850,40,21,{fontWeight:700,letterSpacing:2,campaignRole:'cta'});
 text('04',935,1270,85,65,43,{fontFamily:'Georgia, serif',align:'right'});
 return c.finish('fashion','Sculptural cobalt satin against pale citron. An editorial masthead sits behind the model while the flowing garment occupies its own photographic layer; all copy, reveal bands and rules are editable.',['Couture photographic compositing','Interwoven masthead','Feathered reveal mask','Contrasting editorial typography','Layered garment silhouette']);
}
/** Compute stack. Returns the result of c.finish. */
function stack(){
 const c=composition('stack-double-trouble','Stack / Double trouble','Retail','product'),{text,shape,photo}=c;
 c.page('Kitchen / Double trouble',1080,1350,'#45190d');
 shape('rect',0,0,1080,1350,'#45190d',{gradientFill:{from:'#d06621',to:'#2e120d',angle:160},layerName:'Hot kitchen / editable amber gradient'});
 shape('ellipse',110,320,860,860,'#f69c35',{opacity:.2,creativeEffects:{blur:80},layerName:'Golden food-light halo'});
 text('STACK / SMASH KITCHEN',60,48,960,50,24,{fontWeight:700,color:'#ffe7b2',letterSpacing:3,campaignRole:'brand'});
 text('DOUBLE\nTROUBLE.',48,160,1000,360,153,{fontFamily:DISPLAY,fontWeight:700,lineHeight:.97,color:'#fff1ce',campaignRole:'headline'});
 shape('ellipse',180,1050,720,65,'#190b08',{opacity:.6,creativeEffects:{blur:25},layerName:'Burger / contact shadow'});
 photo('burger',-5,375,1090,780,{layerName:'Double smash / foreground hero',creativeEffects:{shadow:true,x:0,y:16,softness:22,color:'#22090055'}});
 shape('ellipse',828,466,210,210,'#f7d54a',{rotation:12,layerName:'Editable price badge'});
 text('$12',841,513,180,85,65,{fontFamily:DISPLAY,fontWeight:700,align:'center',color:'#45190d',rotation:12,campaignRole:'price'});
 text('TWO PATTIES. ZERO RESTRAINT.',60,1160,960,55,31,{color:'#ffe7b2',fontWeight:700,letterSpacing:1,campaignRole:'description'});
 shape('rect',60,1250,960,2,'#b97843');
 text('FRESH OFF THE GRILL  →',60,1288,800,42,22,{color:'#f7d54a',letterSpacing:3,fontWeight:700,campaignRole:'cta'});
 text('HOT / 02',850,1288,170,42,20,{color:'#ffe7b2',align:'right'});
 return c.finish('burger','A cinematic double-smash launch with fresh generated food photography, molten cheese detail, an editable golden halo and a rotated native price badge. Oversized type meets an edge-to-edge hero.',['Photographic food campaign','Foreground headline overlap','Editable price badge','Layered warm lighting','Native typography and gradients']);
}
/** Compute frequency. Returns the result of c.finish. */
function frequency(){
 const c=composition('frequency-silver-silence','Frequency / Silver silence','Retail','product'),{text,shape,photo}=c;
 c.page('Audio / Silver silence',1080,1350,'#151c2f');
 shape('rect',0,0,1080,1350,'#151c2f',{gradientFill:{from:'#263c63',to:'#0e111c',angle:135},layerName:'Midnight audio / editable gradient'});
 text('FREQUENCY / AUDIO OBJECTS',60,48,960,50,22,{color:'#d5dfed',fontWeight:700,letterSpacing:3,campaignRole:'brand'});
 text('SILVER\nSILENCE.',50,165,980,325,154,{fontFamily:DISPLAY,fontWeight:700,lineHeight:.96,color:'#e7ecf3',campaignRole:'headline'});
 shape('ellipse',70,450,960,590,'transparent',{stroke:'#83b5ee',strokeWidth:2,rotation:-22,opacity:.65,layerName:'Sound orbit / behind product'});
 shape('ellipse',255,445,560,650,'#76a6eb',{opacity:.2,creativeEffects:{blur:85},layerName:'Cool rim-light atmosphere'});
 photo('headphones',160,405,800,800,{rotation:13,layerName:'Silver headphones / floating foreground',creativeEffects:{shadow:true,x:0,y:28,softness:35,color:'#00000077'}});
 shape('path',70,450,960,590,'none',{pathData:'M0 200 C180 560 780 590 960 200',stroke:'#a3cbff',strokeWidth:2,rotation:-22,opacity:.7,layerName:'Sound orbit / foreground arc'});
 text('PURE SOUND.\nBEAUTIFULLY QUIET.',60,1135,700,95,30,{fontWeight:700,lineHeight:1.3,color:'#d5dfed',campaignRole:'description'});
 text('$249',785,1152,235,75,57,{fontFamily:DISPLAY,align:'right',color:'#d5dfed',campaignRole:'price'});
 shape('rect',60,1250,960,2,'#526989');
 text('FIND YOUR FREQUENCY  →',60,1288,900,42,22,{color:'#9ac8ff',fontWeight:700,letterSpacing:3,campaignRole:'cta'});
 return c.finish('headphones','Satin silver and midnight blue in a sculptural audio campaign. Editable sound-orbit vectors pass behind and in front of the floating product, with a soft lighting halo and live display typography.',['Foreground/background vector orbit','Floating product composition','Editable rim-light halo','Soft product shadow','Premium audio campaign']);
}
module.exports=[rouge(),muse(),stack(),frequency()].map(/** Reuse t. */ (t,i)=>{
 t.sort_order=30+i;t.content.document.artDirection.collection='Photo Art / Volume 04 / Signature campaigns';
 t.content.document.pages.forEach(/** Visit each entry while preparing studio signature pack. */ p=>p.blocks.filter(/** Select b.asset credit. */ b=>b.assetCredit).forEach(/** Update b.assetCredit.meta.collection from p.blocks.filter. */ b=>b.assetCredit.meta.collection='Photo Art / Volume 04 / Signature campaigns'));
 return t;
});
