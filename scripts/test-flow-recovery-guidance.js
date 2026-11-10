'use strict';
/** Recovery guidance never reflects raw provider text or claims a retry is harmless. */
const assert=require('node:assert/strict');
const recovery=require('../js/flow-recovery');
const run={error:'PRIVATE_PROVIDER_VALUE',result:{events:[
 {nodeId:'sent',type:'slack_message',status:'success'},
 {nodeId:'failed',type:'http',status:'error',error:'Step timed out'}]}};
const result=recovery.inspect(run);
assert.equal(result.nodeId,'failed');
assert.equal(result.completedActions,1);
assert.match(result.advice,/may have completed/);
assert.match(result.risk,/repeat/);
assert(!JSON.stringify(result).includes('PRIVATE_PROVIDER_VALUE'));
for(const category of ['Connection authorization failed','Service rate limit reached','Service rejected the request','Connected service unavailable','Network request failed'])
 assert.notEqual(recovery.inspect({error:category}).advice,recovery.inspect({}).advice);
const unknown=recovery.inspect({result:{events:[{nodeId:'<unsafe>',status:'error',error:'PRIVATE'}]}});
assert.equal(unknown.nodeId,null);
assert.match(unknown.risk,/may still have reached/);
assert(!JSON.stringify(unknown).includes('PRIVATE'));
assert.equal(recovery.inspect({result:{events:[{type:'set',status:'success'}]}}).completedActions,0);
console.log('Flow recovery advice and retry-risk checks passed');

assert.match(recovery.inspect({error:'Worker execution interrupted'}).advice,/not resume automatically/);

assert.match(recovery.inspect({error:'Workflow definition changed before execution'}).advice,/stopped before executing actions/);
