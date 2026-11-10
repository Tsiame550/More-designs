'use strict';
/* MORE Flow credential regression tests: node scripts/test-flow-api-credentials.js
 * All database and HTTP operations are mocked; no credentials are sent externally.
 */
const assert=require('node:assert/strict');
const path=require('node:path');
const credsPath=require.resolve('../src/lib/flowApiCredentials');
const dbPath=require.resolve('../src/lib/db');
const httpPath=require.resolve('../src/lib/flowHttpAction');
const boxPath=require.resolve('../src/lib/secretBox');
const rows=new Map();
const db={
  exec:async()=>{},
  run:async(sql,params)=>{
    if(sql.includes('INSERT INTO flow_api_credentials')){
      const [id,userId,name,hostname,cipher]=params;
      rows.set(id,{id,user_id:userId,name,hostname,token_ciphertext:cipher,
        created_at:'2026-01-01',updated_at:'2026-01-01'});
    }
  },
  get:async(sql,params)=>{
    if(sql.includes('DELETE FROM flow_api_credentials')){
      const [id,userId]=params,row=rows.get(id);
      if(!row||row.user_id!==userId)return null;
      rows.delete(id);return {id};
    }
    if(sql.includes('SELECT hostname,token_ciphertext')){
      const [userId,id]=params,row=rows.get(id);
      return row?.user_id===userId?row:null;
    }
    if(sql.includes('SELECT id,name,hostname')){
      const [id,userId]=params,row=rows.get(id);
      return row?.user_id===userId?row:null;
    }
    return null;
  },
  all:async(sql,[userId])=>[...rows.values()].filter(r=>r.user_id===userId)
};
const box={encrypt:value=>'encrypted:'+value,decrypt:value=>value.replace('encrypted:','')};
require.cache[dbPath]={id:dbPath,filename:dbPath,loaded:true,exports:db};
require.cache[boxPath]={id:boxPath,filename:boxPath,loaded:true,exports:box};
const {allowedUrl,httpAction}=require(httpPath);
const previous=process.env.MORE_FLOW_HTTP_ALLOWED_HOSTS;
process.env.MORE_FLOW_HTTP_ALLOWED_HOSTS='api.example.com';
const creds=require(credsPath);
async function main(){
  const created=await creds.create('userA',{name:'Service',hostname:'api.example.com',token:'private-value'});
  assert.equal('token' in created,false);
  assert.equal('token_ciphertext' in created,false);
  assert.equal(rows.get(created.id).token_ciphertext,'encrypted:private-value');
  const other=await creds.list('userB');
  assert.deepEqual(other,[]);
  await assert.rejects(creds.bearerHeader('userB',created.id,'api.example.com'),/not found/);
  await assert.rejects(creds.bearerHeader('userA',created.id,'different.example.com'),/does not match/);
  const auth=await creds.bearerHeader('userA',created.id,'api.example.com');
  assert.equal(auth,'Bearer private-value');
  let called=false;
  const result=await httpAction({config:{method:'GET',url:'https://api.example.com/data',
    credential_id:created.id}}, {},x=>x,{
    allowlist:'api.example.com',lookup:async()=>[{address:'8.8.8.8',family:4}],
    authorizationFor:(id,host)=>creds.bearerHeader('userA',id,host),
    fetch:async(url,opts)=>{
      called=true;assert.equal(opts.headers.authorization,'Bearer private-value');
      return {ok:true,status:200,headers:{get:()=>null},body:new Response('{ "ok":true }').body};
    }
  });
  assert.equal(called,true);assert.deepEqual(result,{ok:true});
  assert.equal(await creds.remove('userB',created.id),false);
  assert.equal(await creds.remove('userA',created.id),true);
  await assert.rejects(creds.bearerHeader('userA',created.id,'api.example.com'),/not found/);
  console.log('MORE Flow API credentials: all checks passed');
}
main().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>{
  if(previous===undefined)delete process.env.MORE_FLOW_HTTP_ALLOWED_HOSTS;
  else process.env.MORE_FLOW_HTTP_ALLOWED_HOSTS=previous;
});
