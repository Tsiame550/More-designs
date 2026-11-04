/**
 * test-more-host-flatten.js — nested export zip must resolve at /h/:slug/
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const os = require('os');
const AdmZip = require('adm-zip');

const {
  resolveSiteFile,
  flattenNestedSiteRoot,
  getContentRoot,
  planHostTarget,
  replaceHostedSite,
} = require('../src/lib/moreHost');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'more-host-'));
const siteDir = path.join(tmp, 'design-test1');
fs.mkdirSync(path.join(siteDir, 'untitled'), { recursive: true });
fs.writeFileSync(path.join(siteDir, 'untitled', 'index.html'), '<html><body>Home</body></html>');
fs.writeFileSync(path.join(siteDir, 'untitled', 'pricing.html'), '<html><body>Pricing</body></html>');

console.log('1) getContentRoot finds nested untitled…');
assert.strictEqual(getContentRoot(siteDir), path.join(siteDir, 'untitled'));
console.log('   OK');

console.log('2) resolveSiteFile serves nested index…');
const idx = resolveSiteFile(siteDir, '');
assert.ok(idx && idx.endsWith('index.html'));
assert.ok(fs.readFileSync(idx, 'utf8').includes('Home'));
console.log('   OK');

console.log('3) resolveSiteFile pricing.html…');
const pricing = resolveSiteFile(siteDir, 'pricing.html');
assert.ok(pricing && pricing.endsWith('pricing.html'));
console.log('   OK');

console.log('4) flattenNestedSiteRoot hoists to site root…');
flattenNestedSiteRoot(siteDir);
assert.ok(fs.existsSync(path.join(siteDir, 'index.html')));
assert.ok(!fs.existsSync(path.join(siteDir, 'untitled', 'index.html')));
assert.strictEqual(getContentRoot(siteDir), siteDir);
console.log('   OK');

console.log('5) zip extract + flatten (publish path)…');
const site2 = path.join(tmp, 'design-test2');
fs.mkdirSync(site2, { recursive: true });
const zip = new AdmZip();
zip.addFile('my-site/index.html', Buffer.from('<html>ok</html>'));
zip.addFile('my-site/about.html', Buffer.from('<html>about</html>'));
const zipPath = path.join(tmp, 'site.zip');
zip.writeZip(zipPath);
new AdmZip(zipPath).extractAllTo(site2, true);
flattenNestedSiteRoot(site2);
assert.ok(fs.existsSync(path.join(site2, 'index.html')));
assert.ok(fs.existsSync(path.join(site2, 'about.html')));
console.log('   OK');

console.log('6) republish keeps the same slug and replaces the folder…');
const existing = { id: 'site-1', slug: 'brief-k7m2', url: 'http://localhost:3001/h/brief-k7m2/' };
const again = planHostTarget(existing, { fileId: 'file-1', title: 'Brief' });
assert.strictEqual(again.republish, true);
assert.strictEqual(again.slug, 'brief-k7m2');
assert.strictEqual(again.url, existing.url);
const first = planHostTarget(null, { fileId: 'file-2', title: 'Other' });
assert.strictEqual(first.republish, false);
assert.ok(first.slug.indexOf('other-') === 0);
assert.ok(first.url.indexOf('/h/' + first.slug + '/') >= 0);
const slot = path.join(tmp, 'brief-k7m2');
/** Compute zip at. Returns p. */
function zipAt(label) {
  const z = new AdmZip();
  z.addFile('index.html', Buffer.from('<html>' + label + '</html>'));
  const p = path.join(tmp, label + '.zip');
  z.writeZip(p);
  return p;
}
replaceHostedSite(slot, zipAt('v1'));
assert.ok(fs.readFileSync(path.join(slot, 'index.html'), 'utf8').includes('v1'));
replaceHostedSite(slot, zipAt('v2'));
assert.ok(fs.readFileSync(path.join(slot, 'index.html'), 'utf8').includes('v2'));
assert.ok(!fs.readdirSync(tmp).some(/** Check name.index of against 0. */ function (name) { return name.indexOf('brief-k7m2.') === 0; }));
const siblings = fs.readdirSync(tmp).filter(/** Check name.index of against 0 and check name.index of against 0. */ function (name) { return name.indexOf('brief-') === 0 && name.indexOf('.zip') < 0; });
assert.deepStrictEqual(siblings, ['brief-k7m2']);
console.log('   OK');

fs.rmSync(tmp, { recursive: true, force: true });
console.log('test-more-host-flatten: ok');
