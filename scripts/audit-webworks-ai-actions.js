'use strict';

// Offline capability audit. Uses disposable snapshots and a stubbed provider;
// never reads .env, contacts Gemini, or changes a saved project.
const assert = require('node:assert/strict');
const plans = require('../js/webworks-assistant-plan');
const service = require('../src/lib/webworksAssistant');

const snapshot = {
  page: 'audit', width: 1440, height: 900, html: null, breakpoint: 'desktop',
  order: ['heading', 'card', 'photo'],
  elements: {
    heading: { id: 'heading', type: 'text', x: 40, y: 40, width: 320, height: 60, text: 'Hello', fontSize: 32 },
    card: { id: 'card', type: 'frame', x: 100, y: 160, width: 400, height: 240, children: [
      { id: 'caption', type: 'text', x: 20, y: 20, width: 200, height: 40, text: 'Caption', fontSize: 24 },
    ] },
    photo: { id: 'photo', type: 'image', x: 800, y: 160, width: 200, height: 160, src: '/audit-only.png', alt: 'Disposable image', customMetadata: { keep: true } },
  },
};
const wholePage = { task: 'edit', ids: [], replace: false };

async function captureContract() {
  const keys = ['NEON_AI_GATEWAY_BASE_URL', 'NEON_AI_GATEWAY_TOKEN', 'WEBWORKS_AI_API_KEY', 'WEBWORKS_AI_MODEL', 'WEBWORKS_AI_BASE_URL', 'WEBWORKS_AI_VISION', 'GEMINI_API_KEY', 'GEMINI_MODEL', 'GEMINI_AI_MODEL'];
  const saved = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  const originalFetch = global.fetch;
  const contracts = {};
  try {
    keys.forEach(key => delete process.env[key]);
    process.env.GEMINI_API_KEY = 'offline-audit-placeholder';
    for (const [name, scope] of Object.entries({ wholePage, selected: { ...wholePage, ids: ['heading'] } })) {
      global.fetch = async (_url, options) => {
        const body = JSON.parse(options.body);
        contracts[name] = {
          responseFormat: body.response_format,
          capabilities: JSON.parse(body.input).context.capabilities,
        };
        return { ok: true, json: async () => ({ status: 'completed', steps: [
          { type: 'model_output', content: [{ type: 'text', text: JSON.stringify({ kind: 'reply', operation: 'reply', message: 'Offline audit.' }) }] },
        ] }) };
      };
      await service.complete({ history: [], message: 'Inspect available actions.', context: { scope } });
    }
    return contracts;
  } finally {
    global.fetch = originalFetch;
    keys.forEach(key => saved[key] === undefined ? delete process.env[key] : process.env[key] = saved[key]);
  }
}

async function main() {
  const before = JSON.stringify(snapshot), contracts = await captureContract();
  const operations = contracts.wholePage.capabilities.operations;
  assert.deepEqual(contracts.wholePage.responseFormat,{type:'text',mime_type:'application/json'});
  assert.deepEqual(contracts.selected.responseFormat,{type:'text',mime_type:'application/json'});
  assert(!contracts.selected.capabilities.operations.includes('insert'));
  const cases = {
    move:{ids:['heading'],dx:40}, resize:{ids:['card'],width:600}, scale:{ids:['card'],factor:2},
    align:{ids:['heading','photo'],direction:'left',reference:'selection'}, distribute:{ids:['heading','card','photo'],axis:'h'},
    duplicate:{ids:['photo']},group:{ids:['heading','photo']},
    reorder:{ids:['photo'],direction:'back'},reparent:{ids:['photo'],parentId:'card'},
  };
  const rows = [];
  let incomplete = false;
  for (const [operation, action] of Object.entries(cases)) {
    if (!operations.includes(operation)) {
      rows.push({action:operation,status:'Missing'}); incomplete = true; continue;
    }
    const result = plans.prepare({kind:'proposal',operation,action},snapshot,wholePage,'audit');
    assert(result.changes.length > 0);
    if (operation === 'duplicate') assert.equal(result.draft.elements[result.selectionIds[0]].src,'/audit-only.png');
    if (operation === 'scale') assert.equal(result.draft.elements.card.children[0].fontSize,48);
    rows.push({action:operation,status:'Draft verified'});
    if (operation === 'group') {
      if (!operations.includes('ungroup')) { rows.push({action:'ungroup',status:'Missing'}); incomplete=true; continue; }
      const restored = plans.prepare({kind:'proposal',operation:'ungroup',action:{ids:result.selectionIds}},result.draft,wholePage,'ungroup');
      assert(restored.draft.elements.heading && restored.draft.elements.photo);
      rows.push({action:'ungroup',status:'Draft verified'});
    }
  }
  const background = plans.prepare({kind:'proposal',operation:'insert',placement:'back',elements:[
    {type:'rect',props:{x:0,y:0,width:1440,height:900,fill:'#111111'}},
  ]},snapshot,wholePage,'background');
  assert.equal(background.draft.order[0],'background-1');
  assert.equal(JSON.stringify(snapshot),before,'all previews must preserve their source');
  console.log('Webworks AI action audit — OFFLINE, disposable previews only');
  if (operations.includes('batch')) {
    const combined = plans.prepare({kind:'proposal',operation:'batch',steps:[
      {operation:'edit',updates:[{id:'heading',props:{text:'Updated together'}}]},
      {operation:'move',action:{ids:['photo'],dx:40}},
    ]},snapshot,wholePage,'combined');
    assert.equal(combined.draft.elements.heading.text,'Updated together');
    assert.equal(combined.draft.elements.photo.x,840);
    rows.push({action:'batch',status:'Draft verified'});
  } else { rows.push({action:'batch',status:'Missing'}); incomplete=true; }
  assert.equal(JSON.stringify(snapshot),before,'combined previews must preserve the audit source');
  console.log('Whole-page operations:',operations.join(', '));
  console.log('Selected operations:',contracts.selected.capabilities.operations.join(', '));
  console.table(rows);
  console.log('Background insertion behind existing content: verified');
  console.log(incomplete?'INCOMPLETE: action coverage has gaps.':'PASS: action contract and disposable drafts verified. Live Gemini behavior is not tested.');
  process.exitCode = incomplete ? 2 : 0;
}

main().catch(error => {
  console.error('AUDIT ERROR:', error.message);
  process.exitCode = 1;
});
