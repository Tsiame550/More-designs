'use strict';
/** Test read-only Flow beta preflight with a fake PostgreSQL connection. */
const assert=require('node:assert/strict');
const {run,REQUIRED_TABLES,REQUIRED_INDEXES}=require('./check-flow-beta');

async function main(){
  let released=false,closed=false,transaction=[];
  class FakePool {
    async connect(){
      return {
        async query(sql,params=[]){
          transaction.push(sql);
          if(sql.includes('FROM pg_class'))
            return {rows:REQUIRED_TABLES.map(name=>({name}))};
          if(sql.includes('FROM pg_indexes'))
            return {rows:REQUIRED_INDEXES.map(indexname=>({indexname}))};
          if(sql.includes('duplicate_automations'))
            return {rows:[{count:0}]};
          if(sql.includes('AS queued'))
            return {rows:[{queued:1,running:0}]};
          if(sql.includes('AS live'))
            return {rows:[{live:1}]};
          if(sql.includes('AS maybe_stuck'))
            return {rows:[{maybe_stuck:0}]};
          return {rows:[]};
        },
        release(){released=true;}
      };
    }
    async end(){closed=true;}
  }
  const output=[];
  const passed=await run({connect:'postgresql://test.invalid/example',
    PoolClass:FakePool,log:x=>output.push(x)});
  assert.equal(passed,true);
  assert.equal(released,true);
  assert.equal(closed,true);
  assert.ok(transaction.includes('BEGIN READ ONLY'));
  assert.ok(transaction.includes('ROLLBACK'));
  assert.equal(transaction.some(sql=>/\b(?:INSERT|UPDATE|DELETE|ALTER|CREATE|DROP)\b/i.test(sql)),false);
  assert.ok(output.some(text=>text.includes('one running job per automation')));
  await assert.rejects(run({connect:'',PoolClass:FakePool,log:()=>{}}),/DATABASE_URL/);
  console.log('MORE Flow beta preflight checks passed.');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
