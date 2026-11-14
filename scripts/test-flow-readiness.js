'use strict';
/** Readiness tests use synthetic connection metadata and read-only callback spies. */
const assert=require('node:assert/strict');
const {inspect}=require('../src/lib/flowReadiness');
const trigger={id:'start',type:'trigger',config:{}};
const step=id=>({id,type:'notion_page',config:{credential_id:'synthetic',parent_page_id:'11111111-1111-4111-8111-111111111111',title:'Synthetic'}});
const row={id:'example',name:'Synthetic',trigger_kind:'manual',definition:{nodes:[trigger,step('a'),step('b')],edges:[{from:'start',to:'a'},{from:'a',to:'b'}]}};
(async()=>{
 let reads=0,probes=0,destinations=0,owned=true,changed=false;
 const deps={db:{get:async(_sql,params)=>{
  assert.deepEqual(params,['example','owner']);reads++;
  return !owned?null:changed&&reads%2===0?{...row,name:'Changed'}:row;
 }},credentials:{list:async owner=>{assert.equal(owner,'owner');return [{id:'synthetic',hostname:'api.notion.com'}];}},
 connections:{check:async()=>{probes++;return {ok:true};},checkDestination:async()=>{destinations++;return {ok:true};}}};
 const report=await inspect('owner','example',deps);
 assert.equal(report.blocked,false);
 assert(report.checks.every(item=>item.status==='checked'));
 assert.equal(probes,1);assert.equal(destinations,1,'Shared destinations should be checked once');
 assert(!JSON.stringify(report).includes('parent_page_id'));
 assert(!JSON.stringify(report).includes('synthetic'));
 owned=false;
 assert.equal(await inspect('owner','example',deps),null);
 assert.equal(probes,1,'An inaccessible workflow must never trigger provider checks');
 owned=true;reads=0;changed=true;
 assert.equal((await inspect('owner','example',deps)).stale,true);
 changed=false;
 const missing=await inspect('owner','example',{...deps,credentials:{list:async()=>[]}});
 assert.equal(missing.blocked,true);
 assert(missing.checks.every(item=>item.status==='blocked'));
 const rejected=await inspect('owner','example',{...deps,connections:{check:async()=>({ok:false,status:'unauthorized'})}});
 assert.equal(rejected.blocked,true);
 const unavailable=await inspect('owner','example',{...deps,connections:{check:async()=>{throw Error('PRIVATE_TOKEN');}}});
 assert.equal(unavailable.checks[0].status,'review');
 assert(!JSON.stringify(unavailable).includes('PRIVATE_TOKEN'));
 const many=Array.from({length:8},(_,i)=>({...step('step'+i),config:{...step('unused').config,credential_id:'synthetic-'+i}}));
 const big={...row,definition:{nodes:[trigger,...many],edges:[{from:'start',to:'step0'},...many.slice(1).map((node,i)=>({from:many[i].id,to:node.id}))]}};
 const beforeProbes=probes;
 const limited=await inspect('owner','example',{...deps,db:{get:async()=>big},
  credentials:{list:async()=>many.map(node=>({id:node.config.credential_id,hostname:'api.notion.com'}))}});
 assert.equal(probes-beforeProbes,6,'Only six actions may perform live checks');
 assert.equal(limited.checks.length,8);
 assert(limited.checks.slice(6).every(item=>item.status==='review'));
 const watching={...row,trigger_kind:'airtable',definition:{nodes:[{...trigger,config:{airtable_source:{credential_id:'airtable',
  base_id:'app1234567890ABCD',table_id:'tbl1234567890ABCD',field_ids:['fld1234567890ABCD'],poll_minutes:1}}}],edges:[]}};
 const watchDeps={...deps,db:{get:async()=>watching},credentials:{list:async()=>[{id:'airtable',hostname:'api.airtable.com',auth_type:'oauth',scopes:[]}]}};
 assert.equal((await inspect('owner','example',watchDeps)).blocked,true);
 assert.equal((await inspect('owner','example',{...watchDeps,credentials:{list:async()=>[{id:'airtable',hostname:'api.airtable.com',auth_type:'oauth',scopes:['data.records:read']}]}})).blocked,false);
 console.log('Flow readiness owner isolation, shared probes, stale snapshots, bounded checks and privacy passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
