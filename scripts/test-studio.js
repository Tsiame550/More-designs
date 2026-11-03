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
assert.equal(templates.BUILTIN_TEMPLATES.length,4);assert.ok(templates.BUILTIN_TEMPLATES.every(t=>t.content.document.pages[0].blocks.some(b=>b.type==='image'&&b.src.startsWith('/template-assets/studio-art/'))));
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

const grouped={product:'studio',format:'square',version:1,pages:[{id:'p',name:'Group',width:500,height:500,masterId:'m',blocks:[{id:'g',type:'group',x:0,y:0,width:200,height:200},{id:'t',type:'headline',text:'Grouped',parentId:'g',textStyleId:'s',x:10,y:10,width:150,height:80}]}],masters:[{id:'m',name:'Master',blocks:[{id:'mb',type:'shape',x:0,y:0,width:20,height:20}]}],textStyles:[{id:'s',name:'Title',fontSize:30}]};
const fresh=data.createDocumentFromTemplate({document:grouped});assert.notEqual(fresh.pages[0].id,'p');assert.equal(fresh.pages[0].blocks.find(b=>b.type==='headline').parentId,fresh.pages[0].blocks.find(b=>b.type==='group').id);assert.equal(fresh.pages[0].masterId,fresh.masters[0].id);assert.equal(fresh.pages[0].blocks.find(b=>b.type==='headline').textStyleId,fresh.textStyles[0].id);assert.equal(grouped.pages[0].blocks[1].parentId,'g');
const pageCopy=data.clonePage(grouped.pages[0]);assert.equal(pageCopy.blocks[1].parentId,pageCopy.blocks[0].id);assert.equal(pageCopy.blocks[1].textStyleId,'s');
console.log('Template cloning: grouped layers, master references and text styles survive fresh IDs without mutating the source');
