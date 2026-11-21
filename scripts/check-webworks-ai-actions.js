'use strict';
// Called by ai:check:actions after the CLI has loaded the local provider config.
// Every request uses this disposable scene; nothing is written to project files.
const assert = require('node:assert/strict');
const service = require('../src/lib/webworksAssistant');
const plans = require('../js/webworks-assistant-plan');
const contexts = require('../js/webworks-assistant-context');
const {runStage} = require('./webworks-live-stage');
const timing = require('../js/webworks-assistant-timing');

module.exports = async function checkActions() {
  const rect = (id, label, x, width) => ({id,label,type:'rect',x,y:40,width,height:50,text:label,fontSize:20,rotation:0,textColor:'#ffffff'});
  const source = {
    page:'action-check',width:1440,height:900,breakpoint:'desktop',html:null,
    order:['frame','a','b','c','group'],
    elements:{
      a:rect('a','First card',20,100), b:rect('b','Second card',300,120), c:rect('c','Third card',700,80),
      frame:{id:'frame',label:'Navigation',type:'frame',x:0,y:300,width:1000,height:160,clipContent:false,children:[
        {id:'image',label:'Existing image',type:'image',x:20,y:20,width:120,height:80,src:'/checks/existing.png',alt:'Existing content'},
      ]},
      group:{id:'group',label:'Card group',type:'group',x:20,y:600,width:300,height:100,children:[rect('g1','Grouped first',0,100),rect('g2','Grouped second',180,100)]},
    },
    links:[],
  };
  const original = JSON.stringify(source), scope = {task:'edit',ids:[],replace:false};
  const cases = [
    ['move','Move First card 30 canvas pixels right and 10 down using the move action.',result=>{assert.equal(result.draft.elements.a.x,50);assert.equal(result.draft.elements.a.y,50);}],
    ['resize','Resize First card to 160 pixels wide, keeping its height.',result=>assert.equal(result.draft.elements.a.width,160)],
    ['scale','Scale First card by a factor of 2, including its typography.',result=>{assert.equal(result.draft.elements.a.width,200);assert.equal(result.draft.elements.a.fontSize,40);}],
    ['align','Align First card and Second card to their shared left edge, using selection bounds.',result=>assert.equal(result.draft.elements.b.x,20)],
    ['distribute','Distribute First card, Second card and Third card horizontally with equal visual gaps, keeping the outer extent.',result=>assert.equal(result.draft.elements.b.x,350)],
    ['duplicate','Duplicate Navigation and its existing image, offset 20 canvas pixels right and down. Preserve all its content.',result=>{const copied=result.draft.elements[result.selectionIds[0]];assert.equal(copied.x,20);assert.equal(copied.children[0].src,'/checks/existing.png');}],
    ['group','Group First card and Second card together without recreating them.',result=>assert.equal(result.draft.elements[result.selectionIds[0]].type,'group')],
    ['ungroup','Ungroup Card group while preserving both child layers.',result=>assert(result.draft.elements.g1&&result.draft.elements.g2&&!result.draft.elements.group)],
    ['reorder','Send First card behind all other page layers.',result=>assert.equal(result.draft.order[0],'a')],
    ['reparent','Move First card into Navigation while preserving its appearance and page position.',result=>{const child=result.draft.elements.frame.children.find(n=>n.id==='a');assert(child);assert.equal(child.x,20);assert.equal(child.y,-260);assert.equal(child.textColor,'#ffffff');}],
  ];
  for (const [operation,message,verify] of cases) {
    const started = Date.now();
    const context = contexts.build(source,{scope,pageName:'Disposable editing action check'});
    const proposal = await runStage(operation.toUpperCase(),timing.generation,signal=>service.complete({message,history:[],context},signal));
    assert.equal(proposal.kind,'proposal');
    assert.equal(proposal.operation,operation,'provider must use the dedicated '+operation+' action');
    const preview = plans.prepare(proposal,source,scope,'live-action');
    verify(preview);
    assert.equal(JSON.stringify(source),original,'preview must not mutate the source');
    console.log('LIVE '+operation.toUpperCase()+' OK ('+((Date.now()-started)/1000).toFixed(1)+'s): disposable draft validated.');
  }
  console.log('PASS: real provider proposals for all ten actions validated. No project files were changed.');
};
