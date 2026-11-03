'use strict';
const assert = require('node:assert/strict');
const catalog = require('../js/studio-catalog');
require('../js/studio-layers');
require('../js/studio-data');
const data = globalThis.StudioData;
const exporter = require('../src/lib/studioExport');
const templates = require('../src/lib/studioTemplates');
let checks = 0;
for (const template of catalog.TEMPLATES) {
  const doc = data.normalizeDocument(catalog.create(template.id));
  const page = doc.pages[0];
  assert.equal(doc.product, 'studio'); assert.ok(doc.designType);
  assert.equal(page.width, catalog.FORMATS[template.format].width);
  assert.equal(page.height, catalog.FORMATS[template.format].height);
  assert.equal(doc.issue, undefined, 'new designs do not carry issue metadata');
  assert.equal(doc.publicationMode, undefined, 'new designs are not publications');
  assert.equal(new Set(page.blocks.map(b => b.id)).size, page.blocks.length);
  assert.ok(page.blocks.every(b => Number.isFinite(b.x) && Number.isFinite(b.y) && b.width > 0 && b.height > 0));
  const html = exporter.buildDocumentHtml(doc, template.label, '');
  assert.ok(html.includes('studio-page'));
  for (const b of page.blocks) if (b.text) assert.ok(html.includes(exporter.esc(b.text)), template.id + ' exports its editable text');
  const cloned = data.clonePage(page);
  assert.notEqual(cloned.id, page.id);
  assert.ok(cloned.blocks.every(b => !page.blocks.some(original => original.id === b.id)));
  checks++;
}
for (const [id, format] of Object.entries(catalog.FORMATS)) {
  const doc = catalog.create('blank', id);
  assert.equal(doc.pages[0].width, format.width); assert.equal(doc.pages[0].height, format.height); checks++;
}
assert.deepEqual(new Set(templates.BUILTIN_TEMPLATES.map(t => t.slug)), new Set(catalog.TEMPLATES.map(t => t.id)));
assert.ok(templates.BUILTIN_TEMPLATES.every(t => t.publication_mode === 'design' && t.content.document.product === 'studio'));
console.log('Studio: ' + checks + ' template/format scenarios, editable exports, unique clones, and general design metadata passed');

const migration = require('../src/lib/legacyStudioMigration');
const legacy = { product: migration.LEGACY_KIND, pages: [{ blocks: [{ text: migration.LEGACY_KIND }] }] };
const normalized = migration.normalizeStoredDesign(legacy);
assert.equal(normalized.product, 'studio');
assert.equal(normalized.pages[0].blocks[0].text, migration.LEGACY_KIND, 'migration never rewrites design text');
assert.ok(migration.isRetiredPath('/' + migration.LEGACY_KIND + '.html'));
assert.ok(migration.isRetiredPath('/' + migration.LEGACY_KIND + '/templates'));
assert.ok(!migration.isRetiredPath('/studio.html'));
console.log('Studio compatibility: retired entry points and saved-document identity normalization passed');
