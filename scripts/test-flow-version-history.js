'use strict';
/** Workflow version history: structural diff and read-only API contract. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const diff=require('../js/flow-version-diff');
const versions=require('../src/lib/flowVersions');
const first={name:'Starting flow',trigger_kind:'manual',schedule_minutes:null,schedule_rule:null,
 definition:{nodes:[{id:'start',type:'trigger',config:{}},
  {id:'log',type:'log',config:{message:'PRIVATE_A'}}],
  edges:[{from:'start',to:'log'}]}};
const next={name:'Improved flow',trigger_kind:'schedule',schedule_minutes:20,schedule_rule:null,
 definition:{nodes:[{id:'start',type:'trigger',config:{}},
  {id:'log',type:'log',config:{message:'PRIVATE_B'}},
  {id:'extra',type:'log',config:{message:'Additional'}}],
  edges:[{from:'start',to:'log'},{from:'log',to:'extra'}]}};
const summary=diff.compare(next,first);
assert.equal(summary.added,0);
assert.equal(summary.removed,1);
assert.equal(summary.modified,1);
assert.equal(summary.nodeSettingsChanged,1);
assert.equal(summary.nodeLabelsChanged,0);
assert.equal(summary.nodeTypesChanged,0);
assert.equal(summary.edgeDelta,-1);
assert.equal(summary.connectionsAdded,0);
assert.equal(summary.connectionsRemoved,1);
const rewire=diff.compare(
 {definition:{nodes:first.definition.nodes,edges:[{from:'start',to:'log',branch:'true'}]}},
 {definition:{nodes:first.definition.nodes,edges:[{from:'start',to:'log'}]}});
assert.equal(rewire.edgeDelta,0);
assert.equal(rewire.connectionsAdded,1);
assert.equal(rewire.connectionsRemoved,1);
assert.equal(rewire.branchLabelsChanged,1);
assert.equal(rewire.connectionsRewired,0);
const reroute=diff.compare(
 {definition:{nodes:first.definition.nodes,edges:[{from:'start',to:'alternate'}]}},
 {definition:{nodes:first.definition.nodes,edges:[{from:'start',to:'log'}]}});
assert.equal(reroute.edgeDelta,0);
assert.equal(reroute.connectionsRewired,1);
assert.equal(reroute.connectionsAdded,1);
assert.equal(reroute.connectionsRemoved,1);
const changedStep=diff.compare(
 {definition:{nodes:[{id:'private-node-id',type:'log',label:'TOP_SECRET_LABEL',
    config:{message:'PRIVATE_B'}}],edges:[]}},
 {definition:{nodes:[{id:'private-node-id',type:'set',label:'OLDER_PRIVATE_LABEL',
    config:{message:'PRIVATE_A'}}],edges:[]}});
assert.equal(changedStep.modified,1);
assert.equal(changedStep.nodeLabelsChanged,1);
assert.equal(changedStep.nodeTypesChanged,1);
assert.equal(changedStep.nodeSettingsChanged,1);
assert(!JSON.stringify(changedStep).includes('PRIVATE_'));
assert(!JSON.stringify(changedStep).includes('private-node-id'));
assert(!JSON.stringify(changedStep).includes('TOP_SECRET_LABEL'));
assert.equal(summary.triggerChanged,true);
assert.equal(summary.scheduleChanged,true);
assert.equal(summary.renamed,true);
assert.equal(summary.targetNodes,2);
assert(!JSON.stringify(summary).includes('PRIVATE_A'));
assert(!JSON.stringify(summary).includes('PRIVATE_B'));
assert.equal(summary.executionChanged,true);
assert.equal(summary.unchanged,false);
const repositioned=JSON.parse(JSON.stringify(first));
repositioned.definition.nodes[1].x=500;
repositioned.definition.nodes[1].label='Private label';
const cosmetic=diff.compare(first,repositioned);
assert.equal(cosmetic.executionChanged,false);
assert.equal(cosmetic.presentationOnly,1);
assert.equal(cosmetic.behaviorChanges,0);
assert.equal(cosmetic.unchanged,false);
assert.equal(diff.compare(first,first).unchanged,true);
const futureOption=JSON.parse(JSON.stringify(first));
futureOption.definition.nodes[1].futureEngineOption=true;
assert.equal(diff.compare(first,futureOption).executionChanged,true,
 'Unknown engine fields must not be called cosmetic');
assert(!JSON.stringify(cosmetic).includes('Private label'));
const a={id:'synthetic',user_id:'synthetic-owner',
 name:first.name,definition:first.definition,trigger_kind:first.trigger_kind,
 enabled:true,webhook_secret_hash:'DO_NOT_SAVE_THIS',next_run_at:'2026-01-01'};
const snap=versions.snapshot(a);
assert.equal(snap.name,first.name);
assert(!('webhook_secret_hash' in snap));
assert(!('enabled' in snap));
assert(!('next_run_at' in snap));
assert.equal(versions.RETAIN,30);
assert.equal(versions.MAX_CHECKPOINTS,10);
assert.deepEqual(versions.validateCheckpointInput({pinned:true,label:' Before launch '}),
 {pinned:true,label:'Before launch'});
assert.deepEqual(versions.validateCheckpointInput({pinned:false}),
 {pinned:false,label:null});
for(const input of [undefined,{},[],{pinned:'true'},{pinned:true},
 {pinned:true,label:' '},{pinned:true,label:'x'.repeat(61)},
 {pinned:true,label:'line\nbreak'},{pinned:false,label:'extra'}])
 assert(versions.validateCheckpointInput(input).error);
assert.equal(versions.fingerprint(a),versions.fingerprint({...a,
 enabled:false,next_run_at:null,webhook_secret_hash:'DIFFERENT'}));
const pkg=JSON.parse(fs.readFileSync(path.join(__dirname,'../package.json'),'utf8'));
assert.match(pkg.scripts['test:flow'],/npm run test:flow-version-history/);
assert(fs.readFileSync(path.join(__dirname,'../src/lib/flowVersions.js'),'utf8')
 .includes('ADD COLUMN IF NOT EXISTS pinned BOOLEAN'));
const library=fs.readFileSync(path.join(__dirname,'../src/lib/flowVersions.js'),'utf8');
const flow=fs.readFileSync(path.join(__dirname,'../src/lib/flowAutomations.js'),'utf8');
const routes=fs.readFileSync(path.join(__dirname,'../src/routes/flow.js'),'utf8');
const html=fs.readFileSync(path.join(__dirname,'../flow.html'),'utf8');
const client=fs.readFileSync(path.join(__dirname,'../js/flow-cloud.js'),'utf8');
assert.match(library,/CREATE TABLE IF NOT EXISTS flow_automation_versions/);
assert.match(library,/REFERENCES flow_automations\(id\) ON DELETE CASCADE/);
assert.match(library,/ORDER BY seq DESC/);
assert.match(library,/source_version_id/);
assert.match(flow,/await flowVersions\.record\(tx,row,'created'\)/);
assert.match(flow,/async function fork\(/);
assert.match(flow,/await flowVersions\.record\(tx,created,'created'\)/);
assert.match(flow,/enabled,next_run_at/);
assert.match(flow,/await flowVersions\.record\(tx,saved,'saved'\)/);
assert.match(flow,/FOR UPDATE/);
assert.match(flow,/await flowVersions\.record\(tx,row,'before_restore',\{force:true\}\)/);
assert.match(flow,/await flowVersions\.record\(tx,restored,'restored'/);
assert.match(flow,/enabled=FALSE,next_run_at=NULL/);
assert.match(flow,/Workflow changed\. Refresh version history/);
assert.match(routes,/router\.get\('\/:id\/versions'/);
assert.match(routes,/router\.get\('\/:id\/versions\/:versionId'/);
assert.match(routes,/router\.post\('\/:id\/versions\/:versionId\/restore'/);
assert.match(routes,/req\.user\.id/);
assert.match(html,/id="flowVersionsDialog"/);
assert.match(html,/id="openFlowVersions"/);
assert.match(html,/id="forkPublishedFlow"/);
assert.match(html,/id="flowVersionsFork"/);
assert.match(html,/id="flowVersionsRestore"/);
assert.match(html,/js\/flow-version-diff\.js/);
assert.match(client,/MoreFlowVersionDiff\.compare/);
assert.match(client,/forkPublished\(/);
assert.match(client,/refreshForkHistory\(/);
assert.match(html,/id="flowForkHistory"/);
assert.match(client,/expected_fingerprint:versions\.current_fingerprint/);
assert(routes.includes("router.post('/:id/forks'"));
assert.match(client,/expected_fingerprint:versionList\.current_fingerprint/);
assert.match(client,/Rerouted connections/);
assert.match(client,/Changed branch labels/);
assert.match(client,/Changed step settings/);
assert.match(client,/await load\(result\.automation\)/);
assert(routes.includes("router.patch('/:id/versions/:versionId/checkpoint'"));
assert(html.includes('id="flowCheckpointName"'));
assert(html.includes('id="flowCheckpointSave"'));
assert(html.includes('id="flowCheckpointUnpin"'));
assert(client.includes("updateCheckpoint(true)"));
assert(client.includes("updateCheckpoint(false)"));
for(const [,script] of html.matchAll(/<script(?:[^>]*)>([\s\S]*?)<\/script>/g)){
 if(script.trim())new Function(script);
}
console.log('MORE Flow version-history privacy and wiring tests passed.');
