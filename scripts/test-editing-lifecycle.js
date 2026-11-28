'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const sandbox={console,setTimeout,clearTimeout,performance,document:{readyState:'complete',addEventListener(){}}};sandbox.window=sandbox;
sandbox.FrameEdit=require('../js/frame-edit');sandbox.LayerActions=require('../js/layer-actions');
vm.runInNewContext(fs.readFileSync('js/state.js','utf8')+';this.State=State;',sandbox);const state=sandbox.State;
const root=state.addElement({type:'frame',children:[{id:'inside',type:'text',x:10,y:10,width:100,height:30,text:'Inside'}],responsive:{mobile:{children:[{id:'phone-only',type:'text',x:10,y:10,width:100,height:30,text:'Phone'}]}}});
const other=state.addElement({type:'rect',text:'Second'}),locked=state.addElement({type:'rect',locked:true,link:'#more-inside'});
state.addProtoLink({sourceId:'inside',action:'scroll',scrollTargetId:other.id});state.addProtoLink({sourceId:other.id,action:'scroll',scrollTargetId:'phone-only'});state.addProtoLink({sourceId:locked.id,action:'scroll',scrollTargetId:locked.id});
state.setSelectedIds([root.id,other.id,locked.id]);const before=JSON.stringify(state.peekElements()),links=JSON.stringify(state.getProtoLinks());
state.deleteElements([root.id,other.id,locked.id]);assert(!state.getElement(root.id));assert(!state.getElement(other.id));assert(state.getElement(locked.id),'locked selection survives');assert.equal(state.getProtoLinks().length,1);assert.equal(state.getElement(locked.id).link,null,'surviving anchors to deleted layers are cleared');
state.undo();assert.equal(JSON.stringify(state.peekElements()),before,'one Undo restores every deleted root');assert.equal(JSON.stringify(state.getProtoLinks()),links);assert.equal(state.getSelectedIds().length,3);
state.redo();assert(!state.getElement(root.id));assert.equal(state.getProtoLinks().length,1);
state.undo();state.deleteElement(root.id);assert.equal(state.getProtoLinks().length,1,'single deletion clears nested and device-only interaction targets');state.undo();assert.equal(JSON.stringify(state.getProtoLinks()),links);
// Removing the open legacy group never leaves temporary children behind.
const group=state.addElement({type:'group',children:[{id:'legacy-copy',type:'text',x:10,y:10,width:100,height:30,text:'Grouped'}]});
assert(state.enterGroupEdit(group.id));state.deleteElement(group.id);assert.equal(state.getActiveGroupId(),null);assert(!Object.values(state.peekElements()).some(n=>n._groupChild));state.undo();assert(state.getElement(group.id));
// Clear is explicitly allowed to include locked layers and remains one transaction.
const clearBefore=JSON.stringify(state.peekElements()),clearLinks=JSON.stringify(state.getProtoLinks());
state.pushHistory({includeProtoLinks:true});state.runWithoutHistory(()=>state.deleteElements(state.getLayerOrder(),{force:true}));assert.equal(state.getLayerOrder().length,0);state.undo();assert.equal(JSON.stringify(state.peekElements()),clearBefore);assert.equal(JSON.stringify(state.getProtoLinks()),clearLinks);
const form=state.addElement({type:'form-container',formName:'enquiry'}),anchor=state.addElement({type:'text',link:'#enquiry'});state.deleteElement(form.id);assert.equal(state.getElement(anchor.id).link,null);state.undo();assert.equal(state.getElement(anchor.id).link,'#enquiry');
// Deletion also clears anchors outside the open nested target on Mobile.
state.set('activeBreakpointId','mobile');
const editing=state.addElement({type:'frame',x:0,y:0,width:400,height:300,children:[{id:'surviving-anchor',type:'text',link:'#more-deleted-copy',text:'Jump',x:10,y:10,width:100,height:30},{id:'nested-target',type:'frame',x:10,y:60,width:300,height:180,children:[{id:'deleted-copy',type:'text',text:'Remove',x:10,y:10,width:100,height:30}]}]});
assert(state.enterFrameEdit(editing.id));const nestedProxy=Object.values(state.peekElements()).find(n=>n._origChildId==='nested-target');assert(state.enterFrameEdit(nestedProxy.id));
const deleteProxy=Object.values(state.peekElements()).find(n=>n._origChildId==='deleted-copy');state.deleteElement(deleteProxy.id);
const editedDoc=state.captureDocument();assert.equal(editedDoc.elements[editing.id].responsive.mobile.children[0].link,null,'active device snapshot cannot bring back a broken anchor');state.exitGroupEdit();state.undo();assert.equal(state.getElement(editing.id).children[0].link,'#more-deleted-copy');
// A nested frame that only exists on Mobile is still manually editable.
const frames=sandbox.FrameEdit,actions=sandbox.LayerActions;
const base={id:'page',type:'frame',x:0,y:0,width:500,height:400,children:[{id:'desktop-label',type:'text',x:20,y:20,width:200,height:40,text:'Desktop'}],responsive:{mobile:{width:300,children:[{id:'phone-frame',type:'frame',x:20,y:80,width:250,height:150,children:[{id:'phone-copy',type:'text',x:12,y:16,width:220,height:40,text:'Phone original'}]}]}}};
const view={...base,...base.responsive.mobile},geometry=actions.describe({elements:{page:view},order:['page']});
const opened=frames.open({page:base},'page','phone-frame','mobile',view,geometry);assert(opened,'device-only nested frame can be entered');
opened.elements[opened.ids[0]].text='Phone edited';const saved=frames.commit(opened.elements,opened.session);
assert.equal(saved.page.children[0].text,'Desktop');assert.equal(saved.page.responsive.mobile.children[0].children[0].text,'Phone edited');
assert(!Object.values(saved).some(n=>n._groupChild));
console.log('Editing lifecycle: atomic deletion, lock protection, nested/device interaction cleanup, exact Undo/Redo and device-only nested editing passed');
