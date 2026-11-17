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

function edit(updates, scope = wholePage) {
  return plans.prepare({ kind: 'proposal', operation: 'edit', updates }, snapshot, scope, 'audit');
}

function rejection(proposal) {
  try {
    plans.prepare({ kind: 'proposal', ...proposal }, snapshot, wholePage, 'audit');
    return null;
  } catch (error) {
    return error.message;
  }
}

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
          schema: body.response_format.schema,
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
  const before = JSON.stringify(snapshot);
  const contracts = await captureContract();
  const operations = contracts.wholePage.capabilities.operations;
  assert.deepEqual(contracts.wholePage.schema.properties.operation.enum.filter(name => name !== 'reply'), operations);

  const moved = edit([{ id: 'heading', props: { x: 120, y: 90 } }], { ...wholePage, ids: ['heading'] });
  assert.equal(moved.draft.elements.heading.x, 120);
  assert.equal(moved.draft.elements.heading.y, 90);
  const resized = edit([{ id: 'card', props: { width: 800, height: 480 } }]);
  assert.equal(resized.draft.elements.card.width, 800);
  const subtreeScaled = resized.draft.elements.card.children[0].width === 400 && resized.draft.elements.card.children[0].fontSize === 48;

  // These coordinates are supplied by the model, not calculated by an align tool.
  const aligned = edit([{ id: 'heading', props: { x: 100 } }, { id: 'photo', props: { x: 100 } }]);
  assert.equal(aligned.draft.elements.heading.x, aligned.draft.elements.photo.x);
  const distributed = edit([
    { id: 'heading', props: { x: 40 } },
    { id: 'card', props: { x: 400 } },
    { id: 'photo', props: { x: 840 } },
  ]);
  const { heading, card, photo } = distributed.draft.elements;
  assert.equal(card.x - (heading.x + heading.width), photo.x - (card.x + card.width));

  const probes = {
    duplicate: rejection({ operation: 'duplicate', ids: ['photo'] }),
    group: rejection({ operation: 'group', ids: ['heading', 'photo'] }),
    ungroup: rejection({ operation: 'ungroup', ids: ['card'] }),
    reorder: rejection({ operation: 'edit', updates: [{ id: 'photo', props: { zIndex: 0 } }] }),
    reparent: rejection({ operation: 'edit', updates: [{ id: 'photo', props: { parentId: 'card' } }] }),
  };
  const background = plans.prepare({ kind: 'proposal', operation: 'insert', elements: [
    { type: 'rect', props: { label: 'Background', x: 0, y: 0, width: 1440, height: 900, fill: '#111111' } },
  ] }, snapshot, wholePage, 'background').draft;
  const backgroundInFront = background.order.at(-1) === 'background-1';
  const imageClone = rejection({ operation: 'insert', elements: [
    { type: 'image', props: { x: 820, y: 180, width: 200, height: 160, src: '/audit-only.png' } },
  ] });
  assert.equal(JSON.stringify(snapshot), before, 'All audit previews must preserve their source');

  const rows = [
    ['Move', 'Partial', 'Selected-layer x/y edits work; no semantic translation command.'],
    ['Resize / scale', 'Partial', subtreeScaled ? 'Subtree scaling observed; dedicated scale command still absent.' : 'Width/height edits work; parent resizing does not proportionally scale child geometry or type.'],
    ['Align', operations.includes('align') ? 'Available' : 'Partial', 'Numeric alignment works when coordinates are supplied; no visual-bounds/reference solver is exposed.'],
    ['Distribute', operations.includes('distribute') ? 'Available' : 'Partial', 'Equal-gap numeric edits work when coordinates are supplied; no gap solver is exposed.'],
    ['Duplicate', probes.duplicate && imageClone ? 'Unavailable' : 'Review', 'No duplicate operation; image recreation through insert is rejected.'],
    ['Group / ungroup', probes.group && probes.ungroup ? 'Unavailable' : 'Review', 'No hierarchy-wrapping or unwrapping operation.'],
    ['Reorder', probes.reorder ? 'Unavailable' : 'Review', backgroundInFront ? 'zIndex edit rejected; new background appends in front.' : 'zIndex edit rejected; inspect insertion order.'],
    ['Reparent', probes.reparent ? 'Unavailable' : 'Review', 'parentId edit rejected; no move-into-container operation.'],
  ];
  console.log('Webworks AI action audit — OFFLINE, disposable previews only');
  console.log('Whole-page operations:', operations.join(', '));
  console.log('Selected operations:', contracts.selected.capabilities.operations.join(', '));
  console.table(rows.map(([action, status, evidence]) => ({ action, status, evidence })));
  console.log('Observed rejection messages:', JSON.stringify(probes, null, 2));
  console.log('INCOMPLETE: action coverage has gaps. This is an audit result, not a live Gemini or full-editing pass.');
  process.exitCode = 2;
}

main().catch(error => {
  console.error('AUDIT ERROR:', error.message);
  process.exitCode = 1;
});
