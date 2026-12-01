'use strict';

/**
 * Execution debugger regression tests.
 *
 * Dependencies are mocked so this suite checks trace persistence without
 * PostgreSQL, browser automation, external API calls or real credentials.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');

const example = {
  status:'failed',
  error:'Expected test failure',
  events:[
    {nodeId:'start',type:'trigger',status:'success',at:'2026-11-08T00:00:00Z',
      snapshot:{privateToken:'must-not-be-stored'}},
    {nodeId:'send',type:'http',status:'error',at:'2026-11-08T00:00:01Z',
      error:'Expected test failure',snapshot:{secret:'must-not-be-stored'}}
  ],
  data:{apiKey:'must-not-be-stored'},
  logs:['must-not-be-stored']
};

let written = null;
const db = {
  async get(sql) {
    if (sql.includes('flow_automations')) return {
      id:'flow-one',user_id:'user-one',definition:{nodes:[],edges:[]}
    };
    if (sql.includes('SELECT * FROM jobs')) return {id:'run-one',attempts:1,max_attempts:1};
    return null;
  },
  async run(sql,params) { written={sql,params}; },
  async all(){return []}
};
const engine = { run:async()=>example };
const source = fs.readFileSync(path.join(__dirname,'..','js','flow-cloud.js'),'utf8');
const page = fs.readFileSync(path.join(__dirname,'..','flow.html'),'utf8');

const load = Module._load;
Module._load=function(request,parent,isMain) {
  const parentPath=(parent?.filename || '').replaceAll('\\','/');
  if (parentPath.endsWith('/src/lib/flowAutomations.js')) {
    if (request === './db') return db;
    if (request === '../../js/flow-engine') return engine;
    if (request === './jobs') return {enqueue:async()=>({id:'run'})};
    if (request === './flowHttpAction') return {httpAction:async()=>{}};
    if (['./flowSlack','./flowGitHub','./flowAirtable','./flowNotion','./flowApiCredentials']
      .includes(request)) return {};
    if (request === 'uuid') return {v4:()=> 'test-id'};
  }
  if (parentPath.endsWith('/src/lib/jobs.js')) {
    if (request === './db') return db;
    if (request === 'uuid') return {v4:()=> 'test-id'};
  }
  return load.call(this,request,parent,isMain);
};
let automations,jobs;
try {
  automations=require('../src/lib/flowAutomations');
  jobs=require('../src/lib/jobs');
} finally { Module._load=load; }

async function main(){
  let err;
  try { await automations.execute({
    user_id:'user-one',payload:{automationId:'flow-one',input:{},definitionFingerprint:require('../src/lib/flowRevision').fingerprint({nodes:[],edges:[]})}
  }); } catch(e){ err=e; }
  assert.ok(err);
  assert.equal(err.message,'Step failed. Check its configuration and connection.');
  assert.equal(err.flowTrace.status,'failed');
  assert.equal(err.flowTrace.events.length,2);
  assert.equal(err.flowTrace.events[1].nodeId,'send');
  assert.equal(err.flowTrace.events[1].status,'error');
  assert.ok(!JSON.stringify(err.flowTrace).includes('must-not-be-stored'));

  await jobs.fail('run-one',err.message,{retry:false,trace:err.flowTrace});
  assert.match(written.sql,/result = \?/);
  assert.match(written.sql,/status = 'running'/);
  const persisted=JSON.parse(written.params[1]);
  assert.equal(persisted.events[0].nodeId,'start');
  assert.equal(persisted.events[1].status,'error');
  assert.ok(!JSON.stringify(persisted).includes('must-not-be-stored'));
  assert.match(source,/debugger-step/);
  assert.match(source,/showCloudTrace/);
  assert.match(page,/showCloudTrace\(events, focusId\)/);
  console.log('MORE Flow debugger regression checks passed.');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
