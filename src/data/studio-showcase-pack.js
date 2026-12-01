/* Photo Art / Volume 02: authored native layers, imported as admin drafts. */
'use strict';
const {composition,DISPLAY}=require('./studio-art-builder');
/** Compute velocity. Returns the result of c.finish. */
function velocity(){
 const c=composition('velocity-launch','Velocity / Built for motion','Campaigns','product'),{text,shape,photo}=c;
 c.page('Launch / Feed',1080,1350,'#d5f84d');
 text('VELOCITY®',65,52,650,55,28,{fontWeight:700,letterSpacing:5,campaignRole:'brand'});
 text('PERFORMANCE / 002',705,60,310,45,17,{align:'right',letterSpacing:2});
 text('BEYOND\nLIMITS.',48,160,1010,390,174,{fontFamily:DISPLAY,fontWeight:700,lineHeight:.92,color:'#12251e',campaignRole:'headline'});
 shape('ellipse',182,920,740,57,'#173022',{opacity:.22,creativeEffects:{blur:24},layerName:'Floating product / soft shadow'});
 shape('ellipse',60,440,950,430,'transparent',{stroke:'#426548',strokeWidth:2,rotation:-22,opacity:.45,layerName:'Orbital vector / behind product'});
 photo('sneaker',-5,355,1100,790,{rotation:-9,layerName:'Floating runner / foreground'});
 shape('rect',65,1090,950,2,'#18352a');
 text('LIGHT ON YOUR FEET.\nHEAVY ON POSSIBILITY.',65,1130,610,100,29,{fontWeight:700,lineHeight:1.35,campaignRole:'description'});
 text('$129',790,1125,225,70,56,{fontFamily:DISPLAY,align:'right',campaignRole:'price'});
 text('DISCOVER THE V02  →',65,1280,650,40,20,{letterSpacing:3,fontWeight:700,campaignRole:'cta'});
 text('01 / 02',850,1280,165,40,18,{align:'right'});
 c.page('Launch / Story',1080,1920,'#102c26');
 text('VELOCITY®',65,92,800,60,30,{color:'#d5f84d',letterSpacing:5,fontWeight:700,campaignRole:'brand'});
 text('MAKE\nYOUR\nMOVE.',55,270,980,660,224,{fontFamily:DISPLAY,fontWeight:700,lineHeight:.95,color:'#d5f84d',campaignRole:'headline'});
 shape('ellipse',120,1250,840,90,'#000',{opacity:.35,creativeEffects:{blur:30},layerName:'Story / grounding shadow'});
 photo('sneaker',0,740,1080,900,{rotation:-12,layerName:'Runner / headline overlap'});
 text('THE V02 / EVERYDAY PERFORMANCE',65,1600,950,55,26,{color:'#f3f6df',letterSpacing:2,campaignRole:'description'});
 shape('rect',65,1685,950,118,'#d5f84d',{borderRadius:59,layerName:'Editable call to action',campaignRole:'cta-background'});
 text('FIND YOUR PACE  →',95,1721,890,60,32,{align:'center',fontWeight:700,campaignRole:'cta'});
 text('NEW SEASON / AVAILABLE NOW',65,1840,950,40,19,{color:'#d5f84d',align:'center',letterSpacing:3});
 return c.finish('sneaker','A bold two-format sports launch: floating product photography, orbital vectors, layered display typography and a matching vertical story.',['Transparent product compositing','Vector paths','Editable shadows','Mixed page sizes','Campaign roles']);
}
/** Compute ritual. Returns the result of c.finish. */
function ritual(){
 const c=composition('ritual-coffee','Ritual / The slow morning','Campaigns','product'),{text,shape,photo}=c;
 c.page('Morning / Promotion',1080,1350,'#f3ead9');
 text('RITUAL',65,48,680,72,44,{fontFamily:'Georgia, serif',letterSpacing:7,campaignRole:'brand'});
 text('COFFEE / KITCHEN',710,63,305,40,18,{align:'right',letterSpacing:2});
 shape('rect',65,148,950,2,'#75432d');
 text('Good things.\nSlow mornings.',65,198,940,245,102,{fontFamily:'Georgia, serif',lineHeight:1.04,color:'#693c29',campaignRole:'headline'});
 shape('ellipse',180,865,740,80,'#714128',{opacity:.14,creativeEffects:{blur:24},layerName:'Soft tabletop shadow'});
 photo('coffee',-50,430,1180,665,{rotation:-5,layerName:'Coffee and croissant / warm still life'});
 shape('ellipse',803,434,205,205,'#6d3d2b',{layerName:'Morning offer badge'});
 text('THE\nMORNING\nPAIR',819,465,173,126,28,{fontWeight:700,align:'center',color:'#fff2db',lineHeight:1.25});
 text('Coffee + butter croissant',65,1105,770,65,34,{fontFamily:'Georgia, serif',campaignRole:'description'});
 text('$8.50',800,1105,215,65,44,{fontFamily:'Georgia, serif',align:'right',campaignRole:'price'});
 shape('rect',65,1210,950,2,'#75432d');
 text('BAKED FRESH. POURED WITH CARE.',65,1255,780,45,20,{letterSpacing:2,fontWeight:700,campaignRole:'cta'});
 text('07:00—11:00',810,1255,205,45,20,{align:'right'});
 c.page('Kitchen / Menu',1080,1350,'#693c29');
 text('RITUAL',65,55,800,75,52,{fontFamily:'Georgia, serif',color:'#fff1d8',letterSpacing:7,campaignRole:'brand'});
 text('THE MORNING MENU',65,159,950,50,22,{letterSpacing:4,color:'#e8c89c',campaignRole:'headline'});
 shape('rect',65,251,950,2,'#b58c66');
 text('COFFEE',65,300,430,55,27,{fontWeight:700,letterSpacing:3,color:'#e8c89c'});
 text('FROM THE OVEN',575,300,440,55,27,{fontWeight:700,letterSpacing:3,color:'#e8c89c'});
 const rows=[['Espresso','$3.00','Butter croissant','$4.50'],['Flat white','$4.00','Almond croissant','$5.50'],['Cappuccino','$4.00','Cinnamon bun','$4.50'],['Oat latte','$4.50','Banana bread','$5.00']];
 rows.forEach(/** Apply text and shape to this entry. */ (r,i)=>{const y=385+i*111;text(r[0],65,y,315,50,27,{color:'#fff1d8'});text(r[1],360,y,130,50,27,{align:'right',color:'#fff1d8'});text(r[2],575,y,310,50,27,{color:'#fff1d8'});text(r[3],885,y,130,50,27,{align:'right',color:'#fff1d8'});shape('rect',65,y+68,425,1,'#986c4e');shape('rect',575,y+68,440,1,'#986c4e');});
 photo('coffee',-45,833,610,390,{layerName:'Menu / coffee still life'});
 text('A little time\nfor yourself.',575,900,440,160,57,{fontFamily:'Georgia, serif',color:'#fff1d8',lineHeight:1.1});
 text('Ask us about oat milk\nand today’s fresh bakes.',575,1100,440,100,25,{color:'#e8c89c',lineHeight:1.4,campaignRole:'description'});
 text('OPEN DAILY / 07:00—16:00',65,1270,950,45,20,{color:'#e8c89c',letterSpacing:3,campaignRole:'cta'});
 return c.finish('coffee','An art-directed café promotion and practical matching menu. Realistic food photography, warm paper tones, editable offer badge and individual menu items and prices.',['Photographic food styling','Editable menu prices','Multi-page branding','Foreground overlap','Offer badges']);
}
/** Compute retreat. Returns the result of c.finish. */
function retreat(){
 const c=composition('still-retreat','Still / Somewhere slower','Campaigns','event'),{text,shape,photo}=c;
 c.page('Stay / Campaign',1080,1350,'#eee1cd');
 photo('retreat',0,0,1080,1350,{objectFit:'cover',layerName:'Full-bleed architectural photograph'});
 text('STILL',65,50,660,90,64,{fontFamily:'Georgia, serif',letterSpacing:15,campaignRole:'brand'});
 text('A DIFFERENT PACE',650,80,365,40,18,{align:'right',letterSpacing:3});
 text('Somewhere\nslower.',65,205,950,245,116,{fontFamily:'Georgia, serif',lineHeight:1.04,color:'#423c2a',campaignRole:'headline'});
 shape('rect',45,1120,990,185,'#f8edda',{opacity:.96,layerName:'Quiet caption panel'});
 text('SPACE TO SIMPLY BE.',75,1150,700,50,26,{fontWeight:700,letterSpacing:3,campaignRole:'description'});
 text('A design-led escape. A softer kind of stay.',75,1210,720,45,24,{color:'#625c47'});
 text('EXPLORE\nTHE STAY  →',820,1157,185,95,22,{fontWeight:700,lineHeight:1.5,campaignRole:'cta'});
 c.page('Stay / Editorial',1080,1350,'#f3ecdf');
 text('STILL / FIELD NOTES',65,55,950,45,20,{letterSpacing:4,campaignRole:'brand'});
 shape('rect',65,130,950,2,'#867e64');
 photo('retreat',575,185,440,975,{objectFit:'cover',layerName:'Architecture / editorial crop'});
 text('The art\nof doing\nless.',65,195,470,315,87,{fontFamily:'Georgia, serif',lineHeight:1.05,campaignRole:'headline'});
 text('01 / ROOM TO BREATHE',65,585,455,50,21,{fontWeight:700,letterSpacing:2});
 text('Sun-warmed stone.\nWater without a ripple.\nA morning with no agenda.\n\nDiscover a considered escape\nwhere the simplest details\nmake the deepest impression.',65,665,455,330,27,{lineHeight:1.55,color:'#625c47',campaignRole:'description'});
 shape('rect',65,1065,430,2,'#867e64');
 text('FIND YOUR QUIET  →',65,1110,450,55,23,{fontWeight:700,campaignRole:'cta'});
 text('DESIGN / NATURE / SLOW LIVING',65,1260,850,45,18,{letterSpacing:3});
 text('02',935,1245,80,65,42,{fontFamily:'Georgia, serif',align:'right'});
 return c.finish('retreat','A refined hospitality campaign and editorial companion with architectural photography, deliberate whitespace, full-bleed and cropped images, and editable serif typography.',['Full-bleed photography','Editorial grid','Image cropping','Multi-page storytelling','Editable caption panels']);
}
module.exports=[velocity(),ritual(),retreat()];
