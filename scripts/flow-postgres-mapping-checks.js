'use strict';
/** Persistent mapping definitions and the actual worker execution path, with synthetic HTTP. */
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const dns=require('node:dns').promises;
const express=require('express');
const {once}=require('node:events');
module.exports=async function checks({db,flow,jobs}){
 assert.equal(process.env.MORE_FLOW_TEST_ISOLATED,'1');
 const address=new URL(process.env.DATABASE_URL);assert.equal(address.hostname,'127.0.0.1');assert.equal(address.pathname,'/more_flow_test');
 const owner='mapping-owner',other='mapping-other';
 const nativeFetch=global.fetch,nativeLookup=dns.lookup;let server,calls=0,body;
 const map=(field,path,sourcePath,transform='identity',node='start',expected)=>({target:{field,path,...(expected?{expected_type:expected}:{})},
  source:{node_id:node,path:sourcePath},transform,required:true});
 const definition={name:'Mapped worker',nodes:[{id:'start',type:'trigger',config:{}},
  {id:'count',type:'set',config:{key:'count',value:'',field_mappings:[map('value',[],['quantity'],'number')]}},
  {id:'send',type:'http',config:{url:'https://example.invalid/mapped',body:'{}',output:'response',field_mappings:[
   map('body',['Count'],[],'identity','count','number'),map('body',['Enabled'],['active'],'boolean'),
   map('body',['Customer name'],['customer','Full name']),map('body',['Literal'],['literal'])]}}],
  edges:[{from:'start',to:'count'},{from:'count',to:'send'}]};
 const parsed=row=>typeof row.payload==='string'?JSON.parse(row.payload):row.payload;
 const asRunning=async id=>{
  await db.run("UPDATE jobs SET status='running',attempts=1 WHERE id=?",[id]);
  const row=await db.get('SELECT * FROM jobs WHERE id=?',[id]);return {...row,payload:parsed(row)};
 };
 try{
  for(const id of [owner,other])await db.run('INSERT INTO users(id,email) VALUES(?,?)',[id,id+'@example.invalid']);
  const created=await flow.create(owner,{name:'Mapped worker',trigger_kind:'manual',definition});
  const automation=created.automation;
  assert.deepEqual(automation.definition.nodes[2].config.field_mappings,definition.nodes[2].config.field_mappings);
  dns.lookup=async()=>[{address:'8.8.8.8'}];
  global.fetch=async(endpoint,options)=>{
   assert.equal(endpoint,'https://example.invalid/mapped');calls++;body=JSON.parse(options.body);
   return new Response(JSON.stringify({ok:true,id:'PRIVATE_PROVIDER_ID'}));
  };
  const event={quantity:'0',active:'false',customer:{'Full name':'PRIVATE_CUSTOMER_NAME'},literal:'{{quantity}}'};
  const job=await flow.enqueueRun(automation,event);
  const result=await flow.execute(await asRunning(job.id));
  assert.equal(calls,1);assert.deepEqual(body,{Count:0,Enabled:false,'Customer name':'PRIVATE_CUSTOMER_NAME',Literal:'{{quantity}}'});
  assert(result.fields.some(field=>field.field==='count'&&field.type==='number'));
  assert(!JSON.stringify(result).includes('PRIVATE'));
  await jobs.complete(job.id,result);
  assert.equal('input' in parsed(await db.get('SELECT payload FROM jobs WHERE id=?',[job.id])),false);
  const failed=await flow.enqueueRun(automation,{...event,quantity:'PRIVATE_INVALID_NUMBER'});
  let failure;try{await flow.execute(await asRunning(failed.id));}catch(error){failure=error;}
  assert(failure);assert.equal(calls,1);assert(!failure.message.includes('PRIVATE'));
  await jobs.fail(failed.id,failure.message,{retry:false,trace:failure.flowTrace});
  const record=await db.get('SELECT error,result FROM jobs WHERE id=?',[failed.id]);
  assert(!JSON.stringify(record).includes('PRIVATE'));

  const versions=require('../src/lib/flowVersions');
  const initial=(await versions.list(owner,automation.id)).versions[0].id;
  const changed=JSON.parse(JSON.stringify(definition));changed.nodes[1].config.field_mappings[0].fallback=5;
  await flow.update(automation.id,owner,{name:'Changed mapping',trigger_kind:'manual',definition:changed});
  const restored=await flow.restoreVersion(automation.id,owner,initial,(await versions.list(owner,automation.id)).current_fingerprint);
  assert.equal(restored.status,200);assert.deepEqual(restored.automation.definition.nodes[1].config.field_mappings,definition.nodes[1].config.field_mappings);
  assert.equal(restored.automation.enabled,false);
  const fork=await flow.fork(automation.id,owner,{name:'Mapped fork'});
  assert.deepEqual(fork.automation.definition.nodes[2].config.field_mappings,definition.nodes[2].config.field_mappings);
  const library=require('../src/lib/flowComponentLibrary'),components=require('../src/lib/flowComponents');
  const component=components.extract(definition,['count','send']);
  const saved=await library.create(owner,{name:'Mapped component',component});
  assert.equal(saved.definition.trigger_id,'start');assert.equal(await library.get(other,saved.id),null);
  const insertion=components.insert({nodes:[{id:'new_start',type:'trigger',config:{}}],edges:[]},saved.definition,'new');
  insertion.flow.edges.push({from:'new_start',to:insertion.entry});
  assert.equal(insertion.flow.nodes[1].config.field_mappings[0].source.node_id,'new_start');
  assert.equal(insertion.flow.nodes[2].config.field_mappings[0].source.node_id,'new_count');

  const jwt=require('../src/lib/jwt'),sessions={};
  for(const user of [owner,other]){sessions[user]=jwt.sign(user);await db.run('INSERT INTO sessions(id,user_id,jwt_jti,expires_at) VALUES(?,?,?,?)',
   [crypto.randomUUID(),user,sessions[user].jti,sessions[user].expiresAt]);}
  const app=express();app.use(express.json());app.use('/flow',require('../src/routes/flow'));
  server=app.listen(0,'127.0.0.1');await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port;
  const headers=user=>({'content-type':'application/json',authorization:'Bearer '+sessions[user].token});
  const history=await nativeFetch(base+'/flow/'+automation.id+'/runs',{headers:headers(owner)});
  assert.equal(history.status,200);assert(!(await history.text()).includes('PRIVATE'));
  assert.equal((await nativeFetch(base+'/flow/'+automation.id+'/runs',{headers:headers(other)})).status,404);
  const invalid=JSON.parse(JSON.stringify(definition));invalid.nodes[2].config.field_mappings[0].target.field='credential_id';
  const rejected=await nativeFetch(base+'/flow',{method:'POST',headers:headers(owner),body:JSON.stringify({name:'Invalid mapping',trigger_kind:'manual',definition:invalid})});
  assert.equal(rejected.status,400);assert.equal(calls,1);
  const snapshot=await versions.get(owner,automation.id,initial);
  assert(!JSON.stringify(snapshot).includes('PRIVATE_CUSTOMER_NAME'));
  assert.equal(await versions.get(other,automation.id,initial),null);
  console.log('Real PostgreSQL field mappings: stored definitions, worker HTTP types, input cleanup, safe failures, history/forks, component rebinding and API isolation passed');
 }finally{
  global.fetch=nativeFetch;dns.lookup=nativeLookup;
  if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
 }
};
