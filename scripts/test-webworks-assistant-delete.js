'use strict';
const assert = require('node:assert/strict');
const plans = require('../js/webworks-assistant-plan');
const clone = value => JSON.parse(JSON.stringify(value));
const pageScope = {task:'edit',ids:[],replace:false};
const deletion = (...deleteIds) => ({kind:'proposal',operation:'delete',deleteIds,updates:[],elements:[]});
const source = {
  page:'home',width:1440,height:900,breakpoint:'desktop',html:null,
  order:['logo','nav','placeholder','ref-child','ref-frame'],
  elements:{
    logo:{id:'logo',type:'text',text:'Logo'},
    nav:{id:'nav',type:'frame',label:'Navigation',x:0,y:0,width:1440,height:80,fill:'#ffdd00',children:[
      {id:'unused',type:'text',label:'Unused label',text:'[REMOVE]',x:400,y:20,width:80,height:30},
      {id:'keep',type:'text',label:'Keep label',text:'Accounts',x:500,y:20,width:80,height:30},
      {id:'section',type:'frame',label:'Inner section',children:[{id:'nested',type:'text',text:'Nested copy'}]},
    ]},
    placeholder:{id:'placeholder',type:'text',label:'Placeholder',text:'[REMOVE]'},
    'ref-child':{id:'ref-child',type:'text',text:'Referenced child'},
    'ref-frame':{id:'ref-frame',type:'frame',children:['ref-child']},
  },
  links:[
    {id:'outgoing',sourceId:'unused',targetFrameId:'ref-frame'},
    {id:'incoming',sourceId:'logo',scrollTargetId:'unused'},
    {id:'validation',sourceId:'logo',validationTargetId:'unused'},
    {id:'keep-link',sourceId:'logo',targetFrameId:'ref-frame'},
    {id:'other-page',sourceId:'logo',targetPageId:'unused'},
  ],
};
const before = JSON.stringify(source);
const preview=plans.prepare(deletion('unused','placeholder'),source,pageScope,'test');
assert.equal(JSON.stringify(source),before,'preparing deletion cannot mutate the source');
assert.equal(preview.draft.elements.placeholder,undefined);
assert(!preview.draft.order.includes('placeholder'));
assert.deepEqual(preview.draft.elements.nav.children.map(node=>node.id),['keep','section']);
assert.deepEqual(preview.draft.elements.nav.children[0],source.elements.nav.children[1]);
assert.deepEqual(preview.draft.elements.logo,source.elements.logo);
assert.deepEqual(preview.draft.links.map(link=>link.id),['keep-link','other-page'],'remove layer links without touching page navigation');
assert.deepEqual(new Set(preview.removedIds),new Set(['unused','placeholder']));
assert.equal(preview.changes.length,2);
assert(preview.changes.every(change=>change.label.startsWith('Remove ')));
assert.equal(preview.draft.height,source.height);
const framePreview=plans.prepare(deletion('nav','unused','nested'),source,{...pageScope,ids:['nav']},'frame');
assert.equal(framePreview.draft.elements.nav,undefined);
assert.deepEqual(new Set(framePreview.removedIds),new Set(['nav','unused','keep','section','nested']));
assert.equal(framePreview.changes.length,1,'collapse redundant ancestor/descendant targets in the change list');
const referencePreview=plans.prepare(deletion('ref-child'),source,{...pageScope,ids:['ref-child']},'ref');
assert.equal(referencePreview.draft.elements['ref-child'],undefined);
assert.deepEqual(referencePreview.draft.elements['ref-frame'].children,[],'prune id-reference children');
const referenceParentPreview=plans.prepare(deletion('ref-frame'),source,{...pageScope,ids:['ref-frame']},'ref-parent');
assert.equal(referenceParentPreview.draft.elements['ref-child'],undefined,'deleting a container also removes its referenced descendants');
assert(!referenceParentPreview.draft.order.includes('ref-child'));
for (const task of ['ask','review']) assert.throws(()=>plans.prepare(deletion('unused'),source,{...pageScope,task},'test'),/read-only/);
assert.throws(()=>plans.prepare(deletion('nav'),source,{...pageScope,ids:['unused']},'test'),/scope/,'selecting a child does not authorize deleting its parent');
assert.throws(()=>plans.prepare(deletion('logo'),source,{...pageScope,ids:['nav']},'test'),/scope/);
assert.throws(()=>plans.prepare(deletion('missing'),source,pageScope,'test'),/identified/);
assert.throws(()=>plans.prepare(deletion('unused'),{...source,html:'<p>Imported</p>'},pageScope,'test'),/imported HTML/);
assert.throws(()=>plans.prepare(deletion('unused'),{...source,breakpoint:'mobile'},pageScope,'test'),/device layout is missing/);
for (const protection of [{locked:true},{mainId:'component'},{_isMain:true}]) {
  const locked=clone(source);Object.assign(locked.elements.nav.children[0],protection);
  assert.throws(()=>plans.prepare(deletion('nav'),locked,pageScope,'test'),/locked or linked/,'never delete protected descendants with their parent');
  assert.throws(()=>plans.prepare(deletion('unused'),locked,pageScope,'test'),/locked or linked/);
  assert.doesNotThrow(()=>plans.prepare(deletion('keep'),locked,pageScope,'test'),'an unrelated protected sibling does not block deletion');
}
const editing=clone(source);editing.elements.nav._editing=true;
assert.throws(()=>plans.prepare(deletion('unused'),editing,pageScope,'test'),/Exit group editing/);
assert.throws(()=>plans.prepare(deletion('nav'),editing,pageScope,'test'),/Exit group editing/);
const promoted=clone(source);promoted.elements.temp={id:'temp',type:'text',_groupChild:true,_origChildId:'unused',_groupId:'nav'};promoted.order.push('temp');
assert.throws(()=>plans.prepare(deletion('unused'),promoted,pageScope,'test'),/Exit group editing/,'do not leave a promoted copy that would restore the deleted child');
assert.throws(()=>plans.prepare(deletion('temp'),promoted,pageScope,'test'),/Exit group editing/);
const lockedRef=clone(source);lockedRef.elements['ref-frame'].locked=true;
assert.throws(()=>plans.prepare(deletion('ref-child'),lockedRef,pageScope,'test'),/locked or linked/,'propagate protection through id references even when the child is indexed first');
for (const plan of [deletion(),deletion('unused','unused'),deletion(''),deletion(12),{...deletion('unused'),deleteIds:null},{...deletion('unused'),updates:[{id:'logo',props:{text:'Changed'}}]},{...deletion('unused'),height:1000},{kind:'proposal',operation:'edit',updates:[{id:'logo',props:{text:'Changed'}}],deleteIds:['unused']}]) assert.throws(()=>plans.validateShape(plan));
const cyclic=clone(source);cyclic.elements['ref-child'].children=['ref-frame'];
assert.throws(()=>plans.prepare(deletion('ref-frame'),cyclic,pageScope,'test'),/cycle/);
assert.equal(JSON.stringify(source),before,'successful and rejected previews preserve the original graph');
console.log('Webworks AI deletion: real node removal, nested/reference descendants, scope/lock guards, link cleanup and immutable previews passed');
