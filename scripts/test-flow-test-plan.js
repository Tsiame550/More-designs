'use strict';
/** Test review is descriptive only and must never interpolate private payloads. */
const assert=require('node:assert/strict');
const plan=require('../js/flow-test-plan');
const input={nodes:[{id:'t',type:'trigger'},{id:'s',type:'set'},
 {id:'h',type:'http',config:{body:'PRIVATE_VALUE'}},
 {id:'m',type:'slack_message',label:'Notify team'},
 {id:'g',type:'github_issue'},{id:'a',type:'airtable_create'},{id:'n',type:'notion_page'}]};
const before=JSON.stringify(input),effects=plan.inspect(input);
assert.equal(effects.length,5);
assert.equal(effects[1].label,'Notify team');
assert(!JSON.stringify(effects).includes('PRIVATE_VALUE'));
assert.equal(JSON.stringify(input),before);
assert.deepEqual(plan.inspect({nodes:[{id:'t',type:'trigger'}]}),[]);
console.log('Flow test effect review checks passed');
