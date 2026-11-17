'use strict';
const assert = require('node:assert/strict');
const scene = require('../js/webworks-assistant-context');
const visual = require('../src/lib/webworksAssistantVisual');
const source = {page:'test',width:1440,height:900,breakpoint:'desktop',elements:{},order:[]};
for (let i=0;i<260;i++) {
  const id='layer-'+i;
  source.order.push(id);
  source.elements[id]={id,type:'text',label:'Layer '+i,text:'A different piece of copy '+i,x:i*8,y:i*3,width:100,height:30,fontSize:16};
}
source.elements['layer-259']={id:'layer-259',type:'frame',label:'Gallery Panel',x:1000,y:700,width:400,height:200,locked:true,children:[{id:'nested-title',type:'text',label:'Nested title',text:'A considered layout',x:12,y:18,width:180,height:40}]};
const before=JSON.stringify(source);
const scoped=scene.build(source,{scope:{task:'edit',ids:['nested-title'],replace:false},selectedIds:['nested-title'],pageName:'Work',pages:[{id:'test',name:'Work'}],assets:[{id:'photo',name:'Uploaded photograph',src:'https://private.example/secret?token=do-not-send',width:400,height:300}]});
assert.equal(scoped.elements[0].id,'nested-title','selection survives truncation of a large scene');
assert.equal(scoped.elements[0].locked,true,'inherit parent locks');
assert.equal(scoped.elements[0].coordinateSpace,'parent');
assert.deepEqual(scoped.elements[0].bounds,{x:1012,y:718,width:180,height:40});
const rotatedScene = {width:1440,height:900,order:['parent'],elements:{parent:{id:'parent',type:'frame',x:800,y:300,width:200,height:200,rotation:90,autoLayout:{enabled:true,direction:'row',gap:12,padding:{left:16}},children:[{id:'nested',type:'rect',x:10,y:20,width:40,height:20}]}}};
const rotatedContext = scene.build(rotatedScene,{scope:{task:'edit',ids:['nested']}});
const nestedContext = rotatedContext.elements.find(row=>row.id==='nested');
assert.equal(nestedContext.layoutManaged,true);
assert.equal(nestedContext.boundsMode,'visual');
assert.equal(nestedContext.worldRotation,90);
assert.equal(nestedContext.bounds.x,960); assert.equal(nestedContext.bounds.y,310);
assert(Math.abs(nestedContext.bounds.width-20)<1e-8); assert(Math.abs(nestedContext.bounds.height-40)<1e-8);
assert.equal(rotatedContext.elements.find(row=>row.id==='parent').autoLayout.gap,12);
assert(scoped.elements.some(row=>row.id==='layer-259'),'include selection ancestry');
assert.equal(scoped.selection[0].parentId,'layer-259');
assert.equal(scoped.scene.totalLayers,261);
assert.equal(scoped.truncated,true);
assert(scoped.elements.length<=180);
assert(!JSON.stringify(scoped).includes('private.example'),'asset inventory must not leak source URLs');
assert.equal(JSON.stringify(source),before,'building context must not modify the canvas');
const named=scene.build(source,{scope:{task:'review',ids:[],replace:false},request:'Review the Gallery Panel'});
assert(named.elements.some(row=>row.id==='layer-259'),'named targets outside the first layers remain available');
const resolved=scene.build(source,{scope:{task:'review',ids:[],replace:false},selectedIds:['layer-0'],resolve:el=>({...el,fontSize:32})});
assert.equal(resolved.elements[0].fontSize,32,'use active breakpoint appearance');
const linked=scene.build({page:'linked',width:500,height:500,order:['instance'],elements:{instance:{id:'instance',type:'rect',mainId:'component',x:0,y:0,width:100,height:50}}},{scope:{task:'edit',ids:['instance'],replace:false},resolve:el=>({id:el.id,type:el.type,x:0,y:0,width:100,height:50})});
assert.equal(linked.elements[0].locked,true,'resolving appearance must not discard source component protection');
const editing=JSON.parse(JSON.stringify(source));editing.elements['layer-259'].locked=false;editing.elements['layer-259']._editing=true;
assert.equal(scene.build(editing,{scope:{task:'edit',ids:['nested-title'],replace:false}}).elements[0].locked,true,'active group-edit protection reaches descendants in context');
const referenced={page:'refs',width:500,height:500,order:['child','parent'],elements:{child:{id:'child',type:'text',x:140,y:160,width:50,height:30},parent:{id:'parent',type:'frame',x:100,y:100,width:200,height:200,children:['child']}}};
const refs=scene.build(referenced,{scope:{task:'edit',ids:['child'],replace:false}});
assert.equal(refs.elements[0].parentId,'parent');
assert.equal(refs.elements[0].coordinateSpace,'page');
assert.equal(refs.elements[0].bounds.x,140,'id-reference children already use page coordinates');
for(const row of Object.values(source.elements)) row.text='Long document copy. '.repeat(500);
const bounded=scene.build(source,{scope:{task:'edit',ids:['layer-258'],replace:false}});
assert.equal(bounded.elements[0].id,'layer-258');
assert(bounded.truncated);
assert(JSON.stringify(bounded).length<180000,'context stays within the API budget');

const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==';
const image={label:'Whole canvas',mimeType:'image/png',data:png,width:1,height:1,bounds:{x:0,y:0,width:1440,height:900}};
const normalized=visual.normalize({status:'available',images:[image]});
assert.equal(normalized.images.length,1);
assert.equal(visual.metadata(normalized).images[0].data,undefined,'binary data stays outside textual context');
assert.equal(visual.content('context',normalized,true)[1].type,'image');
assert.equal(visual.content('context',normalized,false)[1].image_url.url,'data:image/png;base64,'+png);
assert.equal(visual.content('context',visual.normalize(),true),'context');
const invalid = value => assert.throws(()=>visual.normalize(value),error=>error.status===400);
for(const change of [
  {mimeType:'image/svg+xml'}, {data:'https://example.com/image.png'}, {data:'A'.repeat(1400004)},
  {width:2}, {data:Buffer.from('not an image').toString('base64')},
  {bounds:{x:-1,y:0,width:100,height:100}}, {bounds:{x:0,y:0,width:Infinity,height:100}},
]) invalid({status:'available',images:[{...image,...change}]});
invalid({status:'available',images:[]});
invalid({status:'unavailable',images:[image]});
invalid({status:'available',images:[image,image,image]});
const huge=Buffer.from(png,'base64');huge.writeUInt32BE(5000,16);
invalid({status:'available',images:[{...image,data:huge.toString('base64'),width:5000}]});
console.log('Webworks AI context: selection, ancestry, bounds, named targets, context budgets, immutable scenes and bounded inline image validation passed');
