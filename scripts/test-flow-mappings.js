'use strict';
/** Typed mappings run in the shared engine; all provider calls below are synthetic. */
const assert=require('node:assert/strict');
const engine=require('../js/flow-engine');
const mappings=require('../js/flow-mappings');
const {httpAction}=require('../src/lib/flowHttpAction');
const {createRecord}=require('../src/lib/flowAirtable');
const {extract,insert}=require('../src/lib/flowComponents');
const trigger={id:'start',type:'trigger',config:{}};
const rule=(field,parts,source='start',sourcePath=[],transform='identity',extra={})=>({target:{field,path:parts},source:{node_id:source,path:sourcePath},transform,required:true,...extra});
const chain=nodes=>({nodes:[trigger,...nodes],edges:[trigger,...nodes].slice(1).map((node,index)=>({from:[trigger,...nodes][index].id,to:node.id}))});
(async()=>{
 const target={id:'send',type:'http',config:{url:'https://api.example.com/data',method:'POST',headers:'{}',body:'{"static":"{{name}}"}',
  field_mappings:[rule('body',['Order name'],'start',['customer','Full name']),rule('body',['count'],'start',['count'],'number'),
   rule('body',['active'],'start',['active'],'boolean'),rule('body',['items'],'start',['items']),rule('body',['literal'],'start',['literal'])]}};
 const flow=chain([target]),input={name:'Ada "A"\nNext',customer:{'Full name':'Alex'},count:'0',active:'false',items:[1,2],literal:'{{name}}'};
 const before=JSON.stringify(flow);let calls=0,captured;
 const result=await engine.run(flow,input,{snapshots:false,httpAction:(node,data,interpolate)=>httpAction(node,data,interpolate,{
  allowlist:'api.example.com',lookup:async()=>[{address:'8.8.8.8'}],fetch:async(_url,options)=>{
   calls++;captured=JSON.parse(options.body);return new Response('{"ok":true}');
  }
 })});
 assert.equal(result.status,'success');assert.equal(calls,1);
 assert.deepEqual(captured,{static:input.name,'Order name':'Alex',count:0,active:false,items:[1,2],literal:'{{name}}'});
 assert.equal(JSON.stringify(flow),before,'Resolving mappings never mutates definitions');
 // Source IDs bind to the actual earlier result, even if output names collide.
 const reused=chain([{id:'one',type:'set',config:{key:'shared',value:'first'}},{id:'two',type:'set',config:{key:'shared',value:'second'}},
  {id:'pick',type:'set',config:{key:'picked',value:'',field_mappings:[rule('value',[],'one',[])]}},
  {id:'original',type:'set',config:{key:'original',value:'',field_mappings:[rule('value',[],'start',['shared'])]}}]);
 const reusedResult=await engine.run(reused,{shared:'trigger value'});
 assert.equal(reusedResult.data.shared,'second');assert.equal(reusedResult.data.picked,'first');assert.equal(reusedResult.data.original,'trigger value');
 // Typed Set and condition input retain false/zero; missing is not the same as falsy.
 const typed=chain([{id:'zero',type:'set',config:{key:'zero',value:'',field_mappings:[rule('value',[],'start',['missing'],'identity',{fallback:0})]}},
  {id:'decision',type:'condition',config:{field:'',operator:'equals',value:'false',field_mappings:[rule('condition_input',[],'start',['active'],'boolean')]}},
  {id:'passed',type:'log',config:{message:'passed'}}]);
 typed.edges[1].branch=undefined;typed.edges[2].branch='true';
 const typedResult=await engine.run(typed,{active:false});assert.equal(typedResult.status,'success');assert.equal(typedResult.data.zero,0);assert.deepEqual(typedResult.logs,['passed']);
 const missing=chain([{id:'missing',type:'http',config:{url:'https://api.example.com',body:'{}',field_mappings:[rule('body',['required'],'start',['absent'])]}}]);
 calls=0;const failed=await engine.run(missing,{}, {httpAction:()=>{calls++;return {};}});
 assert.equal(failed.status,'failed');assert.equal(calls,0);assert(!failed.error.includes('PRIVATE'));
 const finalFallback=chain([{id:'set',type:'set',config:{key:'out',value:'',field_mappings:[rule('value',[],'start',['missing'],'join',{fallback:'No items'})]}}]);
 assert.equal((await engine.run(finalFallback,{})).data.out,'No items','Fallback literals are not run through transforms');
 const fallback=JSON.parse(JSON.stringify(missing));fallback.nodes[1].config.field_mappings[0].fallback=false;
 assert.equal((await engine.run(fallback,{}, {httpAction:node=>{assert.equal(JSON.parse(node.config.body).required,false);return {};}})).status,'success');
 for(const [transform,value,expected] of [['trim',' x ','x'],['lowercase','ABC','abc'],['uppercase','abc','ABC'],
  ['join',['a',0,false],'a, 0, false'],['json','{"a":0}',{a:0}],['stringify',{a:1},'{"a":1}']]){
  const flow=chain([{id:'set',type:'set',config:{key:'out',value:'',field_mappings:[rule('value',[],'start',['value'],transform)]}}]);
  assert.deepEqual((await engine.run(flow,{value})).data.out,expected);
 }
 const sensitive=chain([{id:'send',type:'http',config:{url:'https://api.example.com',body:'{}',field_mappings:[rule('body',[],'start',['object'])]}}]);
 calls=0;const blocked=await engine.run(sensitive,{object:{name:'safe',api_token:'PRIVATE_TOKEN'}},{httpAction:()=>{calls++;return {};}});
 assert.equal(blocked.status,'failed');assert.equal(calls,0);assert(!blocked.error.includes('PRIVATE_TOKEN'));
 const invalidRules=[rule('credential_id',[],'start',['name']),rule('body',['__proto__'],'start',['name']),
  rule('body',['name'],'start',['api_token']),rule('body',['name'],'start',['name'],'eval'),
  {...rule('body',['name'],'start',['name']),sample:'PRIVATE'},rule('body',['name'],'later',[])];
 for(const invalid of invalidRules){
  const flow=chain([{id:'send',type:'http',config:{url:'https://api.example.com',body:'{}',field_mappings:[invalid]}},
   {id:'later',type:'set',config:{key:'later',value:'late'}}]);
  await assert.rejects(()=>engine.run(flow,{}, {httpAction:()=>{throw Error('must not call');}}));
 }
 const overlap=chain([{id:'send',type:'http',config:{body:'{}',field_mappings:[rule('body',[]),rule('body',['name'])]}}]);
 assert.throws(()=>engine.validate(overlap),/overlap/);
 // A source on another condition branch is unavailable, not an upstream result.
 const branch={nodes:[trigger,{id:'c',type:'condition',config:{field:'name',operator:'exists'}},
  {id:'yes',type:'set',config:{key:'value',value:'yes'}},{id:'no',type:'log',config:{message:'',field_mappings:[rule('message',[],'yes',[])]}}],
  edges:[{from:'start',to:'c'},{from:'c',to:'yes',branch:'true'},{from:'c',to:'no',branch:'false'}]};
 assert.throws(()=>engine.validate(branch),/earlier connected/);
 // Simulations use the same transforms, but never invoke integration callbacks.
 const simulation=chain([{id:'fetch',type:'http',config:{url:'https://api.example.com'}},
  {id:'mapped',type:'set',config:{key:'amount',value:'',field_mappings:[rule('value',[],'fetch',['order','total'],'number')]}}]);
 const dry=await engine.run(simulation,{}, {dryRun:true,mockOutputs:{fetch:{order:{total:'12.5'}}},httpAction:()=>{throw Error('Provider must not run');}});
 assert.equal(dry.status,'success');assert.equal(dry.data.amount,12.5);
 assert.equal((await engine.run(simulation,{}, {dryRun:true})).status,'failed','Missing mocks must not pretend to supply provider IDs');
 // Native Airtable JSON fields preserve types and literal braces as well.
 const airtable=chain([{id:'record',type:'airtable_create',config:{credential_id:'connection',base_id:'app1234567890ABCD',table_id:'tbl1234567890ABCD',fields:'{}',
  field_mappings:[rule('fields',['Score'],'start',['score'],'number'),rule('fields',['Enabled'],'start',['enabled'],'boolean'),rule('fields',['Name'],'start',['name'])]}}]);
 let recordFields;
 const created=await engine.run(airtable,{score:0,enabled:false,name:'{{not_a_template}}'},{airtableCreate:(node,data,interpolate)=>createRecord('owner',node,data,interpolate,{
  rateLimiter:{acquire:async()=>{},cooldown:async()=>{}},allowlist:'api.airtable.com',lookup:async()=>[{address:'8.8.8.8'}],bearerHeader:async()=>'Bearer synthetic',fetch:async(_url,options)=>{
   recordFields=JSON.parse(options.body).fields;return new Response('{"id":"rec1234567890ABCD"}');
  }
 })});
 assert.equal(created.status,'success');assert.deepEqual(recordFields,{Score:0,Enabled:false,Name:'{{not_a_template}}'});
 // Component insertion rebinds trigger and internal source node IDs.
 const componentFlow=chain([{id:'prepare',type:'set',config:{key:'mapped',value:'',field_mappings:[rule('value',[],'start',['name'])]}},
  {id:'log',type:'log',config:{message:'',field_mappings:[rule('message',[],'prepare',[])]}}]);
 const component=extract(componentFlow,['prepare','log']);assert.equal(component.trigger_id,'start');
 assert.throws(()=>extract(componentFlow,['log']),/Include the source steps/);
 const inserted=insert({nodes:[{id:'other_trigger',type:'trigger',config:{}}],edges:[]},component,'copy');
 inserted.flow.edges.push({from:'other_trigger',to:inserted.entry});
 assert.equal(inserted.flow.nodes[1].config.field_mappings[0].source.node_id,'other_trigger');
 assert.equal(inserted.flow.nodes[2].config.field_mappings[0].source.node_id,'copy_prepare');
 assert.deepEqual((await engine.run(inserted.flow,{name:'Mapped component'})).logs,['Mapped component']);
 // Catalogs contain shape only and exclude credential-like keys.
 const catalog=mappings.catalog(chain([{id:'last',type:'log',config:{}}]),'start',{customer:{'Full name':'PRIVATE_VALUE',api_token:'PRIVATE_TOKEN'},items:[{price:2}]});
 assert(catalog.some(item=>JSON.stringify(item.path)==='["customer","Full name"]'));
 assert(catalog.some(item=>JSON.stringify(item.path)==='["items","0","price"]'));
 assert(!JSON.stringify(catalog).includes('PRIVATE'));assert(!catalog.some(item=>item.path.includes('api_token')));
 assert.equal(mappings.preview(rule('value',[],'start',['active'],'boolean'),{active:'false'}).value,'false');
 assert.equal(mappings.preview(rule('value',[],'start',['value'],'number'),{value:'PRIVATE_INVALID_NUMBER'}).ok,false);
 assert(!JSON.stringify(mappings.preview(rule('value',[],'start',['value'],'number'),{value:'PRIVATE_INVALID_NUMBER'})).includes('PRIVATE'));
 const checks=require('../js/flow-variable-checks');
 const replaced=chain([{id:'set',type:'set',config:{key:'out',value:'{{obsolete}}',field_mappings:[rule('value',[],'start',['name'])]}}]);
 assert.deepEqual(checks.inspect(replaced,{name:'Present'}),[]);
 const wrongType=chain([{id:'issue',type:'github_issue',config:{output:'issue'}},
  {id:'set',type:'set',config:{key:'out',value:'',field_mappings:[{...rule('value',[],'issue',['number']),target:{field:'value',path:[],expected_type:'boolean'}}]}}]);
 assert(mappings.inspect(wrongType,{}).some(issue=>issue.code==='mapping_type'));
 const typedDestination=chain([{id:'send',type:'http',config:{url:'https://api.example.com',body:'{}',field_mappings:[{...rule('body',['count'],'start',['count']),target:{field:'body',path:['count'],expected_type:'number'}}]}}]);
 calls=0;assert.equal((await engine.run(typedDestination,{count:'not numeric'},{httpAction:()=>{calls++;return {};}})).status,'failed');assert.equal(calls,0);
 const largeSources=Array.from({length:5},(_,index)=>({id:'large'+index,type:'set',config:{key:'blob',value:'{{blob}}'}}));
 const retained=chain([...largeSources,{id:'send',type:'http',config:{url:'https://api.example.com',body:'{}',
  field_mappings:largeSources.map((node,index)=>rule('body',['value'+index],node.id,[]))}}]);
 const bounded=await engine.run(retained,{blob:'x'.repeat(500000)},{snapshots:false,httpAction:()=>{throw Error('must not send');}});
 assert.equal(bounded.status,'failed');assert.match(bounded.error,/source outputs exceed 2 MB/);
 console.log('Flow field mappings: typed resolution, source identity, JSON safety, transforms, missing values, dry runs, components and private catalogs passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
