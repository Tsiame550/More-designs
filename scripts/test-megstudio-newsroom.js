/* Phase 3 smoke: newsroom CMS model + desk wiring */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');

function load(rel) {
  const code = fs.readFileSync(path.join(root, rel), 'utf8');
  const sandbox = {
    console,
    window: {},
    localStorage: {
      _d: {},
      getItem: function (k) { return this._d[k] || null; },
      setItem: function (k, v) { this._d[k] = String(v); },
      removeItem: function (k) { delete this._d[k]; },
    },
    document: {
      createElement: function () {
        return {
          className: '',
          innerHTML: '',
          style: {},
          _sectionOpts: '',
          querySelectorAll: function () { return []; },
          querySelector: function () { return null; },
          appendChild: function () {},
          addEventListener: function () {},
          remove: function () {},
        };
      },
      body: { appendChild: function () {} },
    },
    prompt: function () { return null; },
    open: function () {},
    MegstudioData: {
      uid: function (p) { return p + '-1'; },
      createBlock: function (type, props) {
        return Object.assign({ id: type + '-b', type: type }, props || {});
      },
      nextZIndex: function () { return 1; },
    },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(code, sandbox, { filename: rel });
  return sandbox;
}

console.log('1) newsroom normalize + sections');
const box = load('js/megstudio-newsroom.js');
const NR = box.MegstudioNewsroom;
assert.ok(NR);

const doc = { pages: [{ id: 'p1', width: 816, height: 1056, blocks: [], margin: 56 }] };
NR.normalizeNewsroomDoc(doc);
assert.ok(doc.newsroom);
assert.ok(Array.isArray(doc.newsroom.sections));
assert.ok(Array.isArray(doc.newsroom.articles));

NR.ensureDefaultSections(doc);
assert.ok(doc.newsroom.sections.length >= 5);
// layout sections untouched
assert.ok(!Array.isArray(doc.sections) || doc.sections !== doc.newsroom.sections);

console.log('2) article lifecycle');
const art = NR.addArticle(doc, { title: 'City adopts budget', sectionId: doc.newsroom.sections[1].id });
assert.strictEqual(art.status, 'draft');
NR.setArticleStatus(doc, art.id, 'editing');
assert.strictEqual(art.status, 'editing');

NR.placeArticleOnPage(doc, art.id, 'p1');
assert.strictEqual(art.pageId, 'p1');
assert.strictEqual(art.status, 'layout');
assert.ok(doc.pages[0].blocks.length >= 2);
assert.ok(doc.pages[0].blocks.some(function (b) { return b.type === 'headline'; }));

doc.pages[0].blocks[0].text = 'Budget vote delayed';
NR.syncArticleFromPage(doc, art.id);
assert.strictEqual(art.title, 'Budget vote delayed');

console.log('3) roles + lock');
NR.setCurrentRole(doc, 'writer');
doc.pages[0].editLocked = true;
assert.strictEqual(NR.canEditPage(doc, doc.pages[0]), false);
NR.setCurrentRole(doc, 'layout');
assert.strictEqual(NR.canEditPage(doc, doc.pages[0]), true);

console.log('4) Writer bridge round-trip');
box.localStorage.setItem('more-newsroom-bridge-return', JSON.stringify({
  articleId: art.id,
  title: 'From Writer',
  body: 'Body copy from desk.',
  writerFileId: 'wf1',
  status: 'copyedit',
}));
const pulled = NR.pullWriterBridge(doc);
assert.ok(pulled);
assert.strictEqual(pulled.title, 'From Writer');
assert.strictEqual(pulled.body, 'Body copy from desk.');
assert.strictEqual(pulled.status, 'copyedit');

const health = NR.issueHealth(doc);
assert.ok(health.articles >= 1);
assert.ok(doc.newsroom.revisions.length > 0);

console.log('5) wiring');
const html = fs.readFileSync(path.join(root, 'megstudio.html'), 'utf8');
assert.ok(html.includes('megstudio-newsroom.js'));
const tools = fs.readFileSync(path.join(root, 'js/megstudio-tools.js'), 'utf8');
assert.ok(tools.includes('MegstudioNewsroom.newsroomTools'));
const writer = fs.readFileSync(path.join(root, 'js/writer.js'), 'utf8');
assert.ok(writer.includes('pushNewsroomBridgeReturn'));
assert.ok(writer.includes('fromMeg'));

console.log('Phase 3 newsroom smoke OK');
