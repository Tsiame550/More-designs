'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const plans = require('../js/webworks-assistant-plan');
const service = require('../src/lib/webworksAssistant');

const clone = value => JSON.parse(JSON.stringify(value));
const layer = (id, props = {}) => ({ id, type: 'rect', x: 0, y: 0, width: 100, height: 50, rotation: 0, ...props });
const source = {
  page: 'home', width: 1440, height: 900, html: null, breakpoint: 'desktop',
  order: ['a', 'b', 'c', 'frame', 'rotated'],
  elements: {
    a: layer('a', { x: 10, y: 30, text: 'Sign in', textColor: '#ffffff', responsive: { mobile: { width: 80 } } }),
    b: layer('b', { x: 250, y: 80, width: 200 }),
    c: layer('c', { x: 700, y: 120 }),
    frame: layer('frame', { type: 'frame', x: 100, y: 300, width: 400, height: 200, children: [
      layer('title', { type: 'text', x: 20, y: 20, text: 'A title', fontSize: 24 }),
      layer('image', { type: 'image', x: 140, y: 50, src: '/existing.png', alt: 'Existing asset', metadata: { author: 'Designer' } }),
    ] }),
    rotated: layer('rotated', { type: 'frame', x: 800, y: 300, width: 200, height: 200, rotation: 90, children: [
      layer('nested', { x: 10, y: 20, width: 40, height: 20 }),
    ] }),
  },
  links: [{ id: 'link-one', sourceId: 'title', targetFrameId: 'frame', scrollTargetId: 'image', validationTargetId: 'title', targetPageId: 'other-page' }],
};
const whole = { task: 'edit', ids: [], replace: false };
function prepare(operation, action, snap = source, scope = whole, prefix = 'test') {
  const before = JSON.stringify(snap);
  try { return plans.prepare({ kind: 'proposal', operation, action }, snap, scope, prefix); }
  finally { assert.equal(JSON.stringify(snap), before, 'actions never mutate the source, including on failure'); }
}
function close(actual, expected) { assert(Math.abs(actual - expected) < 1e-7, `${actual} should equal ${expected}`); }

const moved = prepare('move', { ids: ['a'], dx: 30, dy: -10 }, source, { ...whole, ids: ['a'] });
assert.equal(moved.draft.elements.a.x, 40);
assert.equal(moved.draft.elements.a.y, 20);
assert.equal(moved.draft.elements.a.textColor, '#ffffff');
assert.deepEqual(moved.draft.elements.a.responsive, source.elements.a.responsive);
const localMove = prepare('move', { ids: ['nested'], dx: 30 });
close(localMove.draft.elements.rotated.children[0].x, 10);
close(localMove.draft.elements.rotated.children[0].y, -10);
const once = prepare('move', { ids: ['frame', 'title'], dx: 10 });
assert.equal(once.draft.elements.frame.x, 110);
assert.equal(once.draft.elements.frame.children[0].x, 20, 'ancestor plus child targets move once');
const resized = prepare('resize', { ids: ['frame'], width: 800, height: 400 });
assert.equal(resized.draft.elements.frame.width, 800);
assert.deepEqual(resized.draft.elements.frame.children, source.elements.frame.children, 'box resize is distinct from scaling');
const lineSource = clone(source); lineSource.elements.a.type = 'line'; lineSource.elements.a.height = 0;
assert.equal(prepare('duplicate',{ids:['a']},lineSource).draft.elements['test-action-1'].height,0,'existing zero-height lines can be duplicated');
const scaled = prepare('scale', { ids: ['frame'], factor: 2 });
assert.equal(scaled.draft.elements.frame.width, 800);
assert.equal(scaled.draft.elements.frame.children[0].x, 40);
assert.equal(scaled.draft.elements.frame.children[0].fontSize, 48);
const noAppearance = prepare('scale', { ids: ['frame'], factor: 2, scaleAppearance: false });
assert.equal(noAppearance.draft.elements.frame.children[0].fontSize, 24);
const aligned = prepare('align', { ids: ['a', 'b'], direction: 'left', reference: 'selection' });
assert.equal(aligned.draft.elements.b.x, 10);
assert.equal(aligned.draft.elements.b.y, 80);
const centered = prepare('align', { ids: ['a'], direction: 'center-h', reference: 'artboard' });
assert.equal(centered.draft.elements.a.x, 670);
const rotatedLeft = prepare('align', { ids: ['nested'], direction: 'left', reference: 'artboard' });
// Before alignment the nested rectangle's world center is (970,330), visual width 20.
close(rotatedLeft.draft.elements.rotated.children[0].x, 10);
close(rotatedLeft.draft.elements.rotated.children[0].y, 980);
const distributed = prepare('distribute', { ids: ['c', 'a', 'b'], axis: 'h' });
assert.equal(distributed.draft.elements.a.x, 10);
assert.equal(distributed.draft.elements.c.x, 700);
assert.equal(distributed.draft.elements.b.x, 305);

const backward = prepare('reorder', { ids: ['b', 'c'], direction: 'backward' });
assert.deepEqual(backward.draft.order, ['b', 'c', 'a', 'frame', 'rotated']);
assert.deepEqual(prepare('reorder', { ids: ['a'], direction: 'front' }).draft.order, ['b', 'c', 'frame', 'rotated', 'a']);
assert.deepEqual(prepare('reorder', { ids: ['image'], direction: 'back' }).draft.elements.frame.children.map(n => n.id), ['image', 'title']);
const nested = prepare('reparent', { ids: ['a'], parentId: 'rotated' });
assert(!nested.draft.elements.a);
assert(!nested.draft.order.includes('a'));
const nestedA = nested.draft.elements.rotated.children.at(-1);
close(nestedA.x, -295); close(nestedA.y, 915); close(nestedA.rotation, -90);
assert.equal(nestedA.textColor, '#ffffff');
const restored = prepare('reparent', { ids: ['a'], parentId: '' }, nested.draft);
close(restored.draft.elements.a.x, source.elements.a.x);
close(restored.draft.elements.a.y, source.elements.a.y);
close(restored.draft.elements.a.rotation, 0);
for (const flip of ['flipH', 'flipV']) {
  const flipped = clone(source); flipped.elements.rotated[flip] = true;
  const inserted = prepare('reparent', { ids: ['a'], parentId: 'rotated' }, flipped);
  assert.equal(inserted.draft.elements.rotated.children.at(-1)[flip], true);
  const removed = prepare('reparent', { ids: ['a'], parentId: '' }, inserted.draft);
  close(removed.draft.elements.a.x,10); close(removed.draft.elements.a.y,30); close(removed.draft.elements.a.rotation,0);
  assert.equal(!!removed.draft.elements.a[flip], false, 'reparent preserves the world orientation through mirrored containers');
}

const grouped = prepare('group', { ids: ['b', 'a'], label: 'Navigation' }, source, { ...whole, ids: ['a', 'b'] });
const groupId = grouped.selectionIds[0], group = grouped.draft.elements[groupId];
assert.deepEqual(grouped.draft.order, [groupId, 'c', 'frame', 'rotated']);
assert.deepEqual(group.children.map(n => n.id), ['a', 'b']);
assert.equal(group.children[0].x, 0);
assert.equal(group.children[1].x, 240);
const ungrouped = prepare('ungroup', { ids: [groupId] }, grouped.draft);
assert.deepEqual(ungrouped.draft.order, source.order);
for (const id of ['a', 'b']) assert.deepEqual(ungrouped.draft.elements[id], source.elements[id], 'ungroup retains original IDs, appearance and pose');
assert.deepEqual(ungrouped.draft.links, source.links);
const rotatedGroup = clone(grouped.draft); rotatedGroup.elements[groupId].rotation = 90;
const rotatedUngroup = prepare('ungroup', { ids: [groupId] }, rotatedGroup);
close(rotatedUngroup.draft.elements.a.rotation, 90);
assert.equal(rotatedUngroup.draft.elements.a.id, 'a');

const duplicated = prepare('duplicate', { ids: ['frame'], dx: 60, dy: 15 }, source, { ...whole, ids: ['frame'] });
const duplicate = duplicated.draft.elements[duplicated.selectionIds[0]];
assert.equal(duplicate.x, 160); assert.equal(duplicate.y, 315);
assert.deepEqual(duplicate.children[1].metadata, { author: 'Designer' });
assert.equal(duplicate.children[1].src, '/existing.png');
assert.notEqual(duplicate.children[1].id, 'image');
const copiedLink = duplicated.draft.links.at(-1);
assert.equal(copiedLink.sourceId, duplicate.children[0].id);
assert.equal(copiedLink.targetFrameId, duplicate.id);
assert.equal(copiedLink.scrollTargetId, duplicate.children[1].id);
assert.equal(copiedLink.validationTargetId, duplicate.children[0].id);
assert.equal(copiedLink.targetPageId, 'other-page');
assert.notEqual(copiedLink.id, 'link-one');
const forms = clone(source);
forms.elements.frame.type = 'form-container'; forms.elements.frame.formName = 'contact';
forms.elements.frame.children[0].formRef = 'contact';
forms.elements.frame.slots = { title: { text: 'Slot' } };
forms.elements.frame.variants = [{ childOverrides: { title: { textColor: '#ffffff' } } }];
const formCopy = prepare('duplicate', { ids: ['frame'] }, forms);
const copiedForm = formCopy.draft.elements[formCopy.selectionIds[0]];
assert.equal(copiedForm.formName, 'contact-copy');
assert.equal(copiedForm.children[0].formRef, 'contact-copy');
assert.deepEqual(Object.keys(copiedForm.slots), [copiedForm.children[0].id]);
assert.deepEqual(Object.keys(copiedForm.variants[0].childOverrides), [copiedForm.children[0].id]);

const references = clone(source);
references.elements.frame.children = ['title'];
references.elements.title = layer('title', { type: 'text', x: 120, y: 320, text: 'Legacy' });
const legacyMove = prepare('move', { ids: ['frame'], dx: 40 }, references);
assert.equal(legacyMove.draft.elements.title.x, 160);
const legacyCopy = prepare('duplicate', { ids: ['frame'], dx: 20, dy: 20 }, references);
const legacyFrame = legacyCopy.draft.elements[legacyCopy.selectionIds[0]];
assert.equal(legacyFrame.children[0].x, 20);
assert.equal(legacyFrame.children[0].y, 20);
assert.equal(legacyFrame.x, 120);

const flow = clone(source);
flow.elements.frame.autoLayout = { enabled: true, direction: 'row', gap: 12, padding: { top: 16, left: 16, right: 16, bottom: 16 } };
const flowMove = prepare('reparent', { ids: ['a'], parentId: 'frame' }, flow);
const flowA = flowMove.draft.elements.frame.children.at(-1);
assert.equal(flowA.x, 240); assert.equal(flowA.y, 16);
const flowOrder = prepare('reorder', { ids: ['image'], direction: 'back' }, flow);
assert.equal(flowOrder.draft.elements.frame.children[0].id, 'image');
assert.equal(flowOrder.draft.elements.frame.children[0].x, 16);
const legacyFlow = clone(flow);
legacyFlow.elements.frame.children[0] = 'title';
legacyFlow.elements.title = layer('title', { type:'text', x:120, y:320, text:'Legacy flow' });
const solvedLegacy = prepare('reorder', { ids:['image'], direction:'back' }, legacyFlow);
assert.equal(solvedLegacy.draft.elements.title,undefined);
assert.equal(solvedLegacy.draft.elements.frame.children[1].id,'title');
assert.equal(solvedLegacy.draft.elements.frame.children[1].x,128);
assert.throws(() => prepare('move', { ids: ['image'], dx: 20 }, flow), /auto layout/);
assert.throws(() => prepare('duplicate', { ids: ['image'] }, flow, { ...whole, ids: ['image'] }), /scope/);

for (const operation of ['move', 'duplicate', 'group', 'reorder', 'reparent', 'scale', 'ungroup']) {
  const locked = clone(source); locked.elements.frame.children[0].locked = true;
  const options = { ids: ['frame'], dx: 20, factor: 2, direction: 'front', parentId: '' };
  const allowed = { move: ['ids', 'dx'], duplicate: ['ids'], group: ['ids'], reorder: ['ids', 'direction'], reparent: ['ids', 'parentId'], scale: ['ids', 'factor'], ungroup: ['ids'] };
  const action = Object.fromEntries(allowed[operation].map(key => [key, options[key]]));
  assert.throws(() => prepare(operation, action, locked), /locked/, operation + ' must preserve protected descendants');
}
const linked = clone(source); linked.elements.a.mainId = 'main';
assert.throws(() => prepare('duplicate', { ids: ['a'] }, linked), /linked/);
const editing = clone(source); editing.elements.frame._editing = true;
assert.throws(() => prepare('reorder', { ids: ['image'], direction: 'back' }, editing), /group editing/);
assert.throws(() => prepare('reparent', { ids: ['frame'], parentId: 'title' }), /container/);
assert.throws(() => prepare('reparent', { ids: ['frame'], parentId: 'frame' }), /itself/);
const cycle = clone(source); cycle.elements.frame.children[0].type = 'frame';
assert.throws(() => prepare('reparent', { ids: ['frame'], parentId: 'title' }, cycle), /descendants/);
assert.throws(() => prepare('move', { ids: ['a'], dx: 20 }, source, { ...whole, task: 'ask' }), /read-only/);
assert.throws(() => prepare('move', { ids: ['a'], dx: 20 }, { ...source, breakpoint: 'mobile' }), /Desktop/);
assert.throws(() => prepare('move', { ids: ['a'], dx: 20 }, { ...source, html: '<p>Imported</p>' }), /imported HTML/);
assert.throws(() => prepare('move', { ids: ['a'], dx: 20 }, source, { ...whole, ids: ['b'] }), /scope/);
assert.throws(() => prepare('reparent', { ids: ['a'], parentId: 'frame' }, source, { ...whole, ids: ['a'] }), /scope/);
assert.throws(() => prepare('move', { ids: ['missing'], dx: 1 }), /identified/);
assert.throws(() => prepare('move', { ids: ['a'], dx: 0, dy: 0 }), /does not change/);
assert.throws(() => prepare('reorder', { ids: ['a'], direction: 'back' }), /does not change/);
assert.throws(() => prepare('scale', { ids: ['a'], factor: Infinity }), /valid/);
assert.throws(() => prepare('move', { ids: ['a', 'a'], dx: 1 }), /unique/);
assert.throws(() => prepare('move', { ids: ['a'], dx: 1, script: 'run' }), /Unsupported/);
assert.throws(() => plans.validateShape({ kind: 'proposal', operation: 'move', action: { ids: ['a'], dx: 1 }, updates: [{ id: 'a', props: { text: 'Unexpected' } }] }), /only/);
assert.throws(() => prepare('duplicate', { ids: ['a'] }, source, whole, '../invalid'), /identity|identifier/);
const collision = clone(source); collision.elements['test-action-1'] = layer('test-action-1'); collision.order.push('test-action-1');
assert.throws(() => prepare('duplicate', { ids: ['a'] }, collision), /identifier/);
const malformed = clone(source); malformed.elements.frame.children.push(clone(malformed.elements.frame.children[0]));
assert.throws(() => prepare('move', { ids: ['a'], dx: 1 }, malformed), /ambiguous/);
const cyclic = clone(source); cyclic.elements.frame.children = ['frame'];
assert.throws(() => prepare('move', { ids: ['a'], dx: 1 }, cyclic), /cyclic|cycle/);

const background = plans.prepare({ kind: 'proposal', operation: 'insert', placement: 'back', elements: [
  { type: 'rect', props: { x: 0, y: 0, width: 1440, height: 900, fill: '#111111' } },
] }, source, whole, 'background');
assert.equal(background.draft.order[0], 'background-1');
assert.deepEqual(background.draft.order.slice(1), source.order);

// Browser and server must calculate exactly the same draft from one operation.
const box = {};
vm.createContext(box);
for (const name of ['layer-layout', 'layer-actions', 'webworks-assistant-plan']) vm.runInContext(fs.readFileSync('js/' + name + '.js', 'utf8'), box);
const examples = {
  move: { ids: ['a'], dx: 30 }, resize: { ids: ['a'], width: 300 }, scale: { ids: ['frame'], factor: 2 },
  align: { ids: ['a'], direction: 'right', reference: 'artboard' }, distribute: { ids: ['a', 'b', 'c'], axis: 'h' },
  duplicate: { ids: ['frame'] }, group: { ids: ['a', 'b'] }, ungroup: { ids: [groupId] },
  reorder: { ids: ['a'], direction: 'front' }, reparent: { ids: ['a'], parentId: 'frame' },
};
for (const [operation, action] of Object.entries(examples)) {
  const snap = operation === 'ungroup' ? grouped.draft : source;
  const browser = box.WebworksAssistantPlan.prepare({ kind: 'proposal', operation, action }, snap, whole, 'parity');
  assert.deepEqual(clone(browser), prepare(operation, action, snap, whole, 'parity'), operation + ' browser/server parity');
}

// Exercise the actual provider contract and output decoder without network calls.
(async () => {
  const keys = ['NEON_AI_GATEWAY_BASE_URL', 'NEON_AI_GATEWAY_TOKEN', 'WEBWORKS_AI_API_KEY', 'GEMINI_API_KEY'];
  const saved = Object.fromEntries(keys.map(key => [key, process.env[key]])), originalFetch = global.fetch;
  try {
    keys.forEach(key => delete process.env[key]); process.env.GEMINI_API_KEY = 'offline-fixture';
    for (const [operation, action] of Object.entries(examples)) {
      global.fetch = async (_url, options) => {
        const body = JSON.parse(options.body), schema = body.response_format.schema;
        assert(schema.properties.operation.enum.includes(operation));
        assert.equal(schema.properties.action.properties.ids.items.type, 'string');
        assert.equal(schema.properties.action.additionalProperties, false);
        assert(JSON.parse(body.input).context.capabilities.operations.includes(operation));
        return { ok: true, json: async () => ({ status: 'completed', steps: [{ type: 'model_output', content: [{ type: 'text', text: JSON.stringify({ kind: 'proposal', message: 'Preview ' + operation, operation, action }) }] }] }) };
      };
      const decoded = await service.complete({ message: 'Perform ' + operation, history: [], context: { scope: whole } });
      const snap = operation === 'ungroup' ? grouped.draft : source;
      plans.prepare(decoded, snap, whole, 'provider');
    }
  } finally {
    global.fetch = originalFetch;
    keys.forEach(key => saved[key] === undefined ? delete process.env[key] : process.env[key] = saved[key]);
  }
  console.log('AI layer actions: geometry, hierarchy, full copies/references, layout parity, protected scope, immutable drafts and provider contract passed');
})().catch(error => { console.error(error); process.exitCode = 1; });
