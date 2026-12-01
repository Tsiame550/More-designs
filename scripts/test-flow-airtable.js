/* MORE Flow Airtable integration tests.
 * node scripts/test-flow-airtable.js
 * Provider requests are mocked: no Airtable records are created.
 */
'use strict';
const assert=require('node:assert/strict');
const {createRecord}=require('../src/lib/flowAirtable');
const engine=require('../js/flow-engine');
const base='app1234567890ABCD',table='tbl1234567890ABCD';
async function main(){
  let calls=0,last;
  const deps={rateLimiter:{acquire:async()=>{},cooldown:async()=>{}},
    allowlist:'api.airtable.com',
    lookup:async()=>[{address:'8.8.8.8',family:4}],
    bearerHeader:async(user,id,hostname)=>{
      assert.equal(user,'user-1');assert.equal(id,'credential-1');
      assert.equal(hostname,'api.airtable.com');return 'Bearer test-value';
    },
    fetch:async(url,options)=>{
      calls++;last={url,options};
      return {ok:true,status:200,headers:{get:()=>null},
        body:new Response(JSON.stringify({id:'rec1234567890ABCD',fields:{Name:'Ada'}})).body};
    }
  };
  const node={id:'record',type:'airtable_create',config:{
    credential_id:'credential-1',base_id:base,table_id:table,
    fields:'{"Name":"{{name}}","Score":42}',output:'created'
  }};
  const workflow={nodes:[{id:'start',type:'trigger',config:{}},node,
    {id:'log',type:'log',config:{message:'Record {{created.id}}'}}],
    edges:[{from:'start',to:'record'},{from:'record',to:'log'}]};
  engine.validate(workflow);
  const done=await engine.run(workflow,{name:'Ada'},{
    airtableCreate:(n,data,interpolate)=>createRecord('user-1',n,data,interpolate,deps)
  });
  assert.equal(done.status,'success');
  assert.deepEqual(done.logs,['Record rec1234567890ABCD']);
  assert.equal(last.url,'https://api.airtable.com/v0/'+base+'/'+table);
  assert.equal(last.options.method,'POST');
  assert.equal(last.options.redirect,'error');
  assert.equal(last.options.headers.authorization,'Bearer test-value');
  assert.deepEqual(JSON.parse(last.options.body),{fields:{Name:'Ada',Score:42}});
  // Quotes/newlines in input values must stay valid JSON, not alter its structure.
  const quoted='Ada "The Analyst"\\nNext line';
  const quotedResult=await engine.run(workflow,{name:quoted},{
    airtableCreate:(n,data,interpolate)=>createRecord('user-1',n,data,interpolate,deps)
  });
  assert.equal(quotedResult.status,'success');
  assert.deepEqual(JSON.parse(last.options.body).fields,{
    Name:quoted,Score:42
  });
  // Nested field values are interpolated without changing their JSON type.
  await createRecord('user-1',{config:{...node.config,
    fields:'{"Name":"{{name}}","Meta":{"Note":"{{name}}","Valid":true}}'
  }},{name:quoted},engine.interpolate,deps);
  assert.deepEqual(JSON.parse(last.options.body).fields,{
    Name:quoted,Meta:{Note:quoted,Valid:true}
  });
  const offline=await engine.run(workflow,{name:'Ada'});
  assert.equal(offline.status,'failed');
  assert.match(offline.error,/cloud execution/);
  const count=calls;
  for(const invalid of [
    {...node.config,base_id:'../other'},
    {...node.config,table_id:'https://evil.com'},
    {...node.config,fields:'[]'},
    {...node.config,fields:'{}'},
    {...node.config,fields:'{"__proto__":"bad"}'}
  ]){
    await assert.rejects(()=>createRecord('user-1',{config:invalid},{name:'Ada'},engine.interpolate,deps));
  }
  assert.equal(calls,count,'Bad inputs must not call the API');
  const unsafe=await engine.run({nodes:[workflow.nodes[0],
    {...node,config:{...node.config,output:'bad key'}}],edges:[{from:'start',to:'record'}]}, {}, {
    airtableCreate:()=>{calls++;throw Error('unexpected provider call');}
  });
  assert.equal(unsafe.status,'failed');assert.equal(calls,count);
  await assert.rejects(()=>createRecord('user-1',node,{name:'Ada'},engine.interpolate,{
    ...deps,lookup:async()=>[{address:'127.0.0.1',family:4}]
  }),/blocked address/);
  console.log('MORE Flow Airtable integration checks passed.');
}
main().catch(err=>{console.error(err);process.exitCode=1});
