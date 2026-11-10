'use strict';
/** Regression checks use in-memory streams and connector spies, never provider writes. */
const assert = require('node:assert/strict');
const { readText } = require('../src/lib/flowResponse');
const engine = require('../js/flow-engine');
async function main() {
  let produced = 0, cancelled = false;
  const stream = new ReadableStream({
    pull(controller) { produced++; controller.enqueue(new Uint8Array(4096)); },
    cancel() { cancelled = true; }
  }, { highWaterMark: 0 });
  await assert.rejects(readText(new Response(stream)), /size limit/);
  assert.equal(cancelled, true);
  assert.equal(produced, 5, 'Stop on the first chunk exceeding 16 KB');
  assert.equal(await readText(new Response('Hello 🌍')), 'Hello 🌍');
  assert.equal(await readText(new Response(null)), '');
  await assert.rejects(readText(new Response('x', {headers:{'content-length':'20000'}})), /size limit/);
  for (const type of ['http','slack_message','github_issue','airtable_create','notion_page']) {
    let calls = 0;
    const flow = {nodes:[{id:'start',type:'trigger'},
      {id:'first',type:'http',config:{}},
      {id:'bad',type,config:{output:'__proto__'}}],
      edges:[{from:'start',to:'first'},{from:'first',to:'bad'}]};
    const result = await engine.run(flow, {}, {httpAction:async()=>{calls++;return {};}});
    assert.equal(result.status, 'failed');
    assert.equal(calls, 0, 'Invalid downstream output must block earlier writes');
  }
  const flow = {nodes:[{id:'start',type:'trigger'}], edges:[]};
  for (let i=1;i<150;i++) {
    flow.nodes.push({id:'n'+i,type:'log',config:{message:'ok'}});
    flow.edges.push({from:i===1?'start':'n'+(i-1),to:'n'+i});
  }
  const input = {text:'x'.repeat(250000)};
  const cloud = await engine.run(flow,input,{snapshots:false});
  assert.equal(cloud.status,'success');
  assert.equal(cloud.events.length,150);
  assert(cloud.events.every(event=>!('snapshot' in event)));
  const preview = await engine.run(flow,input);
  assert(preview.events.some(event=>event.snapshotOmitted));
  assert(preview.events.reduce((n,e)=>n+(e.snapshot?Buffer.byteLength(JSON.stringify(e.snapshot)):0),0)<=2*1024*1024);
  await assert.rejects(engine.run(flow,{text:'x'.repeat(1024*1024)}), /input exceeds/);
  const growing = {nodes:[{id:'t',type:'trigger'},{id:'s',type:'set',config:{key:'copy',value:'{{text}}'}}],edges:[{from:'t',to:'s'}]};
  const exceeded = await engine.run(growing,{text:'x'.repeat(600000)},{snapshots:false});
  assert.equal(exceeded.status,'failed');
  assert.match(exceeded.error,/state exceeds/);
  console.log('Flow bounded streams, preflight effects, and execution memory checks passed');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
