'use strict';
const assert=require('node:assert/strict');
const {fingerprint}=require('../src/lib/flowRevision');
const a={nodes:[{id:'t',type:'trigger',config:{}}],edges:[]};
assert.equal(fingerprint(a),fingerprint({edges:[],nodes:[{config:{},type:'trigger',id:'t'}]}));
assert.notEqual(fingerprint(a),fingerprint({...a,name:'Changed'}));
assert.throws(()=>fingerprint(undefined));
console.log('Flow definition fingerprint checks passed');
