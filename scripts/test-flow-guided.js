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
