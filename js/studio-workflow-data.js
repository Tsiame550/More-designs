/* Guided creation and explicitly reviewed campaign updates. Shared with tests. */
(/** Initialize the studio workflow data module in its private scope. */ function(g){
 'use strict';
 const Campaign=g.StudioCampaign||(typeof require==='function'?require('./studio-campaign'):null);
 const clone=/** Clone v. Returns the parsed JSON value. */ v=>JSON.parse(JSON.stringify(v)),roles=['headline','description','price','cta','brand','hero','logo','cta-background'];
 /** Compute luminance. */
 function luminance(hex){const values=(/^#[a-f\d]{6}$/i.test(hex||'')?hex:'#ffffff').slice(1).match(/../g).map(/** Complete slice.match.map; run parseInt. */ v=>parseInt(v,16)/255).map(/** Choose the value for the matching condition. */ v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*values[0]+.7152*values[1]+.0722*values[2];}
 /** Compute contrast. */
 function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
 /** Compute ink. Returns the value selected by the condition. */
 function ink(preferred,bg){if(contrast(preferred,bg)>=4.5)return preferred;return contrast('#20211e',bg)>=contrast('#ffffff',bg)?'#20211e':'#ffffff';}
 /** Compute group. Returns the value selected by the condition. */
 function group(doc,page){return page?.campaignGroup?doc.pages.filter(/** Match p.campaign group to page.campaign group. */ p=>p.campaignGroup===page.campaignGroup):[];}
 /** Compute draft. Returns doc. */
 function draft(input){
  const kind=['product','event','social'].includes(input.kind)?input.kind:'product',family=kind==='event'?'event-campaign':kind==='social'?'service-campaign':'product-campaign';
  if(!String(input.headline||'').trim())throw new Error('Add a headline.');
  const formats=[...new Set(input.formats||[])].filter(/** Select campaign.formats.key. */ key=>Campaign.formats[key]);if(!formats.length)throw new Error('Choose at least one format.');
  const approved=input.template;
  const make=/** Create format. Returns base. */ format=>{if(!approved)return Campaign.createFamily(family,format);const base=clone(approved.document),source=base.pages[0];if(base.masters?.length&&g.StudioData){source.blocks=clone(StudioData.getEffectiveBlocks(source,base));source.masterId=null;base.masters=[];}base.pages=[(g.StudioFeatures||(typeof require==='function'?require('./studio-features'):null)).adaptPage(source,Campaign.formats[format].width,Campaign.formats[format].height,input.layoutMode==='reflow'?'reflow':'fit',{keepLinkedStyles:true})];base.format=format;return base;};
  const doc=make(formats[0]),id='campaign-'+(g.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2));
  doc.brand=Object.assign({},input.brand);doc.customFonts=clone((approved?.document?.customFonts||[]).concat((input.fonts||[]).filter(/** Exclude some. */ font=>!(approved?.document?.customFonts||[]).some(/** Complete some. */ old=>(old.family||old.label)===(font.family||font.label)))));doc.guidedWorkflow={kind,createdAt:new Date().toISOString()};if(approved)doc.templateSource={id:approved.id,slug:approved.slug,name:approved.name};
  doc.pages=formats.map(/** Reuse page. */ format=>{const page=make(format).pages[0];page.id=id+'-'+format;page.name=(input.name||'Campaign')+' · '+Campaign.formats[format].label;page.campaignGroup=id;
   const ids=new Map(page.blocks.map(/** Build a result tuple. */ (b,i)=>[b.id,page.id+'-layer-'+i]));
   page.blocks.forEach(/** Update b.id, b.clipTo, b.adjustmentTargets from page.blocks. */ (b,i)=>{b.id=ids.get(b.id);if(b.clipTo)b.clipTo=ids.get(b.clipTo)||null;if(b.adjustmentTargets)b.adjustmentTargets=b.adjustmentTargets.map(/** Read the supplied value or reuse id. */ id=>ids.get(id)||id);if(b.photoLink){b.photoLink.id=page.id+'-'+b.photoLink.id;delete b.photoLink.geometry;}if(b.parentId&&ids.has(b.parentId))b.parentId=ids.get(b.parentId);const role=b.campaignRole;if(['headline','description','price','cta'].includes(role)&&input[role]!=null)b.text=String(input[role]);if(role==='brand')b.text=input.brand?.name||'YOUR BRAND';const linkedType=doc.typographyStyles?.some(style=>style.id===b.typographyStyleId);if(input.brand?.font&&b.text!=null&&!linkedType)b.fontFamily=input.brand.font;
    if(input.brand?.color){if(!linkedType&&['brand','headline','description','price'].includes(role))b.color=ink(input.brand.color,page.background);if(!linkedType&&role==='cta')b.color=ink('#ffffff',input.brand.color);if(role==='cta-background'&&!doc.shapeStyles?.some(style=>style.id===b.shapeStyleId)){b.fill=input.brand.color;if(contrast(input.brand.color,page.background)<1.5){b.stroke=ink('#ffffff',page.background);b.strokeWidth=2;}}}
    if(role==='hero'&&input.photo)Object.assign(b,photoPatch(input.photo,b));
   });if(input.brand?.logo){page.blocks.push({id:page.id+'-logo',type:'image',campaignRole:'logo',src:input.brand.logo,x:page.width*.075,y:page.height*.018,width:page.width*.12,height:page.height*.035,objectFit:'contain',fill:'transparent',layerName:'Brand logo',zIndex:page.blocks.length+1});}return page;});return doc;
 }
 function photoPatch(item, block) {
  const layoutMask = block?.layerMask?.coordinateSpace === 'layout' ? clone(block.layerMask) : null;
  return {
   src: item.src, sourceWidth: item.width, sourceHeight: item.height, sourceVector: !!item.vector,
   assetCredit: clone(item.credit || {}), photolabFile: null, crop: null,
   layerMask: layoutMask, textMask: null, maskDisabled: !!layoutMask && !!block.maskDisabled,
  };
 }
 /** Compute plan. Returns result. */
 function plan(doc,pageId,input){
  const page=doc.pages.find(/** Match p.id to page id. */ p=>p.id===pageId),members=group(doc,page);if(members.length<2)throw new Error('Create matching formats before editing a campaign together.');
  const targets=input.pageIds?members.filter(/** Check membership in input.page ids. */ p=>input.pageIds.includes(p.id)):members;
  if(!targets.length)throw new Error('Choose at least one format.');
  const result={entries:[],locked:[],missing:[],linkedStyles:[],brand:input.brand?clone(input.brand):null,brandBefore:JSON.stringify(doc.brand||{}),campaignGroup:page.campaignGroup};
  targets.forEach(/** Apply Set and wanted.add to this entry. */ p=>{
   const wanted=new Set(Object.keys(input.copy||{}));if(input.photo)wanted.add('hero');
   wanted.forEach(/** Apply p.blocks.some to this entry. */ role=>{if(!p.blocks.some(/** Match b.campaign role to role. */ b=>b.campaignRole===role))result.missing.push({page:p.name,role});});
   p.blocks.forEach(/** Update patch.text, patch.fontFamily, patch.color from p.blocks. */ b=>{const patch={},role=b.campaignRole;if(!roles.includes(role))return;
    if(Object.hasOwn(input.copy||{},role))patch.text=String(input.copy[role]);
    if(role==='hero'&&input.photo)Object.assign(patch,photoPatch(input.photo,b));
    if(input.brand&&Object.hasOwn(input.brand,'name')&&role==='brand')patch.text=String(input.brand.name);
    const typeStyle=doc.typographyStyles?.find(style=>style.id===b.typographyStyleId);
    const brandText=['headline','description','price','cta','brand'].includes(role);
    if(typeStyle&&brandText&&(input.brand?.font||input.brand?.color))result.linkedStyles.push({page:p.name,name:typeStyle.name});
    if(input.brand?.font&&brandText&&!typeStyle)patch.fontFamily=input.brand.font;
    if(input.brand?.color){if(!typeStyle&&['brand','headline','description','price'].includes(role))patch.color=ink(input.brand.color,p.background);if(!typeStyle&&role==='cta')patch.color=ink('#ffffff',input.brand.color);if(role==='cta-background'){const linked=doc.shapeStyles?.find(style=>style.id===b.shapeStyleId);if(linked){result.linkedStyles.push({page:p.name,name:linked.name});return;}patch.fill=input.brand.color;if(contrast(input.brand.color,p.background)<1.5){patch.stroke=ink('#ffffff',p.background);patch.strokeWidth=2;}}}
    if(!Object.keys(patch).length||Object.keys(patch).every(/** Match json.stringify to json.stringify. */ k=>JSON.stringify(b[k])===JSON.stringify(patch[k])))return;
    const state=g.StudioLayers?StudioLayers.layerState(p,b):b;
    if(state.locked){result.locked.push({page:p.name,role});return;}
    result.entries.push({pageId:p.id,pageName:p.name,blockId:b.id,role,before:JSON.stringify(b),patch});
   });
  });return result;
 }
 /** Apply doc and review. Returns length from resolved. */
 function apply(doc,review){
  if(!review.entries.length)throw new Error('There are no editable changes to apply.');
  if(review.brand&&JSON.stringify(doc.brand||{})!==review.brandBefore)throw new Error('Brand settings changed. Preview the update again.');
  const resolved=review.entries.map(/** Build a result with b, patch. */ entry=>{const p=doc.pages.find(/** Match p.id to entry.page id. */ p=>p.id===entry.pageId),b=p?.blocks.find(/** Match b.id to entry.block id. */ b=>b.id===entry.blockId);if(!b||p.campaignGroup!==review.campaignGroup||JSON.stringify(b)!==entry.before||(g.StudioLayers?StudioLayers.layerState(p,b).locked:b.locked))throw new Error('A target layer changed. Preview the update again.');return {b,patch:entry.patch};});
  resolved.forEach(/** Apply clone to this entry. */ ({b,patch})=>Object.assign(b,clone(patch)));if(review.brand)doc.brand=Object.assign({},doc.brand,review.brand);return resolved.length;
 }
 const api={contrast,ink,roles,group,draft,photoPatch,plan,apply};g.StudioWorkflowData=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
