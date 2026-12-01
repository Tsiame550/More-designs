'use strict';
/* Phase 2 smoke tests: no database required. Run: node scripts/test-flow-cloud.js */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const engine = require('../js/flow-engine');
const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');
const editor = read('flow.html');
const client = read('js/flow-cloud.js');
const api = read('src/routes/flow.js');
const scheduler = read('src/lib/flowAutomations.js');
const worker = read('src/worker.js');
const handlers = read('src/jobs/handlers.js');
const server = read('server.js');

for (const id of ['cloudFlows','triggerMode','scheduleMinutes','cloudSave','cloudRefresh',
  'cloudToggle','cloudRun','webhookUrl','copyWebhook','cloudRuns']) {
  assert.match(editor, new RegExp('id="' + id + '"'), 'Missing editor control: ' + id);
}
assert.match(editor, /<script src="\/js\/flow-cloud\.js"><\/script>/);
/* The history controls must exist before the synchronous cloud script runs.
 * Otherwise historyStatusFilter.addEventListener throws during initialization
 * and the "View all" handler never gets registered.
 */
const historyScriptAt=editor.indexOf('<script src="/js/flow-cloud.js"></script>');
const historyDialogAt=editor.indexOf('<dialog id="runHistoryDialog"');
assert.ok(historyDialogAt>=0 && historyDialogAt<historyScriptAt,
  'History dialog must be parsed before the cloud script initializes');
for(const id of ['historyStatusFilter','historyRefresh','historyClose',
  'historyRunRows','historyDetail','runHistoryDialog']){
  const location=editor.indexOf('id="'+id+'"');
  assert.ok(location>=0 && location<historyScriptAt,
    'History control missing or initialized too late: '+id);
}
assert.match(client,/\$\('openRunHistory'\)\.addEventListener\('click',openOperationsDashboard\)/);

assert.match(editor, /window\.moreFlowEditor\s*=/);
/* Persisted canvas edits and cloud selection must survive reload. */
const editorMark=editor.slice(editor.indexOf('function mark(){'),editor.indexOf('function persist('));
assert.match(editorMark,/localStorage\.setItem\(store,JSON\.stringify\(flow\)\)/);
assert.match(client,/moreFlowAccount\.sessionKey\('selected'\)/);
assert.match(client,/moreFlowAccount\.sessionKey\('unsaved'\)/);
assert.match(client,/remember\(selectionKey,item\.id\)/);
assert.match(client,/remember\(unsavedKey,'1'\)/);
assert.match(client,/remember\(unsavedKey,''\)/);
assert.match(client,/refresh\(selectedOnReload,\{preserveTriggerSettings:/);
assert.match(client,/editor\.hasLocalDraft\(\) && hasUnpublishedChanges\(\)/);
assert.match(client,/await load\(last\)/);

// Execution history must show runs and step details without forcing users to
// zoom out. The much taller performance overview is opt-in via a disclosure.
const historyMarkup=editor.slice(editor.indexOf('<dialog id="runHistoryDialog"'),
  editor.indexOf('</dialog>',editor.indexOf('<dialog id="runHistoryDialog"')));
assert.ok(historyMarkup.indexOf('class="run-metrics"') <
  historyMarkup.indexOf('id="operationsDrawer"'));
assert.ok(historyMarkup.indexOf('id="operationsDrawer"') <
  historyMarkup.indexOf('class="run-history-body"'));
assert.match(historyMarkup,/<details id="operationsDrawer" class="operations-drawer">/);
assert.match(historyMarkup,/<summary>Performance overview and operational alerts/);
assert.ok(!/<details[^>]*\bopen\b/.test(historyMarkup),
  'Monitoring should remain collapsed until requested');
assert.match(editor, /\.run-history-body\{min-height:180px\}/);

assert.match(client, /\/flow\/.*\/runs/);
assert.match(client, /'PATCH'/);
assert.match(client, /'PUT'/);
assert.match(client, /'POST'/);
assert.match(client, /more_api_token/);
assert.match(api, /router\.post\('\/hooks\/:id\/:secret'/);
assert.match(api, /router\.get\('\/:id\/runs'/);
assert.match(api, /router\.put\('\/:id'/);
assert.match(scheduler, /FOR UPDATE SKIP LOCKED/);
assert.match(scheduler, /crypto\.timingSafeEqual/);
assert.match(scheduler, /enabled=FALSE,next_run_at=NULL/);
assert.match(worker, /flowAutomations\.dispatchDue/);
assert.match(worker, /clearInterval\(scheduler\)/);
assert.match(handlers, /'flow\.run': executeFlow/);
assert.match(server, /app\.use\('\/flow', flowRoutes\)/);
assert.match(server, /await flowAutomations\.init\(\)/);

const example = {name:'Smoke', nodes:[
  {id:'t',type:'trigger',config:{}},
  {id:'s',type:'set',config:{key:'message',value:'Hello {{name}}'}},
  {id:'l',type:'log',config:{message:'{{message}}'}}
],edges:[{from:'t',to:'s'},{from:'s',to:'l'}]};
(async () => {
  assert.equal(engine.validate(example).start.id, 't');
  const result = await engine.run(example,{name:'More'});
  assert.equal(result.status,'success');
  assert.deepEqual(result.logs,['Hello More']);
  console.log('MORE Flow Phase 2 smoke tests passed (static wiring + engine).');
})().catch(e => { console.error(e);process.exitCode=1; });
