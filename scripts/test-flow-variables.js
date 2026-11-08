'use strict';
/* MORE Flow variable picker checks. No browser or provider accounts needed. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vars=require('../js/flow-variables');
const graph={
 nodes:[
  {id:'start',type:'trigger',config:{}},
  {id:'set',type:'set',label:'Customer',config:{key:'customer',value:'{{name}}'}},
  {id:'condition',type:'condition',config:{field:'customer',operator:'exists'}},
  {id:'yes',type:'log',config:{message:'{{customer}}'}},
  {id:'no',type:'log',config:{message:'No customer'}},
  {id:'later',type:'set',config:{key:'future_value',value:'other'}},
  {id:'secret',type:'http',config:{output:'http_result'}},
 ],
 edges:[
  {from:'start',to:'set'},{from:'set',to:'condition'},
  {from:'condition',to:'yes',branch:'true'},
  {from:'condition',to:'no',branch:'false'},
  {from:'yes',to:'later'},{from:'later',to:'secret'},
 ]
};
const suggested=vars.suggestions(graph,'yes',{name:'Alex',order_id:52,'__proto__':'bad'});
assert.deepEqual(suggested.map(x=>x.path),['customer','name','order_id']);
assert.equal(suggested.find(x=>x.path==='customer').source,'Customer');
assert.ok(!suggested.some(x=>x.path==='future_value'));
assert.ok(!suggested.some(x=>x.path==='http_result'));
assert.ok(!suggested.some(x=>x.path==='__proto__'));
assert.deepEqual(vars.suggestions(graph,'start',{name:'Alex'}).map(x=>x.path),['name']);
assert.equal(vars.insert('Hello world','{{name}}',6,11),'Hello {{name}}');
assert.equal(vars.insert('Hi','{{name}}',2,2),'Hi{{name}}');
assert.equal(graph.nodes[1].config.key,'customer','No mutation');
const html=fs.readFileSync(path.join(__dirname,'..','flow.html'),'utf8');
assert.match(html,/<script src="\/js\/flow-variables\.js"><\/script>/);
assert.match(html,/MoreFlowVariables\.suggestions\(flow,n\.id,input\)/);
assert.match(html,/MoreFlowVariables\.insert/);
assert.match(html,/fieldEl\.dispatchEvent\(new Event\('input'/);
for(const part of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g))
 if(part[1].trim())new Function(part[1]);
console.log('MORE Flow variable picker checks passed.');
