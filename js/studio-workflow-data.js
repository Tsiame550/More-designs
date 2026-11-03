/* Guided creation and explicitly reviewed campaign updates. Shared with tests. */
(function(g){
 'use strict';
 const Campaign=g.StudioCampaign||(typeof require==='function'?require('./studio-campaign'):null);
 const clone=v=>JSON.parse(JSON.stringify(v)),roles=['headline','description','price','cta','brand','hero','logo','cta-background'];
 function luminance(hex){const values=(/^#[a-f\d]{6}$/i.test(hex||'')?hex:'#ffffff').slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*values[0]+.7152*values[1]+.0722*values[2];}
 function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
 function ink(preferred,bg){if(contrast(preferred,bg)>=4.5)return preferred;return contrast('#20211e',bg)>=contrast('#ffffff',bg)?'#20211e':'#ffffff';}
 function group(doc,page){return page?.campaignGroup?doc.pages.filter(p=>p.campaignGroup===page.campaignGroup):[];}
 function draft(input){
  const kind=['product','event','social'].includes(input.kind)?input.kind:'product',family=kind==='event'?'event-campaign':kind==='social'?'service-campaign':'product-campaign';
  if(!String(input.headline||'').trim())throw new Error('Add a headline.');
  const formats=[...new Set(input.formats||[])].filter(key=>Campaign.formats[key]);if(!formats.length)throw new Error('Choose at least one format.');
  const approved=input.template;
  const make=format=>{if(!approved)return Campaign.createFamily(family,format);const base=clone(approved.document),source=base.pages[0];if(base.masters?.length&&g.StudioData){source.blocks=clone(StudioData.getEffectiveBlocks(source,base));source.masterId=null;base.masters=[];}base.pages=[(g.StudioFeatures||(typeof require==='function'?require('./studio-features'):null)).adaptPage(source,Campaign.formats[format].width,Campaign.formats[format].height,input.layoutMode==='reflow'?'reflow':'fit')];base.format=format;return base;};
  const doc=make(formats[0]),id='campaign-'+(g.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2));
  doc.brand=Object.assign({},input.brand);doc.customFonts=clone((approved?.document?.customFonts||[]).concat((input.fonts||[]).filter(font=>!(approved?.document?.customFonts||[]).some(old=>(old.family||old.label)===(font.family||font.label)))));doc.guidedWorkflow={kind,createdAt:new Date().toISOString()};if(approved)doc.templateSource={id:approved.id,slug:approved.slug,name:approved.name};
  doc.pages=formats.map(format=>{const page=make(format).pages[0];page.id=id+'-'+format;page.name=(input.name||'Campaign')+' · '+Campaign.formats[format].label;page.campaignGroup=id;
   const ids=new Map(page.blocks.map((b,i)=>[b.id,page.id+'-layer-'+i]));
   page.blocks.forEach((b,i)=>{b.id=ids.get(b.id);if(b.clipTo)b.clipTo=ids.get(b.clipTo)||null;if(b.adjustmentTargets)b.adjustmentTargets=b.adjustmentTargets.map(id=>ids.get(id)||id);if(b.photoLink){b.photoLink.id=page.id+'-'+b.photoLink.id;delete b.photoLink.geometry;}if(b.parentId&&ids.has(b.parentId))b.parentId=ids.get(b.parentId);const role=b.campaignRole;if(['headline','description','price','cta'].includes(role)&&input[role]!=null)b.text=String(input[role]);if(role==='brand')b.text=input.brand?.name||'YOUR BRAND';if(input.brand?.font&&b.text!=null)b.fontFamily=input.brand.font;
    if(input.brand?.color){if(['brand','headline','description','price'].includes(role))b.color=ink(input.brand.color,page.background);if(role==='cta')b.color=ink('#ffffff',input.brand.color);if(role==='cta-background'){b.fill=input.brand.color;if(contrast(input.brand.color,page.background)<1.5){b.stroke=ink('#ffffff',page.background);b.strokeWidth=2;}}}
    if(role==='hero'&&input.photo)Object.assign(b,photoPatch(input.photo,b));
   });if(input.brand?.logo){page.blocks.push({id:page.id+'-logo',type:'image',campaignRole:'logo',src:input.brand.logo,x:page.width*.075,y:page.height*.018,width:page.width*.12,height:page.height*.035,objectFit:'contain',fill:'transparent',layerName:'Brand logo',zIndex:page.blocks.length+1});}return page;});return doc;
 }
 function photoPatch(item,block){return {src:item.src,sourceWidth:item.width,sourceHeight:item.height,sourceVector:!!item.vector,assetCredit:clone(item.credit||{}),crop:null,layerMask:block?.layerMask?.coordinateSpace==='layout'?clone(block.layerMask):null,textMask:null,maskDisabled:false};}
 function plan(doc,pageId,input){
  const page=doc.pages.find(p=>p.id===pageId),members=group(doc,page);if(members.length<2)throw new Error('Create matching formats before editing a campaign together.');
  const targets=input.pageIds?members.filter(p=>input.pageIds.includes(p.id)):members;
  if(!targets.length)throw new Error('Choose at least one format.');
  const result={entries:[],locked:[],missing:[],brand:input.brand?clone(input.brand):null,brandBefore:JSON.stringify(doc.brand||{}),campaignGroup:page.campaignGroup};
  targets.forEach(p=>{
   const wanted=new Set(Object.keys(input.copy||{}));if(input.photo)wanted.add('hero');
   wanted.forEach(role=>{if(!p.blocks.some(b=>b.campaignRole===role))result.missing.push({page:p.name,role});});
   p.blocks.forEach(b=>{const patch={},role=b.campaignRole;if(!roles.includes(role))return;
    if(Object.hasOwn(input.copy||{},role))patch.text=String(input.copy[role]);
    if(role==='hero'&&input.photo)Object.assign(patch,photoPatch(input.photo,b));
    if(input.brand&&Object.hasOwn(input.brand,'name')&&role==='brand')patch.text=String(input.brand.name);
    if(input.brand?.font&&['headline','description','price','cta','brand'].includes(role))patch.fontFamily=input.brand.font;
    if(input.brand?.color){if(['brand','headline','description','price'].includes(role))patch.color=ink(input.brand.color,p.background);if(role==='cta')patch.color=ink('#ffffff',input.brand.color);if(role==='cta-background'){patch.fill=input.brand.color;if(contrast(input.brand.color,p.background)<1.5){patch.stroke=ink('#ffffff',p.background);patch.strokeWidth=2;}}}
    if(!Object.keys(patch).length||Object.keys(patch).every(k=>JSON.stringify(b[k])===JSON.stringify(patch[k])))return;
    const state=g.StudioLayers?StudioLayers.layerState(p,b):b;
    if(state.locked){result.locked.push({page:p.name,role});return;}
    result.entries.push({pageId:p.id,pageName:p.name,blockId:b.id,role,before:JSON.stringify(b),patch});
   });
  });return result;
 }
 function apply(doc,review){
  if(!review.entries.length)throw new Error('There are no editable changes to apply.');
  if(review.brand&&JSON.stringify(doc.brand||{})!==review.brandBefore)throw new Error('Brand settings changed. Preview the update again.');
  const resolved=review.entries.map(entry=>{const p=doc.pages.find(p=>p.id===entry.pageId),b=p?.blocks.find(b=>b.id===entry.blockId);if(!b||p.campaignGroup!==review.campaignGroup||JSON.stringify(b)!==entry.before||(g.StudioLayers?StudioLayers.layerState(p,b).locked:b.locked))throw new Error('A target layer changed. Preview the update again.');return {b,patch:entry.patch};});
  resolved.forEach(({b,patch})=>Object.assign(b,clone(patch)));if(review.brand)doc.brand=Object.assign({},doc.brand,review.brand);return resolved.length;
 }
 const api={contrast,ink,roles,group,draft,photoPatch,plan,apply};g.StudioWorkflowData=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
