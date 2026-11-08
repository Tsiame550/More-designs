'use strict';
/* History and manual wiring checks, no browser or database needed. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const history=require('../js/flow-history');
const engine=require('../js/flow-engine');
const connections=require('../js/flow-connections');
const original={
 name:'Test workflow',
 nodes:[{id:'start',type:'trigger',config:{}},{id:'one',type:'set',config:{key:'a',value:'1'}},
   {id:'two',type:'log',config:{message:'hello'}}],
 edges:[{from:'start',to:'one'}]
};
const session=history.create(original,3);
assert.equal(session.canUndo,false);
assert.equal(session.canRedo,false);
const first=JSON.parse(JSON.stringify(original));
first.edges=connections.connect(first,'one','two',undefined,engine);
assert.equal(session.record(first),true);
assert.equal(session.record(first),false,'Duplicate edit must not create a history entry');
assert.equal(session.canUndo,true);
const previous=session.undo();
assert.deepEqual(previous,original);
assert.equal(session.canRedo,true);
const next=session.redo();
assert.deepEqual(next,first);
assert.notEqual(next,first,'History must return defensive snapshots');
next.nodes[1].config.key='modified';
assert.equal(session.undo().nodes[1].config.key,'a');
assert.equal(session.redo().nodes[1].config.key,'a');
session.undo();
const alternative=JSON.parse(JSON.stringify(original));
alternative.nodes[1].label='Renamed';
session.record(alternative);
assert.equal(session.canRedo,false,'Fresh edits invalidate redo');

session.reset(original);
assert.equal(session.canUndo,false);
for(let i=0;i<7;i++){
 const edit=JSON.parse(JSON.stringify(original));
 edit.nodes[1].label='Label '+i;
 session.record(edit);
}
let undos=0;
while(session.canUndo){session.undo();undos++;}
assert.equal(undos,3,'History is bounded to the requested size');

const page=fs.readFileSync(path.resolve(__dirname,'..','flow.html'),'utf8');
for(const id of ['flowUndo','flowRedo'])assert.ok(page.includes('id="'+id+'"'));
assert.match(page,/<script src="\/js\/flow-history\.js"><\/script>/);
assert.match(page,/editHistory\.record\(flow\)/);
assert.match(page,/editHistory\.reset\(flow\)/);
assert.match(page,/data-remove/);
assert.match(page,/path\.addEventListener\('click'/);
for(const part of page.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g))
 if(part[1].trim())new Function(part[1]);
console.log('MORE Flow undo/redo and wire selection checks passed.');
