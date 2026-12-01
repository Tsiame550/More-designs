'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {validate,nextOccurrence}=require('../src/lib/flowCalendar');
const maseru={frequency:'daily',time:'08:00',timezone:'Africa/Maseru',days:[]};
assert.deepEqual(validate(maseru),{...maseru,dayOfMonth:null});
assert.equal(nextOccurrence(maseru,Date.UTC(2026,10,10,5,0)),'2026-11-10T06:00:00.000Z');
assert.equal(nextOccurrence(maseru,Date.UTC(2026,10,10,6,0)),'2026-11-11T06:00:00.000Z');
assert.equal(nextOccurrence({...maseru,frequency:'weekly',days:[1]},Date.UTC(2026,10,10,5,0)),
 '2026-11-16T06:00:00.000Z');
assert.equal(nextOccurrence({...maseru,frequency:'weekly',days:[2,4]},Date.UTC(2026,10,10,7,0)),
 '2026-11-12T06:00:00.000Z');
const monthly={frequency:'monthly',time:'08:00',timezone:'Africa/Maseru',days:[],dayOfMonth:1};
assert.equal(nextOccurrence(monthly,Date.UTC(2026,10,10,5,0)),'2026-12-01T06:00:00.000Z');
assert.throws(()=>validate({...monthly,dayOfMonth:31}));
// Spring-forward: nonexistent 02:30 is skipped, rather than silently shifted.
const newYork={frequency:'daily',time:'02:30',timezone:'America/New_York',days:[]};
assert.equal(nextOccurrence(newYork,Date.UTC(2026,2,8,3,0)),
 '2026-03-09T06:30:00.000Z');
// Fall-back: repeated local time must not schedule twice on the same day.
const fall={frequency:'daily',time:'01:30',timezone:'America/New_York',days:[]};
const first=nextOccurrence(fall,Date.UTC(2026,10,1,4,0));
assert.equal(first,'2026-11-01T05:30:00.000Z');
assert.equal(nextOccurrence(fall,Date.UTC(2026,10,1,5,31),first),
 '2026-11-02T06:30:00.000Z');
for(const invalid of [
 {...maseru,time:'25:15'}, {...maseru,timezone:'Invalid/Zone'},
 {...maseru,frequency:'weekly',days:[]},
 {...maseru,frequency:'weekly',days:[1,1]},
 {...maseru,frequency:'weekly',days:[-1]}
])assert.throws(()=>validate(invalid));
const source=fs.readFileSync(path.join(__dirname,'../src/lib/flowAutomations.js'),'utf8');
assert.match(source,/ADD COLUMN IF NOT EXISTS schedule_rule JSONB/);
assert.match(source,/calendar\.nextOccurrence\(row\.schedule_rule/);
const client=fs.readFileSync(path.join(__dirname,'../js/flow-cloud.js'),'utf8');
const editor=fs.readFileSync(path.join(__dirname,'../flow.html'),'utf8');
for(const id of ['scheduleStyle','scheduleFrequency','scheduleTime','scheduleTimezone','scheduleWeekdays','scheduleDayOfMonth'])
 assert.match(editor,new RegExp('id="'+id+'"'));
assert.match(client,/function loadSchedule/);
assert.match(client,/function showScheduleControls/);
new Function(client);
console.log('MORE Flow calendar scheduling checks passed.');
