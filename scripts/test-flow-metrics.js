'use strict';

/**
 * MORE Flow operations dashboard regression tests.
 * Database behavior is mocked; no external services or credentials required.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');

const read = p => fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
const requests = [];
let owner = true, empty = false;
const db = {
  async get(sql,params) {
    requests.push({sql,params});
    if (sql.includes('SELECT id FROM flow_automations')) return owner?{id:'flow-one'}:null;
    if (sql.includes('avg_elapsed_ms')) return empty?
      {total:0,succeeded:0,failed:0,queued:0,running:0,avg_elapsed_ms:null}:
      {total:10,succeeded:7,failed:2,queued:1,running:0,avg_elapsed_ms:1250};
    throw Error('Unexpected get query');
  },
  async all(sql,params) {
    requests.push({sql,params});
    if (sql.includes('TO_CHAR')) return empty?[]:[
      {day:'2026-11-08',total:10,succeeded:7,failed:2}
    ];
    if (sql.includes('WHEN error ILIKE')) return empty?[]:
      [{category:'Execution error',count:2}];
    throw Error('Unexpected all query');
  }
};

const original = Module._load;
Module._load = function(request,parent,isMain) {
  if ((parent?.filename||'').replaceAll('\\','/').endsWith('/src/lib/flowMetrics.js')
      && request === './db') return db;
  return original.call(this,request,parent,isMain);
};
let metrics;
try { metrics=require('../src/lib/flowMetrics'); }
finally { Module._load=original; }

async function main(){
  assert.equal(metrics.periodDays('7'),7);
  assert.equal(metrics.periodDays('30'),30);
  assert.throws(()=>metrics.periodDays('100'),/days must/);
  const result=await metrics.metrics('user-one','flow-one','7');
  assert.equal(result.total,10);
  assert.equal(result.success_rate,77.8);
  assert.equal(result.avg_elapsed_ms,1250);
  assert.equal(result.queued,1);
  assert.equal(result.daily[0].day,'2026-11-08');
  assert.deepEqual(result.failure_categories,[{category:'Execution error',count:2}]);
  for (const request of requests) {
    assert.match(request.sql,/user_id=\?/,'Every metrics query must be user-scoped');
    // Ownership lookup uses (automationId,userId); aggregate jobs queries
    // use (userId,automationId,days), matching their SQL placeholder order.
    if (request.sql.includes('SELECT id FROM flow_automations')) {
      assert.deepEqual(request.params,['flow-one','user-one']);
    } else {
      assert.equal(request.params[0], 'user-one');
      assert.equal(request.params[1], 'flow-one');
    }
    if (request.sql.includes('FROM jobs')) {
      assert.match(request.sql,/payload::jsonb->>'automationId'/);
      assert.match(request.sql,/created_at::timestamptz >=/);
      assert.doesNotMatch(request.sql,/\bcreated_at >= NOW\(\)/,
        'jobs.created_at is TEXT and must be cast before time filtering');
    }
  }
  const durationSql=requests.find(item=>item.sql.includes('avg_elapsed_ms'))?.sql;
  assert.match(durationSql,/NULLIF\(finished_at,''\)::timestamp AT TIME ZONE 'UTC'/);
  assert.match(durationSql,/created_at::timestamp AT TIME ZONE 'UTC'/);
  assert.match(durationSql,/created_at::timestamptz/);
  const dailySql=requests.find(item=>item.sql.includes('TO_CHAR'))?.sql;
  assert.match(dailySql,/DATE_TRUNC\('day', created_at::timestamptz/);
  // Browser must interpret timestamp strings without a zone as UTC.
  const cloudSource=read('js/flow-cloud.js');
  assert.match(cloudSource,/function jobTimestamp\(value\)/);
  assert.match(cloudSource,/jobTimestamp\(run.finished_at\) - jobTimestamp\(run.created_at\)/);
  const helper=cloudSource.slice(cloudSource.indexOf('function jobTimestamp('),
    cloudSource.indexOf('function displayDate('));
  const parseJob=new Function(helper+'; return jobTimestamp;')();
  const start='2026-11-09T18:10:39.000Z';
  const finish='2026-11-09 18:10:39.069';
  assert.equal(parseJob(finish)-parseJob(start),69);
  assert.ok(Number.isNaN(parseJob(null)));
  requests.length=0; owner=false;
  assert.equal(await metrics.metrics('user-two','flow-one',7),null);
  assert.equal(requests.length,1,'Missing ownership must stop all further queries');
  owner=true; empty=true;
  const blank=await metrics.metrics('user-one','flow-one',30);
  assert.equal(blank.success_rate,null);
  assert.equal(blank.avg_elapsed_ms,null);
  assert.deepEqual(blank.daily,[]);
  assert.deepEqual(blank.failure_categories,[]);

  const route=read('src/routes/flow.js');
  const page=read('flow.html');
  const ui=read('js/flow-cloud.js');
  assert.match(route,/router\.get\('\/:id\/metrics'/);
  for (const id of ['operationsPeriod','operationsTotal','operationsSuccess',
    'operationsElapsed','operationsPressure','operationsTrend','operationsFailures',
    'operationsStatus']) assert.ok(page.includes('id="'+id+'"'));
  assert.match(ui,/async function refreshOperations/);
  assert.match(ui,/operationsPeriod.*addEventListener\('change'/);
  assert.match(ui,/replaceChildren\(\)/);
  console.log('MORE Flow operations metrics checks passed.');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
