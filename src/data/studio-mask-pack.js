/* Photo Art / Volume 03: actual editable masks, never flattened artwork. */
'use strict';
const {composition,DISPLAY}=require('./studio-art-builder');
/** Compute mask. Returns a merged object. */
function mask(width,height,props={}){return Object.assign({coordinateSpace:'layout',width,height,baseHidden:false,strokes:[],feather:0,density:1,revision:1},props);}
const band=/** Compute band. Returns an object containing polygon, reveal, points. */ (top,bottom)=>({polygon:true,reveal:true,points:[[0,top],[1,top],[1,bottom],[0,bottom]]});
/** Compute pulse. Returns the result of c.finish. */
function pulse(){
 const c=composition('pulse-woven-motion','Pulse / Woven motion','Posters','event'),{text,shape,photo}=c;
 c.page('Movement / Interwoven poster',1080,1350,'#efece3');
 text('PULSE / CONTEMPORARY MOVEMENT',60,48,960,50,22,{letterSpacing:3,fontWeight:700,campaignRole:'brand'});
 shape('rect',60,130,960,2,'#242522');
 shape('ellipse',700,210,270,270,'#fa5d40',{layerName:'Vermilion sun / vector accent'});
 photo('dancer',-30,125,1110,1120,{layerName:'Dancer / behind the lettering'});
 text('BREAK',45,400,1000,215,205,{fontFamily:DISPLAY,fontWeight:700,color:'#26382f',lineHeight:1,campaignRole:'headline'});
 text('FREE.',45,650,1000,235,229,{fontFamily:DISPLAY,fontWeight:700,color:'#fa5d40',lineHeight:1});
 photo('dancer',-30,125,1110,1120,{layerName:'Dancer / revealed arm and leg crossings',layerMask:mask(1110,1120,{baseHidden:true,feather:1.2,strokes:[band(.28,.40),band(.49,.60)]})});
 text('A NEW LANGUAGE\nOF MOVEMENT.',62,1040,540,110,35,{fontWeight:700,lineHeight:1.2,campaignRole:'description'});
 text('18 JULY\nTHE ASSEMBLY',730,1050,290,105,25,{align:'right',lineHeight:1.5,campaignRole:'price'});
 shape('rect',60,1212,960,2,'#242522');
 text('FEEL EVERY MOMENT  →',60,1260,800,45,23,{letterSpacing:3,fontWeight:700,campaignRole:'cta'});
 text('01',945,1245,75,65,40,{fontFamily:'Georgia, serif',align:'right'});
 return c.finish('dancer','A dancer woven through oversized vermilion and forest typography. Two aligned photographs and editable reveal bands create real foreground/background intersections.',['Foreground reveal bands','Feathered layer masks','Interwoven typography','Original photo preservation']);
}
/** Compute noir. Returns the result of c.finish. */
function noir(){
 const c=composition('noir-framebreaker','Noir / Beyond the frame','Events','event'),{text,shape,photo}=c;
 c.page('New voices / Frame breakout',1080,1350,'#231d2b');
 photo('portrait',-430,50,1270,1280,{opacity:.12,blur:32,layerMask:mask(1270,1280,{fade:'left',density:.85}),layerName:'Atmosphere / softly fading portrait'});
 text('NOIR / A NEW WAVE OF SOUND',60,48,960,50,22,{color:'#f3e8d5',fontWeight:700,letterSpacing:3,campaignRole:'brand'});
 const frame={x:560,y:205,width:340,height:860},geometry={x:330,y:165,width:720,height:1000};
 const points=[[frame.x,frame.y],[frame.x+frame.width,frame.y],[frame.x+frame.width,frame.y+frame.height],[frame.x,frame.y+frame.height]].map(/** Build a result tuple. */ ([x,y])=>[(x-geometry.x)/geometry.width,(y-geometry.y)/geometry.height]);
 shape('rect',frame.x,frame.y,frame.width,frame.height,'#b84e44',{layerName:'Vermilion portrait frame / editable shape'});
 photo('portrait',geometry.x,geometry.y,geometry.width,geometry.height,{layerName:'Portrait / clipped inside frame',layerMask:mask(720,1000,{baseHidden:true,strokes:[{polygon:true,reveal:true,points}]})});
 shape('rect',frame.x,frame.y,frame.width,frame.height,'transparent',{stroke:'#f3e8d5',strokeWidth:3,layerName:'Fine frame border'});
 photo('portrait',geometry.x,geometry.y,geometry.width,geometry.height,{layerName:'Portrait / inverted mask beyond frame',layerMask:mask(720,1000,{baseHidden:true,inverted:true,feather:1.5,strokes:[{polygon:true,reveal:true,points}]})});
 text('BEYOND\nTHE\nFRAME.',60,390,510,370,88,{fontFamily:DISPLAY,fontWeight:700,lineHeight:1.06,color:'#f3e8d5',campaignRole:'headline'});
 text('AMARA / LIVE',63,835,430,65,30,{color:'#e0a498',fontWeight:700,letterSpacing:2});
 text('One voice. No boundaries.\nAn intimate evening of soul\nand stories after dark.',63,935,425,150,27,{lineHeight:1.45,color:'#d0c2ca',campaignRole:'description'});
 shape('rect',60,1205,960,2,'#79606e');
 text('FRIDAY 18 JULY / 20:00',60,1252,700,50,23,{letterSpacing:2,color:'#f3e8d5',campaignRole:'price'});
 text('TICKETS  →',795,1252,225,50,23,{color:'#e0a498',align:'right',fontWeight:700,campaignRole:'cta'});
 return c.finish('portrait','A cinematic red-blazer portrait breaks through a fine architectural frame. Complementary normal/inverted masks, feathering and a density-controlled atmospheric fade remain editable.',['Inverted layer mask','Frame breakout','Mask feathering','Atmospheric gradient fade','Mask density']);
}
/** Compute horizon. Returns the result of c.finish. */
function horizon(){
 const c=composition('horizon-soft-escape','Horizon / The soft escape','Campaigns','event'),{text,shape,photo}=c;
 c.page('Retreat / Photographic fade',1080,1350,'#183b35');
 photo('retreat',0,0,1080,1350,{objectFit:'cover',layerName:'Architecture / gradual fade into forest',layerMask:mask(1080,1350,{fade:'down',density:1})});
 text('HORIZON',62,50,760,80,52,{fontFamily:'Georgia, serif',letterSpacing:8,campaignRole:'brand'});
 text('SLOW STAYS / VOL. 03',650,70,365,40,18,{letterSpacing:2,align:'right'});
 shape('rect',62,155,953,2,'#8c8e73');
 text('Less rush.\nMore wonder.',62,705,950,250,101,{fontFamily:'Georgia, serif',lineHeight:1.05,color:'#faf0d9',campaignRole:'headline'});
 text('For mornings without a schedule.\nFor places that stay with you.',65,1000,900,110,30,{lineHeight:1.5,color:'#d7dfc9',campaignRole:'description'});
 shape('rect',65,1170,950,2,'#6e8a75');
 text('FIND YOUR NEXT CHAPTER  →',65,1225,900,60,25,{color:'#f4dfad',letterSpacing:2,fontWeight:700,campaignRole:'cta'});
 return c.finish('retreat','Architecture dissolves seamlessly into a deep forest canvas using a live gradient layer mask. Large editorial type, restrained rules and clear copy create a premium travel campaign.',['Directional gradient mask','Seamless photographic blending','Native editorial typography','Editable call to action']);
}
/** Compute aero. Returns the result of c.finish. */
function aero(){
 const c=composition('aero-reflected-future','Aero / Reflected future','Retail','product'),{text,shape,photo}=c;
 c.page('Performance / Reflection study',1080,1350,'#c4dedc');
 shape('rect',0,0,1080,1350,'#c4dedc',{gradientFill:{from:'#d9efde',to:'#77a8bc',angle:145},layerName:'Cool studio / editable gradient'});
 text('AERO / PERFORMANCE LAB',60,48,960,50,22,{fontWeight:700,letterSpacing:3,campaignRole:'brand'});
 text('NEXT\nFORM.',50,177,980,420,196,{fontFamily:DISPLAY,fontWeight:700,lineHeight:.95,color:'#163e43',campaignRole:'headline'});
 photo('sneaker',30,780,1020,700,{flipY:true,opacity:.5,layerName:'Reflected runner / fading mask',layerMask:mask(1020,700,{fade:'up',density:.95,feather:2,strokes:[{points:[[.02,.35],[.98,.35]],size:85,softness:20,opacity:.35,reveal:false}]})});
 shape('ellipse',230,990,680,35,'#184756',{opacity:.18,creativeEffects:{blur:20},layerName:'Contact shadow / soft editable ellipse'});
 photo('sneaker',-10,200,1100,960,{rotation:-8,layerName:'Performance runner / above headline'});
 shape('rect',60,1165,960,2,'#416c72');
 text('ENGINEERED FOR\nWHAT COMES NEXT.',60,1210,650,90,28,{fontWeight:700,lineHeight:1.3,campaignRole:'description'});
 text('$129',800,1204,220,70,52,{fontFamily:DISPLAY,align:'right',campaignRole:'price'});
 return c.finish('sneaker','A cool-toned performance campaign with a mirrored product reflection. Live gradient masks, partial-density blending and a soft low-opacity hide stroke shape the reflection without touching the source pixels.',['Mirrored reflection','Gradient mask','Partial mask density','Soft brush opacity','Product and headline overlap']);
}
module.exports=[pulse(),noir(),horizon(),aero()].map(/** Reuse t. */ (t,i)=>{
 t.sort_order=20+i;t.content.document.artDirection.collection='Photo Art / Volume 03 / Masks and overlaps';
 t.content.document.pages.forEach(/** Visit each entry while preparing studio mask pack. */ p=>p.blocks.filter(/** Select b.asset credit. */ b=>b.assetCredit).forEach(/** Update b.assetCredit.meta.collection from p.blocks.filter. */ b=>b.assetCredit.meta.collection='Photo Art / Volume 03 / Masks and overlaps'));
 return t;
});
