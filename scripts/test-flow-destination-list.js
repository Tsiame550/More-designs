'use strict';
/** Discovery uses simulated providers, fixed paths and metadata-only responses. */
const assert=require('node:assert/strict');
const {fetchDestinations}=require('../src/lib/flowDestinationList');
(async()=>{
 let calls=0;
 const lookup=async()=>[{address:'8.8.8.8'}];
 const github=await fetchDestinations('api.github.com','Bearer SYNTHETIC',{kind:'github_issue'},{allowlist:'api.github.com',lookup,fetch:async(url,options)=>{
  calls++;assert.equal(url,'https://api.github.com/user/repos?per_page=20&sort=full_name&direction=asc&page=1');assert.equal(options.method,'GET');assert.equal(options.redirect,'error');
  assert.equal(options.headers.authorization,'Bearer SYNTHETIC');
  return new Response(JSON.stringify([{id:1,owner:{login:'example'},name:'demo',description:'PRIVATE_DESCRIPTION'},
   {id:2,owner:{login:'example'},name:'archived',archived:true}]),{headers:{link:'<https://evil.invalid/never-follow>; rel="next"'}});
 }});
 assert.equal(github.nextCursor,'2');assert.equal(github.items.length,1);assert.equal(github.items[0].label,'example/demo');
 assert(!JSON.stringify(github).includes('PRIVATE_DESCRIPTION'));
 const notion=await fetchDestinations('api.notion.com','Bearer SYNTHETIC',{kind:'notion_page',cursor:'next_cursor'},{allowlist:'api.notion.com',lookup,fetch:async(url,options)=>{
  calls++;assert.equal(url,'https://api.notion.com/v1/search');assert.equal(options.method,'POST');
  assert.deepEqual(JSON.parse(options.body),{filter:{value:'page',property:'object'},page_size:20,start_cursor:'next_cursor'});
  return new Response(JSON.stringify({results:[{object:'page',id:'11111111-1111-4111-8111-111111111111',properties:{Name:{type:'title',title:[{plain_text:'Example page'}]}},body:'PRIVATE_BODY'}],has_more:true,next_cursor:'another_cursor'}));
 }});
 assert.equal(notion.items[0].label,'Example page');assert.equal(notion.nextCursor,'another_cursor');assert(!JSON.stringify(notion).includes('PRIVATE_BODY'));
 const noFetch={allowlist:'api.github.com',lookup,fetch:async()=>{throw Error('Must not fetch');}};
 for(const input of [{kind:'notion_page'},{kind:'github_issue',cursor:'https://evil.invalid'},{kind:'github_issue',cursor:'101'}])
  await assert.rejects(fetchDestinations('api.github.com','Bearer test',input,noFetch));
 await assert.rejects(fetchDestinations('api.github.com','Bearer test',{kind:'github_issue'},{...noFetch,lookup:async()=>[{address:'127.0.0.1'}]}),/blocked/);
 assert.equal((await fetchDestinations('example.invalid',null,{},noFetch)).supported,false);
 await assert.rejects(fetchDestinations('api.github.com','Bearer test',{kind:'github_issue'},{...noFetch,fetch:async()=>new Response('x'.repeat(262145))}),/size limit/);
 await assert.rejects(fetchDestinations('api.github.com','Bearer test',{kind:'github_issue'},{...noFetch,fetch:async()=>new Response('PRIVATE_ERROR',{status:403})}),error=>!error.message.includes('PRIVATE_ERROR'));
 assert.equal(calls,2);
 console.log('Flow destination discovery paths, pagination, metadata privacy and limits passed');
})().catch(error=>{console.error(error);process.exitCode=1;});

(async()=>{
 const base='app1234567890ABCD',table='tbl1234567890ABCD';let calls=0;
 const deps={allowlist:'api.airtable.com',lookup:async()=>[{address:'8.8.8.8'}],fetch:async(url,options)=>{
  calls++;assert.equal(options.method,'GET');assert.equal(options.redirect,'error');
  if(url.endsWith('/tables')){assert.equal(url,'https://api.airtable.com/v0/meta/bases/'+base+'/tables');return new Response(JSON.stringify({tables:[{id:table,name:'Enquiries',fields:[{private:'PRIVATE_SCHEMA'}]}]}));}
  assert.equal(url,'https://api.airtable.com/v0/meta/bases?offset=itr123%2Frec456');
  return new Response(JSON.stringify({bases:[{id:base,name:'Marketing',permissionLevel:'create'}],offset:'itr789/rec012'}));
 }};
 const bases=await fetchDestinations('api.airtable.com','Bearer test',{kind:'airtable_create',cursor:'itr123/rec456'},deps);
 assert.equal(bases.items[0].base_id,base);assert.equal(bases.nextCursor,'itr789/rec012');
 const tables=await fetchDestinations('api.airtable.com','Bearer test',{kind:'airtable_create',baseId:base},deps);
 assert.equal(tables.items[0].table_id,table);assert.equal(tables.items[0].base_id,base);assert(!JSON.stringify(tables).includes('PRIVATE_SCHEMA'));
 for(const input of [{kind:'airtable_create',baseId:'../../bad'},{kind:'airtable_create',baseId:base,cursor:'unexpected'},{kind:'airtable_create',cursor:'https://bad.invalid'},{kind:'notion_page'}])
  await assert.rejects(fetchDestinations('api.airtable.com','Bearer test',input,deps));
 assert.equal(calls,2);
 console.log('Airtable base/table discovery, metadata projection and cursor validation passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
