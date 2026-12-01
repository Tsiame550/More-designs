'use strict';
/** Every guided choice must produce a valid but unconnected draft. */
const assert=require('node:assert/strict');
const guided=require('../js/flow-guided');
const engine=require('../js/flow-engine');
const diagnostics=require('../js/flow-diagnostics');
for(const goal of Object.keys(guided.goals))for(const destination of guided.destinations[goal])for(const trigger of ['manual','webhook']){
 const draft=guided.build({goal,destination,trigger});
 engine.validate(draft.definition);
 assert.equal(draft.trigger,trigger);
 assert.equal(draft.definition.nodes.length,2);
 assert.equal(draft.definition.nodes[1].config.credential_id||'', '');
 assert.equal(diagnostics.inspect(draft.definition,engine,{cloud:true,credentials:[],slackConnected:false}).ready,false);
}
assert.throws(()=>guided.build({goal:'notify',destination:'github',trigger:'manual'}));
const first=guided.build({goal:'task',destination:'github',trigger:'manual'});
first.definition.nodes[1].config.title='Changed';
assert.notEqual(guided.build({goal:'task',destination:'github',trigger:'manual'}).definition.nodes[1].config.title,'Changed');
console.log('Flow guided starter combinations and setup safeguards passed');
const configured=guided.build({goal:'task',destination:'github',trigger:'manual',setup:{credential_id:'synthetic',owner:' example ',repository:'demo',output:'__proto__',type:'log'}});
assert.equal(configured.definition.nodes[1].config.owner,'example');
assert.equal(configured.definition.nodes[1].config.credential_id,'synthetic');
assert.equal(configured.definition.nodes[1].config.output,'github_issue');
assert.equal(configured.definition.nodes[1].type,'github_issue');
assert.equal(diagnostics.inspect(configured.definition,engine,{cloud:true,credentials:[{id:'synthetic',hostname:'api.github.com'}]}).ready,true);
for(const destination of Object.keys(guided.fields))for(const field of guided.fields[destination])assert.doesNotThrow(()=>new RegExp('^(?:'+field.pattern+')$'));
const mapped=guided.build({goal:'capture',destination:'airtable',trigger:'webhook',mapping:{name:'customer.full_name',email:'customer.email',message:'enquiry.body'}});
assert.equal(mapped.input.customer.full_name,'Alex');
assert.equal(mapped.input.enquiry.body,'Please send more information.');
const payload=JSON.parse(mapped.definition.nodes[1].config.fields);
assert.equal(engine.interpolate(payload.Name,mapped.input),'Alex');
assert.equal(engine.interpolate(payload.Email,mapped.input),'alex@example.invalid');
assert.equal(engine.interpolate(payload.Message,mapped.input),'Please send more information.');
for(const name of ['__proto__.polluted','customer.constructor.name','a[0].name','customer.','x'.repeat(161)])
 assert.throws(()=>guided.build({goal:'notify',destination:'slack',trigger:'manual',mapping:{name}}));
assert.throws(()=>guided.mappingPaths({name:'customer',email:'customer.email'}));
assert.throws(()=>guided.mappingPaths({name:'same',email:'same'}));
assert.equal({}.polluted,undefined);

const inherited=guided.build({goal:'notify',destination:'slack',trigger:'manual',mapping:{name:'toString.customer'}});
assert.equal(inherited.input.toString.customer,'Alex');
assert.equal(Object.prototype.toString.customer,undefined);
const content=guided.preview(mapped,engine);
assert.deepEqual(content,[{label:'Name',value:'Alex'},{label:'Email',value:'alex@example.invalid'},{label:'Message',value:'Please send more information.'}]);
const configuredPreview=guided.preview(configured,engine);
assert(!JSON.stringify(configuredPreview).includes('synthetic'));
assert(configuredPreview.some(item=>item.value==='Follow up with Alex'));
assert.deepEqual(guided.discover('{"customer":{"full_name":"PRIVATE_VALUE","email":"hidden"},"message":"value","list":[1],"empty":null}'),['customer.email','customer.full_name','message']);
assert.deepEqual(guided.discover('{"__proto__":{"bad":"x"},"constructor":"x","safe":true}'),['safe']);
for(const value of ['[]','null','bad','{"items":[1]}','x'.repeat(16385)])assert.throws(()=>guided.discover(value));
assert.throws(()=>guided.discover(JSON.stringify(Object.fromEntries(Array.from({length:201},(_,i)=>['field'+i,'value'])))));
const filtered=guided.build({goal:'notify',destination:'slack',trigger:'webhook',filter:{field:'message',operator:'contains',value:'quote'}});
engine.validate(filtered.definition);
assert.equal(filtered.definition.nodes.length,4);
assert.equal(engine.evaluate(filtered.definition.nodes.find(node=>node.id==='rule'),{message:'Please send a quote'}),true);
assert.equal(engine.evaluate(filtered.definition.nodes.find(node=>node.id==='rule'),{message:'Hello'}),false);
assert.equal(filtered.definition.edges.find(edge=>edge.branch==='false').to,'skipped');
assert(guided.preview(filtered,engine).some(item=>item.value.includes('Alex')));
for(const filter of [{field:'__proto__.x',operator:'exists'},{field:'message',operator:'unknown'},
 {field:'message',operator:'equals',value:''},{field:'message',operator:'contains',value:'{{secret}}'}])
 assert.throws(()=>guided.build({goal:'notify',destination:'slack',trigger:'manual',filter}));

(async()=>{
 let writes=0;
 const options={slackMessage:async()=>{writes++;return {ok:true};}};
 const matched=await engine.run(filtered.definition,{message:'A quote please'},options);
 assert.equal(matched.status,'success');assert.equal(writes,1);
 const skipped=await engine.run(filtered.definition,{message:'Hello'},options);
 assert.equal(skipped.status,'success');assert.equal(writes,1,'Unmatched events must not invoke the provider');
 assert(skipped.events.some(event=>event.nodeId==='skipped'));
})().catch(error=>{console.error(error);process.exitCode=1;});

const publication=require('../js/flow-publication');
const recoveryRecord={definition:mapped.definition,mapping:mapped.sampleMapping};
assert.equal(guided.recoverSample(recoveryRecord,mapped.definition,publication).customer.full_name,'Alex');
assert.equal(guided.recoverSample(recoveryRecord,{...mapped.definition,name:'Changed'},publication),null);
const invalidRecord={definition:mapped.definition,mapping:{name:'__proto__.unsafe'}};
assert.throws(()=>guided.recoverSample(invalidRecord,mapped.definition,publication));
assert(!JSON.stringify(recoveryRecord).includes('Please send more information.'));

// Guided sequences use the existing engine, keep result fields distinct and gate the entire chain.
(async()=>{
 const choices={goal:'capture',destination:'airtable',trigger:'webhook',
  additionalActions:[{goal:'notify',destination:'slack',setup:{channel:'C12345678'}},{goal:'task',destination:'github',setup:{owner:'example',repository:'demo'}}]};
 const sequence=guided.build(choices);engine.validate(sequence.definition);
 assert.deepEqual(sequence.steps.map(step=>step.id),['action','action_2','action_3']);
 assert.deepEqual(sequence.definition.edges,[{from:'start',to:'action'},{from:'action',to:'action_2'},{from:'action_2',to:'action_3'}]);
 assert.equal(new Set(sequence.steps.map(step=>sequence.definition.nodes.find(node=>node.id===step.id).config.output)).size,3);
 const calls=[];
 const options={airtableCreate:async()=>{calls.push('save');return {id:'test'};},slackMessage:async()=>{calls.push('notify');return {ok:true};},githubIssue:async()=>{calls.push('task');return {number:1};}};
 const result=await engine.run(sequence.definition,sequence.input,options);
 assert.equal(result.status,'success');assert.deepEqual(calls,['save','notify','task']);
 calls.length=0;
 const gated=guided.build({...choices,filter:{field:'message',operator:'contains',value:'nonmatching'}});
 engine.validate(gated.definition);
 assert.equal((await engine.run(gated.definition,gated.input,options)).status,'success');assert.deepEqual(calls,[]);
 const failed=await engine.run(sequence.definition,sequence.input,{...options,slackMessage:async()=>{calls.push('failed');throw Error('Synthetic failure');}});
 assert.equal(failed.status,'failed');assert.deepEqual(calls,['save','failed']);
 assert(guided.preview(sequence,engine,'action_3').some(item=>item.value==='Follow up with Alex'));
 const repeated=guided.build({goal:'notify',destination:'slack',trigger:'manual',mapping:{name:'slack_result.name'},additionalActions:[{goal:'notify',destination:'slack'}]});
 const outputs=repeated.steps.map(step=>repeated.definition.nodes.find(node=>node.id===step.id).config.output);
 assert.equal(new Set(outputs).size,2);assert(!outputs.includes('slack_result'));
 assert.throws(()=>guided.build({...choices,additionalActions:Array(5).fill({goal:'notify',destination:'slack'})}));
 assert.throws(()=>guided.build({...choices,additionalActions:[{goal:'notify',destination:'github'}]}));
 assert.equal(guided.recoverSample({definition:sequence.definition,mapping:sequence.sampleMapping},sequence.definition,publication).name,'Alex');
 console.log('Flow guided action ordering, filtering, result isolation and stop-on-failure passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
