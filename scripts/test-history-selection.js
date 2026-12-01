'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
/** Create an isolated editor state for selection/history workflows. */
function fresh(){const box={console,setTimeout,clearTimeout,performance,window:{},document:{readyState:'complete',/** Ignore browser listeners in model-only workflows. */ addEventListener(){}}};box.window=box;vm.runInNewContext(fs.readFileSync('js/state.js','utf8')+'\nthis.State=State;',box);return box.State;}
/** Return an ordinary array for comparing selections across VM boundaries. */
function selected(state){return [...state.getSelectedIds()];}

const state=fresh(),a=state.addElement({type:'rect',x:10,width:50,height:50}),b=state.addElement({type:'rect',x:100,width:50,height:50});
state.setSelectedIds([a.id,b.id]);state.updateElement(a.id,{x:20});assert.equal(state.undo(),true);assert.deepEqual(selected(state),[a.id,b.id]);assert.equal(state.get('selectedElementId'),b.id);assert.equal(state.redo(),true);assert.deepEqual(selected(state),[a.id,b.id]);assert.equal(state.getElement(a.id).x,20);
state.setSelectedIds([a.id,b.id]);state.updateElement(b.id,{y:70});state.selectElement(a.id);state.undo();assert.deepEqual(selected(state),[a.id,b.id]);state.redo();assert.deepEqual(selected(state),[a.id],'redo restores the selection present before undo');

const grouping=fresh(),g1=grouping.addElement({type:'rect',x:0,width:50,height:50}),g2=grouping.addElement({type:'rect',x:100,width:50,height:50});grouping.setSelectedIds([g1.id,g2.id]);const group=grouping.groupElements([g1.id,g2.id]);assert.deepEqual(selected(grouping),[group.id]);grouping.undo();assert.deepEqual(selected(grouping),[g1.id,g2.id]);grouping.redo();assert.deepEqual(selected(grouping),[group.id]);

const copies=fresh(),s1=copies.addElement({type:'rect',width:50,height:50}),s2=copies.addElement({type:'rect',x:100,width:50,height:50});copies.setSelectedIds([s1.id,s2.id]);const duplicates=copies.duplicateElements([s1.id,s2.id]);copies.setSelectedIds([...duplicates].map(/** Select the newly duplicated layer roots. */ item=>item.id));copies.undo();assert.deepEqual(selected(copies),[s1.id,s2.id]);copies.redo();assert.deepEqual(selected(copies),[...duplicates].map(/** Redo must restore the duplication result selection. */ item=>item.id));

const deletion=fresh(),deleted=deletion.addElement({type:'rect',width:50,height:50});deletion.selectElement(deleted.id);deletion.deleteElement(deleted.id);deletion.selectElement(null);deletion.undo();assert.deepEqual(selected(deletion),[deleted.id]);deletion.redo();assert.deepEqual(selected(deletion),[]);

const legacy=fresh(),old=legacy.addElement({type:'rect',width:50,height:50});legacy.selectElement(old.id);legacy.updateElement(old.id,{x:30});delete legacy.get('history').past.at(-1).selection;legacy.undo();assert.deepEqual(selected(legacy),[old.id]);legacy.updateElement(old.id,{x:40});legacy.get('history').past.at(-1).selection={ids:['missing',old.id,old.id],primary:'missing'};legacy.undo();assert.deepEqual(selected(legacy),[old.id]);assert.equal(legacy.get('selectedElementId'),old.id);

const pages=fresh();pages.initPages();const firstPage=pages.getActivePageId(),p1=pages.addElement({type:'rect',width:50,height:50}),p2=pages.addElement({type:'rect',x:100,width:50,height:50});pages.setSelectedIds([p1.id,p2.id]);pages.updateElement(p1.id,{x:20});const second=pages.addPage('Second');pages.switchPage(second.id);const other=pages.addElement({type:'rect',width:20,height:20});pages.selectElement(other.id);pages.switchPage(firstPage);pages.undo();assert.deepEqual(selected(pages),[p1.id,p2.id]);assert.equal(selected(pages).includes(other.id),false);
console.log('History selection: multi-selection/primary restoration, changed selection on redo, grouping, deletion, legacy/missing IDs and page isolation passed');
