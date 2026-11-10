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
