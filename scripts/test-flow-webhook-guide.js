'use strict';
/** Example generation must not copy private values or inherited/prototype keys. */
const assert=require('node:assert/strict');
const guide=require('../js/flow-webhook-guide');
const result=guide.sample('{"customer":{"name":"PRIVATE_NAME","email":"PRIVATE_EMAIL","token":"PRIVATE_TOKEN"},"count":987,"ok":false,"items":[{"text":"PRIVATE_ITEM"}],"__proto__":{"bad":true}}');
assert(!result.includes('PRIVATE'));
const value=JSON.parse(result);
assert.equal(value.customer.name,'Example value');
assert.equal(value.customer.token,undefined);
assert.equal(value.count,1);assert.equal(value.ok,true);
assert.equal(value.items[0].text,'Example value');
assert(!Object.hasOwn(value,'__proto__'));
for(const input of ['bad','null','[]','x'.repeat(16385)])assert.throws(()=>guide.sample(input));
console.log('Flow synthetic webhook guide privacy checks passed');
