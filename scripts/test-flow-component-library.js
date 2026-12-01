'use strict';
// No database connection needed: verify every library query is scoped to its owner.
const assert=require('node:assert/strict');
const dbPath=require.resolve('../src/lib/db');
const libraryPath=require.resolve('../src/lib/flowComponentLibrary');
const rows=new Map();
let transactionTail=Promise.resolve();
const fake={
 async transaction(fn){
  // Deterministic serialization for the owner-row lock used by create().
  const previous=transactionTail;let release;
  transactionTail=new Promise(resolve=>{release=resolve;});
  await previous;
  let lockedOwner=null;
  const tx={
   async get(sql,args){
    if(sql==='SELECT id FROM users WHERE id=? FOR UPDATE'){
     lockedOwner=args[0];return {id:lockedOwner};
    }
    assert.equal(args[0],lockedOwner,'Count/read must follow the owner lock');
    return fake.get(sql,args);
   },
   async run(sql,args){assert.equal(args[1],lockedOwner);return fake.run(sql,args);}
  };
  try{return await fn(tx);}finally{release();}
 },
 async exec(sql){assert.match(sql,/CREATE TABLE IF NOT EXISTS flow_components/);},
 async run(sql,args){
  assert.match(sql,/INSERT INTO flow_components/);
  rows.set(args[0],{id:args[0],user_id:args[1],name:args[2],
   definition:JSON.parse(args[3]),created_at:'now',updated_at:'now'});
 },
 async all(sql,args){
  assert.match(sql,/WHERE user_id=\?/);
  return [...rows.values()].filter(r=>r.user_id===args[0]).map(({definition,user_id,...rest})=>rest);
 },
 async get(sql,args){
  assert.match(sql,/user_id=\?/);
  if(sql.startsWith('SELECT COUNT('))return {total:[...rows.values()].filter(r=>r.user_id===args[0]).length};
  if(sql.startsWith('SELECT')){
   const row=rows.get(args[1]);
   return row&&row.user_id===args[0]?{...row}:null;
  }
  if(sql.startsWith('UPDATE')){
   const row=rows.get(args[2]);
   if(!row||row.user_id!==args[1])return null;
   row.name=args[0];return {...row};
  }
  if(sql.startsWith('DELETE')){
   const row=rows.get(args[1]);
   if(!row||row.user_id!==args[0])return null;
   rows.delete(args[1]);return {id:args[1]};
  }
  throw Error('Unexpected query');
 }
};
const original=require.cache[dbPath];
require.cache[dbPath]={id:dbPath,filename:dbPath,loaded:true,exports:fake};
delete require.cache[libraryPath];
const library=require(libraryPath);
async function main(){
 await library.init();
 const component={version:1,entry:'action',exit:'action',
  nodes:[{id:'action',type:'log',config:{message:'safe'}}],edges:[]};
 const created=await library.create('alice',{name:'Greeting',component});
 assert.equal(created.name,'Greeting');
 const collision=await library.create('alice',{name:'Collision regression',component:{
  version:1,entry:'library_start',exit:'library_start',
  nodes:[{id:'library_start',type:'log',config:{message:'ok'}}],edges:[]
 }});
 assert.equal(collision.definition.entry,'library_start');
 assert.equal((await library.list('alice')).length,2);
 assert.equal((await library.list('bob')).length,0);
 assert.equal(await library.get('bob',created.id),null);
 assert.equal(await library.rename('bob',created.id,{name:'Stolen'}),null);
 assert.equal(await library.remove('bob',created.id),false);
 assert.equal((await library.get('alice',created.id)).name,'Greeting');
 await library.rename('alice',created.id,{name:'Updated'});
 assert.equal((await library.get('alice',created.id)).name,'Updated');
 await assert.rejects(()=>library.create('alice',{name:'Secret',component:{
  ...component,nodes:[{id:'action',type:'http',config:{apiKey:'private'}}]
 }}),/credentials/);
 assert.equal(await library.remove('alice',created.id),true);
 assert.equal(await library.get('alice',created.id),null);
 // Quota is owner-scoped; other accounts can still save components.
 for(let i=rows.size;i<100;i++)rows.set('quota-'+i,{
  id:'quota-'+i,user_id:'alice',name:'Fixture',definition:component
 });
 await assert.rejects(()=>library.create('alice',{name:'Over limit',component}),/limit reached/);
 const other=await library.create('bob',{name:'Other account',component});
 assert.equal(other.name,'Other account');
 // Concurrent creates contend for the final slot instead of exceeding quota.
 const fixture=[...rows.values()].find(row=>row.user_id==='alice');
 rows.delete(fixture.id);
 const competing=await Promise.allSettled([
  library.create('alice',{name:'Last slot A',component}),
  library.create('alice',{name:'Last slot B',component})
 ]);
 assert.equal(competing.filter(result=>result.status==='fulfilled').length,1);
 assert.match(competing.find(result=>result.status==='rejected').reason.message,/limit reached/);
 assert.equal([...rows.values()].filter(row=>row.user_id==='alice').length,100);

 console.log('MORE Flow component library owner-isolation checks passed');
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>{
 delete require.cache[libraryPath];
 if(original)require.cache[dbPath]=original;else delete require.cache[dbPath];
});
