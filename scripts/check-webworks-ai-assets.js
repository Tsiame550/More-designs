'use strict';
// Live model/search checks only. Native pixels/exports are covered in the browser suite.
const assert=require('node:assert/strict');
const service=require('../src/lib/webworksAssistant');
const tools=require('../src/lib/webworksAssistantAssets');
const plans=require('../js/webworks-assistant-plan');
const {runStage}=require('./webworks-live-stage');
const timing=require('../js/webworks-assistant-timing');
module.exports=async function() {
  for(const [source,query] of [['logos','Google'],['photos','forest']]) {
    const context={page:{id:'asset-check',width:1440,height:900,breakpoint:'desktop'},scope:{task:'edit',ids:[],replace:false},elements:[],assets:[]};
    const plan=await runStage('ASSET SEARCH '+source.toUpperCase(),timing.generation,signal=>service.complete({history:[],context,message:'Use search_assets with source '+source+' and query '+query+'. Insert one matching returned image as a native image at x=40,y=100,width=600,height=400 with appropriate alt text. Preserve existing content. Return a proposal using its actual returned assetId. Do not invent an image or URL.'},signal));
    assert.equal(plan.kind,'proposal','The provider must return an image proposal, not merely describe an image.');plans.validateShape(plan);
    const catalog=tools.verify(plan.assetCatalog || []);tools.validate(plan,catalog,context);
    const refs=[];
    function visit(row){if(row.type==='image')refs.push(row.props.assetId);(row.children || []).forEach(visit);}
    for(const step of plan.operation==='batch'?plan.steps:[plan])(step.elements || []).forEach(visit);
    assert(refs.some(id=>id.startsWith('media:'+source+':')),'The proposal must reference a real search result from the requested source.');
    console.log('LIVE '+source.toUpperCase()+' SEARCH OK: returned image reference and source metadata validated.');
  }
  console.log('PASS: real model-directed asset searches and proposal references. No project files changed. Image loading, visual review and export require the browser check.');
};
