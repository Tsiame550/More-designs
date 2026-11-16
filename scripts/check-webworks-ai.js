'use strict';
// Opt-in live check: two real provider requests against a disposable design.
// It does not save a file or change an existing project.
const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env'), quiet: true });
const service = require('../src/lib/webworksAssistant');
const plans = require('../js/webworks-assistant-plan');
const assert = require('node:assert/strict');
const cfg = service.config();
const redact = text => cfg.token ? String(text).split(cfg.token).join('[redacted]') : String(text);
const source = {
  page: 'connection-check', width: 1440, height: 900, html: null, breakpoint: 'desktop', order: ['headline'],
  elements: { headline: {id:'headline',type:'text',label:'Connection check heading',text:'Original heading',x:80,y:80,width:600,height:100,fontSize:40,textColor:'#202020'} },
};
const context = task => ({page:{id:source.page,name:'Disposable connection check',width:1440,height:900,breakpoint:'desktop',importedHtml:false},scope:{task,ids:task==='edit'?['headline']:[],replace:false},elements:Object.values(source.elements),truncated:false});
async function check() {
  if (!cfg.token || !cfg.model) throw Error('AI credentials/model are missing from this project’s .env.');
  console.log('Live provider:', cfg.gemini ? 'Google Gemini Interactions' : cfg.neon ? 'Neon gateway' : 'Configured AI provider');
  console.log('Model:', cfg.model);
  const before = JSON.stringify(source);
  let started = Date.now();
  const reply = await service.complete({message:'In one short sentence, say you can read this disposable connection test. Return a reply, not a proposal.',history:[],context:context('ask')},AbortSignal.timeout(60000));
  assert.equal(reply.kind,'reply');assert(!reply.local,'a local greeting cannot pass a live connection test');
  console.log('LIVE REPLY OK (' + ((Date.now()-started)/1000).toFixed(1) + 's):', redact(reply.message));
  started = Date.now();
  const proposal = await service.complete({message:'Change only the selected headline text to exactly "Connected with Gemini". Return an edit proposal updating id "headline"; preserve its other properties.',history:[],context:context('edit')},AbortSignal.timeout(60000));
  assert.equal(proposal.kind,'proposal','provider must return an editable proposal');
  const preview = plans.prepare(proposal, source, context('edit').scope, 'live-check');
  assert.equal(preview.draft.elements.headline.text,'Connected with Gemini');
  assert.equal(JSON.stringify(source),before,'preview must preserve the original design');
  console.log('LIVE EDIT PREVIEW OK (' + ((Date.now()-started)/1000).toFixed(1) + 's): native proposal validated; original design unchanged.');
  console.log('PASS: real provider reply and validated design proposal. No project files were changed.');
}
check().catch(error => {
  console.error('LIVE CHECK FAILED:', redact(error.name==='TimeoutError'||error.name==='AbortError'?'Provider did not complete the request within 60 seconds.':error.message));
  process.exitCode=1;
});
