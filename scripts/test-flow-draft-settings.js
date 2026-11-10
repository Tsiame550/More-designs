'use strict';
/** Trigger restoration never crosses draft identity or accepts malformed scheduling metadata. */
const assert=require('node:assert/strict');
const {restore}=require('../js/flow-draft-settings');
const raw=JSON.stringify({automationId:'a',trigger_kind:'schedule',schedule_minutes:7});
assert.deepEqual(restore(raw,'a'),{trigger_kind:'schedule',schedule_minutes:7});
assert.equal(restore(raw,'b'),null);
assert.equal(restore(raw,''),null);
for(const value of [null,{}, {automationId:'',trigger_kind:'other'}, {automationId:'',trigger_kind:'schedule',schedule_minutes:0}])assert.equal(restore(JSON.stringify(value)),null);
assert.deepEqual(restore(JSON.stringify({automationId:'',trigger_kind:'webhook'})),{trigger_kind:'webhook',schedule_minutes:null});
console.log('Flow draft trigger metadata restoration passed');
