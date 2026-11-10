'use strict';
/** Publication comparison must ignore JSONB key order but preserve content and trigger changes. */
const assert=require('node:assert/strict');
const {matches}=require('../js/flow-publication');
const definition={name:'Synthetic',nodes:[{id:'start',type:'trigger',config:{}}],edges:[]};
const saved={definition:JSON.parse(JSON.stringify(definition)),trigger_kind:'manual'};
assert.equal(matches(saved,definition,{trigger_kind:'manual'}),true);
assert.equal(matches({...saved,definition:{edges:[],nodes:[{config:{},type:'trigger',id:'start'}],name:'Synthetic'}},definition,{trigger_kind:'manual'}),true);
assert.equal(matches(saved,{...definition,name:'Unpublished'},{trigger_kind:'manual'}),false);
assert.equal(matches(saved,definition,{trigger_kind:'webhook'}),false);
assert.equal(matches({...saved,trigger_kind:'schedule',schedule_minutes:5},definition,{trigger_kind:'schedule',schedule_minutes:10}),false);
assert.equal(matches(null,definition,{trigger_kind:'manual'}),false);
console.log('Flow publication comparisons passed');
