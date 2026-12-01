'use strict';
/** Trigger restoration never crosses draft identity or accepts malformed scheduling metadata. */
const assert=require('node:assert/strict');
const {restore}=require('../js/flow-draft-settings');
const raw=JSON.stringify({automationId:'a',trigger_kind:'schedule',schedule_minutes:7});
assert.deepEqual(restore(raw,'a'),{trigger_kind:'schedule',schedule_minutes:7,schedule_rule:null});
assert.equal(restore(raw,'b'),null);
assert.equal(restore(raw,''),null);
for(const value of [null,{}, {automationId:'',trigger_kind:'other'}, {automationId:'',trigger_kind:'schedule',schedule_minutes:0}])assert.equal(restore(JSON.stringify(value)),null);
assert.deepEqual(restore(JSON.stringify({automationId:'',trigger_kind:'webhook'})),{trigger_kind:'webhook',schedule_minutes:null,schedule_rule:null});
const calendar={frequency:'weekly',time:'08:00',timezone:'Africa/Maseru',days:[1,3,5]};
assert.deepEqual(restore(JSON.stringify({automationId:'a',trigger_kind:'schedule',schedule_rule:calendar}),'a'),
  {trigger_kind:'schedule',schedule_minutes:null,schedule_rule:calendar});
assert.equal(restore(JSON.stringify({automationId:'a',trigger_kind:'schedule',schedule_rule:{...calendar,time:'31:00'}}),'a'),null);
console.log('Flow draft trigger metadata restoration passed');
