'use strict';

const assert = require('node:assert/strict');
require('../js/studio-layers');
const layers = globalThis.StudioLayers;
const page = { blocks: [
  { id: 'group', type: 'group', layerName: 'Cover', zIndex: 1, layerCollapsed: true },
  { id: 'title', type: 'text', layerName: 'Headline', parentId: 'group', zIndex: 2 },
  { id: 'photo', type: 'image', layerName: 'Portrait', parentId: 'group', zIndex: 20 },
] };

const search = layers.renderLayerListHtml(page, { search: 'headline' });
assert.ok(search.includes('data-id="group"'));
assert.ok(search.includes('data-id="title"'));
assert.ok(!search.includes('data-id="photo"'));
assert.ok(layers.renderLayerListHtml(page, { search: 'missing' }).includes('No layers match'));
assert.ok(!layers.renderLayerListHtml(page).includes('data-id="title"'));

let commits = 0;
/** Compute click. */
function click(id, action) {
  let listener;
  const button = {
    dataset: { layer: action },
    closest: /** Compute closest. Returns an object containing dataset. */ () => ({ dataset: { id } }),
    addEventListener: /** Add event listener. */ (_, fn) => { listener = fn; },
  };
  layers.bindLayerList({ querySelectorAll: /** Compute query selector all. Returns the value selected by the condition. */ selector => selector === '[data-layer]' ? [button] : [] }, page, {
    onCommit: /** Handle commit. */ () => { commits++; },
  });
  listener({ /** Stop propagation. */ stopPropagation() {} });
}
click('group', 'collapse');
assert.equal(page.blocks[0].layerCollapsed, false);
assert.ok(layers.renderLayerListHtml(page).includes('aria-expanded="true"'));
assert.ok(layers.renderLayerListHtml(page).includes('data-id="title"'));
click('title', 'up');
assert.ok(page.blocks[1].zIndex > page.blocks[2].zIndex);
click('title', 'up');
assert.equal(commits, 2, 'moving the top sibling forward is a no-op');
click('title', 'down');
assert.ok(page.blocks[1].zIndex < page.blocks[2].zIndex);
click('photo', 'visible');
assert.equal(page.blocks[2].layerHidden, true);
click('photo', 'lock');
assert.equal(page.blocks[2].locked, true);
assert.equal(new Set(page.blocks.map(/** Select b.z index. */ b => b.zIndex)).size, page.blocks.length);
console.log('Studio layers: search, collapse, sibling ordering, visibility and locking passed');

require('../js/studio-data');
const data = globalThis.StudioData;
const nested = { blocks: [
  data.createBlock('group', { id: 'cover', x: 0, y: 0, width: 400, height: 500, zIndex: 1 }),
  data.createBlock('group', { id: 'type', parentId: 'cover', zIndex: 2 }),
  data.createBlock('headline', { id: 'heading', parentId: 'type', text: 'PRIVATE HEADLINE', zIndex: 3 }),
  data.createBlock('image', { id: 'portrait', parentId: 'cover', zIndex: 4 }),
  data.createBlock('caption', { id: 'outside', text: 'PUBLIC CAPTION', zIndex: 5 }),
] };
assert.equal(layers.nestUnder('cover', 'type', nested), false, 'reject ancestor cycles');
assert.equal(layers.nestUnder('outside', 'heading', nested), false, 'only groups accept children');
assert.deepEqual(layers.descendants(nested, ['cover']).map(/** Select b.id. */ b => b.id), ['cover', 'type', 'heading', 'portrait']);
assert.equal(layers.reorderLayer(nested, 'cover', 'heading', 'after'), false);
assert.equal(layers.reorderLayer(nested, 'cover', 'outside', 'after'), true);
assert.ok(nested.blocks.find(/** Check b.id against heading. */ b => b.id === 'heading').zIndex > nested.blocks.find(/** Check b.id against outside. */ b => b.id === 'outside').zIndex);

nested.blocks[0].layerHidden = true;
nested.blocks[0].locked = true;
assert.deepEqual(layers.layerState(nested, nested.blocks[2]), { hidden: true, locked: true });
assert.equal(nested.blocks[2].layerHidden, false, 'inherited flags do not overwrite local intent');
const exportHelpers = require('../src/lib/studioExport');
const doc = data.createDocument('feature');
doc.pages = [Object.assign(data.createPage('Cover'), nested)];
assert.ok(!exportHelpers.buildDocumentHtml(doc, 'Test', '').includes('PRIVATE HEADLINE'));
assert.ok(exportHelpers.buildDocumentHtml(doc, 'Test', '').includes('PUBLIC CAPTION'));
assert.ok(!exportHelpers.buildEpubChapterHtml(doc.pages[0], doc, 0).includes('PRIVATE HEADLINE'));
assert.ok(data.getEffectiveBlocks(nested, doc).find(/** Check b.id against heading. */ b => b.id === 'heading').locked);
nested.blocks[0].layerHidden = false;
nested.blocks[0].locked = false;
const original = JSON.stringify(nested.blocks);
const duplicateIds = layers.duplicateLayers(nested, ['cover'], data.cloneBlock);
const duplicate = nested.blocks.find(/** Match b.id to duplicate ids. */ b => b.id === duplicateIds[0]);
const duplicateTree = layers.descendants(nested, duplicateIds);
assert.equal(duplicateTree.length, 4);
assert.ok(duplicateTree.every(/** Exclude b.id against cover and exclude b.id against heading. */ b => b.id !== 'cover' && b.id !== 'heading'));
assert.equal(duplicateTree.find(/** Check b.type against headline. */ b => b.type === 'headline').parentId, duplicateTree.find(/** Check b.type against group and exclude matching b.id and duplicate.id. */ b => b.type === 'group' && b.id !== duplicate.id).id);
assert.equal(JSON.stringify(nested.blocks.slice(0, 5).map(/** Compute assign. */ b => Object.assign({}, b, { zIndex: JSON.parse(original).find(/** Match x.id to b.id. */ x => x.id === b.id).zIndex }))), original);
const released = data.ungroupBlocks(nested, duplicateIds);
assert.equal(nested.blocks.some(/** Match b.id to duplicate.id. */ b => b.id === duplicate.id), false);
assert.equal(released.length, 2);
assert.ok(nested.blocks.find(/** Check b.id against heading. */ b => b.id === 'heading').parentId === 'type', 'original hierarchy survives ungrouping a copy');

const corrupt = { blocks: [{ id: 'a', type: 'group', parentId: 'b' }, { id: 'b', type: 'group', parentId: 'a' }] };
assert.equal(layers.buildTree(corrupt.blocks).length, 2, 'cyclic legacy layers remain discoverable');
assert.ok(layers.renderLayerListHtml(corrupt, { search: 'group' }).includes('data-id="a"'));
console.log('Studio hierarchy: nested groups, cycles, duplication, ungroup, inherited state and exports passed');
