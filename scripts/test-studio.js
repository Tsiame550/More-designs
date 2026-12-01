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
  assert.equal(new Set(page.blocks.map(/** Select b.id. */ b => b.id)).size, page.blocks.length);
  assert.ok(page.blocks.every(/** Check whether finite and check whether finite and check b.width against 0 and check b.height against 0. */ b => Number.isFinite(b.x) && Number.isFinite(b.y) && b.width > 0 && b.height > 0));
  const html = exporter.buildDocumentHtml(doc, template.label, '');
  assert.ok(html.includes('studio-page'));
  for (const b of page.blocks) if (b.text) assert.ok(html.includes(exporter.esc(b.text)), template.id + ' exports its editable text');
  const cloned = data.clonePage(page);
  assert.notEqual(cloned.id, page.id);
  assert.ok(cloned.blocks.every(/** Exclude page.blocks.some. */ b => !page.blocks.some(/** Match original.id to b.id. */ original => original.id === b.id)));
  checks++;
}
for (const [id, format] of Object.entries(catalog.FORMATS)) {
  const doc = catalog.create('blank', id);
  assert.equal(doc.pages[0].width, format.width); assert.equal(doc.pages[0].height, format.height); checks++;
}
assert.equal(templates.BUILTIN_TEMPLATES.length,15);assert.ok(templates.BUILTIN_TEMPLATES.every(/** Compute some. */ t=>t.content.document.pages[0].blocks.some(/** Check b.type against image and compute starts with. */ b=>b.type==='image'&&b.src.startsWith('/template-assets/studio-art/'))));
assert.ok(templates.BUILTIN_TEMPLATES.every(/** Check t.publication mode against design and check t.content.document.product against studio. */ t => t.publication_mode === 'design' && t.content.document.product === 'studio'));
for (const t of templates.BUILTIN_TEMPLATES) {
  assert.equal(templates.publicationError(t.content), '', t.slug + ' satisfies publication rules');
  const doc=t.content.document, copy=data.createDocumentFromTemplate(t.content);
  assert.equal(copy.pages.length,doc.pages.length);
  doc.pages.forEach(/** Visit each entry while preparing test studio. */ (p,i)=>p.blocks.forEach(/** Apply assert.deepEqual to this entry. */ (b,j)=>{if(b.layerMask)assert.deepEqual(copy.pages[i].blocks[j].layerMask,b.layerMask,'cloning preserves all mask settings and strokes');}));
  const oldIds=new Set(doc.pages.flatMap(/** Complete doc.pages.flatMap; build a result tuple. */ p=>[p.id,...p.blocks.map(/** Select b.id. */ b=>b.id)]));
  const newIds=copy.pages.flatMap(/** Complete copy.pages.flatMap; build a result tuple. */ p=>[p.id,...p.blocks.map(/** Select b.id. */ b=>b.id)]);
  assert.equal(new Set(newIds).size,newIds.length);
  assert.ok(newIds.every(/** Exclude old ids.has. */ id=>!oldIds.has(id)));
  for(const page of doc.pages){
    assert.ok(page.blocks.filter(/** Select b.text. */ b=>b.text).length>=4, 'copy remains native editable text');
    for(const b of page.blocks.filter(/** Check b.type against image. */ b=>b.type==='image')){
      const buffer=require('fs').readFileSync(require('path').join(__dirname,'..',b.src));
      assert.equal(buffer.readUInt32BE(16),b.sourceWidth);
      assert.equal(buffer.readUInt32BE(20),b.sourceHeight);
      assert.ok(b.assetCredit.meta.generation.includes('generated'));
    }
  }
}
assert.deepEqual(templates.BUILTIN_TEMPLATES.slice(4,7).map(/** Select t.content.document.pages.length. */ t=>t.content.document.pages.length),[2,2,2]);
assert.equal(templates.BUILTIN_TEMPLATES[4].content.document.pages[1].height,1920);
const maskPack=templates.BUILTIN_TEMPLATES.slice(7,11);assert.equal(maskPack.length,4);
assert.ok(maskPack.every(/** Compute some. */ t=>t.content.document.pages[0].blocks.some(/** Select b.layer mask. */ b=>b.layerMask)));
assert.ok(maskPack[0].content.document.pages[0].blocks.some(/** Select b.layer mask.base hidden and check b.layer mask.strokes.length against 2. */ b=>b.layerMask?.baseHidden&&b.layerMask.strokes.length===2));
assert.ok(maskPack[1].content.document.pages[0].blocks.some(/** Select b.layer mask.inverted. */ b=>b.layerMask?.inverted));
assert.ok(maskPack[2].content.document.pages[0].blocks.some(/** Check b.layer mask.fade against down. */ b=>b.layerMask?.fade==='down'));
assert.ok(maskPack[3].content.document.pages[0].blocks.some(/** Select b.flip y and compute some. */ b=>b.flipY&&b.layerMask?.strokes.some(/** Check s.opacity against 1 and check s.softness against 0. */ s=>s.opacity<1&&s.softness>0)));

const signature=templates.BUILTIN_TEMPLATES.slice(11);assert.equal(signature.length,4);
assert.equal(new Set(signature.map(/** Select t.content.images.hero.src. */ t=>t.content.images.hero.src)).size,4,'signature campaigns each have a fresh source photograph');
assert.ok(signature.every(/** Check membership in t.content.document.art direction.collection. */ t=>t.content.document.artDirection.collection.includes('Signature')));
assert.ok(signature.slice(0,2).every(/** Compute some. */ t=>t.content.document.pages[0].blocks.some(/** Select b.layer mask.base hidden. */ b=>b.layerMask?.baseHidden)));
assert.ok(signature[2].content.document.pages[0].blocks.some(/** Check b.campaign role against price and select b.rotation. */ b=>b.campaignRole==='price'&&b.rotation));
assert.ok(signature[3].content.document.pages[0].blocks.some(/** Check b.shape kind against path and select b.path data. */ b=>b.shapeKind==='path'&&b.pathData));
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
const fresh=data.createDocumentFromTemplate({document:grouped});assert.notEqual(fresh.pages[0].id,'p');assert.equal(fresh.pages[0].blocks.find(/** Check b.type against headline. */ b=>b.type==='headline').parentId,fresh.pages[0].blocks.find(/** Check b.type against group. */ b=>b.type==='group').id);assert.equal(fresh.pages[0].masterId,fresh.masters[0].id);assert.equal(fresh.pages[0].blocks.find(/** Check b.type against headline. */ b=>b.type==='headline').textStyleId,fresh.textStyles[0].id);assert.equal(grouped.pages[0].blocks[1].parentId,'g');
const pageCopy=data.clonePage(grouped.pages[0]);assert.equal(pageCopy.blocks[1].parentId,pageCopy.blocks[0].id);assert.equal(pageCopy.blocks[1].textStyleId,'s');
console.log('Template cloning: grouped layers, master references and text styles survive fresh IDs without mutating the source');
