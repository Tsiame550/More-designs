/* MORE Flow unit checks; run: node scripts/test-flow-engine.js */
const assert = require('node:assert/strict');
const engine = require('../js/flow-engine.js');
const example = () => ({
  name:'Example',
  nodes:[
    {id:'start',type:'trigger',config:{}},
    {id:'set',type:'set',config:{key:'customer',value:'{{name}}'}},
    {id:'check',type:'condition',config:{field:'customer',operator:'exists'}},
    {id:'yes',type:'log',config:{message:'Welcome {{customer}}'}},
    {id:'no',type:'log',config:{message:'No name'}}
  ],
  edges:[
    {from:'start',to:'set'},{from:'set',to:'check'},
    {from:'check',to:'yes',branch:'true'},
    {from:'check',to:'no',branch:'false'}
  ]
});
async function main(){
  const flow=example();
  engine.validate(flow);
  const a=await engine.run(flow,{name:'Alex'});
  assert.equal(a.status,'success');
  assert.deepEqual(a.logs,['Welcome Alex']);
  assert.equal(a.data.customer,'Alex');
  const b=await engine.run(flow,{});
  assert.equal(b.status,'success');
  assert.deepEqual(b.logs,['No name']);
  const c=example();c.edges.push({from:'yes',to:'set'});
  assert.throws(()=>engine.validate(c),/cycle|incoming/);
  const d=example();d.edges.pop();
  assert.throws(()=>engine.validate(d),/disconnected/);
  assert.doesNotThrow(()=>engine.validate(d,{allowDisconnected:true}));
  const e=example();e.edges=d.edges.slice(0,2);
  assert.throws(()=>engine.validate(e),/disconnected/);
  assert.doesNotThrow(()=>engine.validate(e,{allowDisconnected:true}));
  assert.equal(engine.interpolate('Hello {{profile.name}}',{profile:{name:'Jo'}}),'Hello Jo');
  assert.equal(engine.interpolate('{{__proto__.polluted}}',{}),'');
  const f=example();f.nodes[1].config.key='__proto__';
  const bad=await engine.run(f,{name:'Test'});
  assert.equal(bad.status,'failed');
  assert.equal({}.polluted,undefined);
  console.log('MORE Flow engine: all checks passed');
}
main().catch(err=>{console.error(err);process.exitCode=1});
