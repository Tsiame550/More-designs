'use strict';
// Opt-in real model verification on disposable data; never saves a project.
const assert = require('node:assert/strict');
const service = require('../src/lib/webworksAssistant');
const plans = require('../js/webworks-assistant-plan');
const contexts = require('../js/webworks-assistant-context');
const {runStage} = require('./webworks-live-stage');
const timing = require('../js/webworks-assistant-timing');

module.exports = async function checkCombinedProposal() {
  const source = {
    page:'combined-check',width:1440,height:900,html:null,breakpoint:'desktop',
    order:['nav','button','unused','heading'],
    elements:{
      nav:{id:'nav',type:'frame',label:'Navigation',x:0,y:0,width:1440,height:80,fill:'#eeeeee',children:[]},
      button:{id:'button',type:'rect',label:'Login button',x:1240,y:20,width:140,height:40,text:'Sign in',fill:'#222222',textColor:'#ffffff'},
      unused:{id:'unused',type:'text',label:'Unused navigation link',x:400,y:20,width:100,height:40,text:'Unused'},
      heading:{id:'heading',type:'text',label:'Page heading',x:80,y:240,width:600,height:100,text:'Original page heading',fontSize:40},
    },
    links:[{id:'obsolete',sourceId:'unused',targetFrameId:'nav'},{id:'keep',sourceId:'button',targetPageId:'another-page'}],
  };
  const before = JSON.stringify(source), scope = {task:'edit',ids:[],replace:false};
  const context = contexts.build(source,{scope,pageName:'Disposable combined editing check'});
  const started = Date.now();
  const proposal = await runStage('COMBINED PREVIEW',timing.generation,signal=>service.complete({
    history:[],context,
    message:'Make these changes together in one batch preview: delete the unused navigation link (id unused), change the existing button text to exactly Login, move that same button into Navigation (id nav) while preserving its page position and appearance, and add editable text More near the left inside Navigation. Use an insert result alias when moving the new text into Navigation; do not guess its generated ID. Preserve the page heading and everything else. Return one combined proposal, not an explanation.',
  },signal));
  assert.equal(proposal.kind,'proposal'); assert.equal(proposal.operation,'batch');
  const result = plans.prepare(proposal,source,scope,'live-batch'), nav = result.draft.elements.nav;
  assert(!result.draft.elements.unused);
  const button = nav.children.find(child=>child.id==='button');
  assert(button,'the existing button must move into the navigation');
  assert.equal(button.text,'Login'); assert.equal(button.textColor,'#ffffff');
  assert.equal(button.x,1240); assert.equal(button.y,20);
  assert.equal(button.width,140); assert.equal(button.height,40); assert.equal(button.fill,'#222222');
  const all = nodes => nodes.flatMap(node=>[node,...all(node.children||[])]);
  assert(all(nav.children).some(node=>node.type==='text' && node.text==='More'),'new brand text must be inside the navigation');
  assert.deepEqual(result.draft.elements.heading,source.elements.heading);
  assert.deepEqual(result.draft.links,[source.links[1]]);
  assert.equal(JSON.stringify(source),before,'the live check cannot mutate its source');
  console.log('LIVE COMBINED PREVIEW OK ('+((Date.now()-started)/1000).toFixed(1)+'s): edit, deletion, insertion and reparenting validated together.');
  console.log('PASS: real provider returned one valid transaction. No project files were changed.');
};
