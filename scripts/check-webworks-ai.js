'use strict';
// Opt-in live checks against disposable designs, including dedicated actions with --actions.
// It does not save a file or change an existing project.
const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env'), quiet: true });
const service = require('../src/lib/webworksAssistant');
const plans = require('../js/webworks-assistant-plan');
const assert = require('node:assert/strict');
const { runStage, describeFailure } = require('./webworks-live-stage');
const timing = require('../js/webworks-assistant-timing');
const cfg = service.config();
const redact = text => cfg.token ? String(text).split(cfg.token).join('[redacted]') : String(text);
const source = {
  page: 'connection-check', width: 1440, height: 900, html: null, breakpoint: 'desktop', order: ['headline','button'],
  elements: { button:{id:'button',type:'rect',label:'Button',text:'signin',x:1260,y:12,width:140,height:46,fill:'#b54a4a',textColor:'#ffffff'}, headline: {id:'headline',type:'text',label:'Connection check heading',text:'Original heading',x:80,y:80,width:600,height:100,fontSize:40,textColor:'#202020'} },
};
const context = task => ({page:{id:source.page,name:'Disposable connection check',width:1440,height:900,breakpoint:'desktop',importedHtml:false},scope:{task,ids:task==='edit'?['button']:[],replace:false},elements:Object.values(source.elements),truncated:false});
async function check() {
  if (!cfg.token || !cfg.model) throw Error('AI credentials/model are missing from this project’s .env.');
  console.log('Live provider:', cfg.gemini ? cfg.geminiApi==='generate-content'?'Google Gemini Generate Content':'Google Gemini Interactions' : cfg.neon ? 'Neon gateway' : 'Configured AI provider');
  console.log('Model:', cfg.model);
  if (process.argv.includes('--assets')) return require('./check-webworks-ai-assets')();
  if (process.argv.includes('--review')) return require('./check-webworks-ai-review')();
  if (process.argv.includes('--batch')) return require('./check-webworks-ai-batch')();
  if (process.argv.includes('--actions')) return require('./check-webworks-ai-actions')();
  const before = JSON.stringify(source);
  let started = Date.now();
  const reply = await runStage('REPLY',timing.request,signal=>service.complete({message:'In one short sentence, say you can read this disposable connection test. Return a reply, not a proposal.',history:[],context:context('ask')},signal));
  assert.equal(reply.kind,'reply');assert(!reply.local,'a local greeting cannot pass a live connection test');
  console.log('LIVE REPLY OK (' + ((Date.now()-started)/1000).toFixed(1) + 's):', redact(reply.message));
  if (cfg.vision) {
    started = Date.now();
    const visual = {status:'available',images:[{label:'Disposable canvas view',mimeType:'image/png',data:require('node:fs').readFileSync(path.join(__dirname,'fixtures/webworks-vision.png')).toString('base64'),width:256,height:160,bounds:{x:0,y:0,width:256,height:160}}]};
    const visualReply = await runStage('CANVAS VIEW',timing.request,signal=>service.complete({message:'What color is the large square in the attached canvas image? Name its color in one sentence. Use the image, not assumptions about the document.',history:[],context:{page:{id:'visual-check',name:'Disposable visual check',width:256,height:160,breakpoint:'desktop'},scope:{task:'ask',ids:[],replace:false},elements:[],truncated:false},visual},signal));
    assert.equal(visualReply.kind,'reply');
    assert.equal(visualReply.contextUsed.visual,'available');
    assert.match(visualReply.message,/\bred\b/i,'the provider must read the visual input, not merely accept a request');
    console.log('LIVE CANVAS VIEW OK (' + ((Date.now()-started)/1000).toFixed(1) + 's): provider identified visual content absent from layer data.');
  } else console.log('CANVAS VIEW SKIPPED: vision is disabled for the configured provider.');
  started = Date.now();
  const proposal = await runStage('EDIT',timing.request,signal=>service.complete({message:'Change only the selected button text to exactly "login". Return an edit proposal updating id "button"; preserve its other properties.',history:[],context:context('edit')},signal));
  assert.equal(proposal.kind,'proposal','provider must return an editable proposal');
  const preview = plans.prepare(proposal, source, context('edit').scope, 'live-check');
  const expected = JSON.parse(before);
  expected.elements.button.text = 'login';
  assert.deepEqual(preview.draft,expected,'the proposal must change only the selected button text');
  assert.equal(JSON.stringify(source),before,'preview must preserve the original design');
  console.log('LIVE EDIT PREVIEW OK (' + ((Date.now()-started)/1000).toFixed(1) + 's): native proposal validated; original design unchanged.');
  started = Date.now();
  const deletionContext = context('edit');
  deletionContext.scope.ids = ['headline'];
  const deletion = await runStage('DELETE',timing.request,signal=>service.complete({message:'Delete only the selected heading layer with exact id "headline". Remove the node using a delete proposal; keep the button and everything else unchanged.',history:[],context:deletionContext},signal));
  assert.equal(deletion.kind,'proposal');
  assert.equal(deletion.operation,'delete','a property patch cannot pass a real deletion check');
  const deletedPreview = plans.prepare(deletion,source,deletionContext.scope,'live-delete');
  const expectedDeletion = JSON.parse(before);
  delete expectedDeletion.elements.headline;
  expectedDeletion.order = expectedDeletion.order.filter(id => id !== 'headline');
  assert.deepEqual(deletedPreview.draft,expectedDeletion,'delete exactly the requested node and retain every other property');
  assert.equal(JSON.stringify(source),before,'deletion preview must preserve the original design');
  console.log('LIVE DELETE PREVIEW OK (' + ((Date.now()-started)/1000).toFixed(1) + 's): target node removed from the draft; original design unchanged.');
  started = Date.now();
  const compositionContext = context('edit');
  compositionContext.scope.ids = [];
  const composition = await runStage('COMPOSITION',timing.request,signal=>service.complete({message:'Create a compact landing page for a fictional bank, with a hero and two features. Insert a new frame with editable text children below the existing design, starting at y=900. Preserve all existing layers. Include x, y, width and height on every new frame and child. Extend the page height to contain the new section. Do not invent interest rates, guarantees or testimonials. Use frames, text, rectangles and ellipses only in this disposable geometry check; do not search assets or insert images.',history:[],context:compositionContext},signal));
  assert.equal(composition.kind,'proposal','provider must return a composition proposal');
  assert.equal(composition.operation,'insert','existing content must be preserved');
  const compositionPreview = plans.prepare(composition, source, compositionContext.scope, 'live-composition');
  assert(compositionPreview.draft.order.length > source.order.length,'composition must add editable layers');
  assert.deepEqual(compositionPreview.draft.order.slice(0,source.order.length),source.order,'existing layer order must be preserved');
  for (const [id,node] of Object.entries(source.elements)) assert.deepEqual(compositionPreview.draft.elements[id],node,'existing layers must be preserved');
  assert.equal(JSON.stringify(source),before,'composition preview must preserve the original design');
  console.log('LIVE COMPOSITION PREVIEW OK (' + ((Date.now()-started)/1000).toFixed(1) + 's): new layer dimensions validated; original design unchanged.');
  console.log('PASS: real provider reply, text edit, deletion and composition validated. No project files were changed.');
}
check().catch(error => {
  console.error('LIVE CHECK FAILED:', redact(describeFailure(error)));
  if (error.providerDiagnostic) console.error('Provider detail (local check only):', redact(error.providerDiagnostic));
  process.exitCode=1;
});
