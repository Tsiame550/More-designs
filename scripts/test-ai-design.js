#!/usr/bin/env node
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const MotionTimeline = require('../js/motion-timeline.js');
globalThis.MotionTimeline = MotionTimeline;
const src = fs.readFileSync(path.join(root, 'js/ai-design.js'), 'utf8');
const normSrc = fs.readFileSync(path.join(root, 'js/ai-design-normalize.js'), 'utf8');
const irSrc = fs.readFileSync(path.join(root, 'js/ai-design-ir.js'), 'utf8');
const sandbox = { console: console, globalThis: {}, MotionTimeline: MotionTimeline };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox);
vm.runInContext(normSrc, sandbox);
vm.runInContext(irSrc, sandbox);
const AI = sandbox.AIDesign;
const DesignIR = sandbox.DesignIR;
const DesignNormalize = sandbox.DesignNormalize;

const spec = AI.fallbackSpec('Create a landing page for a luxury watch company.');
const page = AI.buildPage(spec, { width: 1440 });
assert.ok(page.length >= 12, 'landing page has native elements');
page.forEach(/** Apply assert.ok and indexOf to this entry. */ function (el) {
  assert.ok(['frame', 'rect', 'text', 'ellipse', 'image'].indexOf(el.type) >= 0, el.type);
  assert.strictEqual(el.x % 4, 0);
  if (el.height >= 4) assert.strictEqual(el.y % 4, 0);
});
assert.ok(page.some(/** Check el.label against Navigation. */ function (el) { return el.label === 'Navigation'; }));
assert.ok(page.some(/** Check el.label against Hero. */ function (el) { return el.label === 'Hero'; }));
assert.ok(page.some(/** Check el.label against Footer. */ function (el) { return el.label === 'Footer'; }));
const labels = page.map(/** Select el.label. */ function (el) { return el.label; });
['Proof', 'Products', 'Story', 'Testimonial', 'Call to action', 'Hero image', 'Product image', 'Product price'].forEach(/** Apply assert.ok and labels.indexOf to this entry. */ function (l) {
  assert.ok(labels.indexOf(l) >= 0, 'page has ' + l);
});
page.filter(/** Check el.type against text. */ function (el) { return el.type === 'text'; }).forEach(/** Apply assert.ok and test to this entry. */ function (el) {
  assert.ok(!/^(headline|text content|brand)$/i.test(el.text), 'no placeholder copy: ' + el.text);
});
const heroHeading = page.find(/** Check el.label against Hero heading. */ function (el) { return el.label === 'Hero heading'; });
const heroFrame = page.find(/** Check el.label against Hero. */ function (el) { return el.label === 'Hero'; });
assert.strictEqual(heroFrame.fill.toLowerCase(), '#0e0d0c');
assert.ok(heroHeading.fontSize >= 64, 'display-size hero heading');
assert.strictEqual(heroHeading.textWrap, true);
assert.strictEqual(heroHeading.verticalAlign, 'top');
assert.ok(labels.indexOf('Hero') < labels.indexOf('Hero heading'), 'section frame sits under its content');
assert.ok(labels.indexOf('Products') < labels.indexOf('Product image'), 'products frame sits under its cards');

// Every element carries its own tablet and mobile geometry.
page.forEach(/** Apply assert.ok to this entry. */ function (el) {
  assert.ok(el.responsive && el.responsive.mobile && el.responsive.tablet, el.label + ' has breakpoint layouts');
  assert.ok(el.responsive.mobile.x + el.responsive.mobile.width <= 390 + 1, el.label + ' fits 390px');
});
const mobileHeading = heroHeading.responsive.mobile;
assert.ok(mobileHeading.fontSize < heroHeading.fontSize, 'mobile heading is smaller');
assert.ok(page.filter(/** Check el.label against Nav link. */ function (el) { return el.label === 'Nav link'; }).every(/** Check el.responsive.mobile.visible against false. */ function (el) { return el.responsive.mobile.visible === false; }), 'nav links collapse on mobile');
const mobileImage = page.find(/** Check el.label against Hero image. */ function (el) { return el.label === 'Hero image'; }).responsive.mobile;
assert.ok(mobileImage.y > mobileHeading.y, 'mobile hero stacks image under text');

// Model output with alternate keys and placeholder copy is merged with real copy.
const merged = AI.normalizeSpec({
  brand: 'Kestrel', palette: { bg: '#ffffff', surface: '#ffffff', text: '#fafafa', muted: '#f5f5f4', primary: '#fde68a' },
  hero: { headline: 'Coffee roasted on Tuesdays', subtitle: 'Text content' },
  sections: [{ kind: 'products', items: [{ title: 'House blend', price: '$18' }] }],
}, 'Create a landing page for a coffee roaster');
assert.strictEqual(merged.hero.heading, 'Coffee roasted on Tuesdays');
assert.notStrictEqual(merged.hero.body, 'Text content');
assert.strictEqual(merged.products.items[0].name, 'House blend');
assert.strictEqual(merged.products.items.length, 1, 'keeps the model product count — does not pad to 3');
const labelled = AI.normalizeSpec({
  hero: { heading: 'A very long hero heading that keeps going well past four lines at display size on desktop', cta: 'Learn about our', secondary: 'View the full collection of fine watches' },
}, 'Create a landing page for a luxury watch company');
assert.notStrictEqual(labelled.hero.cta, 'Learn about our', 'dangling button labels fall back');
assert.ok(labelled.hero.secondary.length <= 28 && !/\s(of|the|our)$/.test(labelled.hero.secondary));
const longHero = AI.buildPage(labelled, { width: 1440 }).find(/** Check el.label against Hero heading. */ function (el) { return el.label === 'Hero heading'; });
assert.ok(longHero.fontSize < 76 && longHero.fontSize >= 54, 'long hero headings step down instead of overflowing');
const washed = AI.buildPage(merged, { width: 1440 });
assert.strictEqual(washed.find(/** Check el.label against Hero heading. */ function (el) { return el.label === 'Hero heading'; }).textColor, '#111827');
assert.notStrictEqual(washed.find(/** Check el.label against Story. */ function (el) { return el.label === 'Story'; }).fill.toLowerCase(), '#ffffff');

const withPhoto = AI.buildPage(spec, { width: 1440, images: { hero: 'data:image/jpeg;base64,AAAA' } });
const heroImage = withPhoto.find(/** Check el.label against Hero image. */ function (el) { return el.label === 'Hero image'; });
assert.strictEqual(heroImage.type, 'image');
assert.strictEqual(heroImage.src, 'data:image/jpeg;base64,AAAA');
const kept = AI.sanitizeElements(withPhoto);
assert.strictEqual(kept.length, withPhoto.length, 'sanitize keeps the full page');
assert.strictEqual(kept.find(/** Check el.label against Hero image. */ function (el) { return el.label === 'Hero image'; }).src, heroImage.src);
assert.ok(kept.find(/** Check el.label against Divider. */ function (el) { return el.label === 'Divider'; }).height === 1, 'hairlines stay 1px');
const shifted = AI.shiftBelow(kept, 900, { mobile: 2000, tablet: 1500 });
const sh = shifted.find(/** Check el.label against Hero heading. */ function (el) { return el.label === 'Hero heading'; });
assert.strictEqual(sh.responsive.mobile.y, mobileHeading.y + 2048);

const below = AI.shiftBelow(page, 900);
assert.ok(below[0].y >= 944, 'new design sits below existing work');
assert.notStrictEqual(below[0].y, page[0].y);

const arranged = AI.arrange([
  { id: 'img', type: 'image', x: 10, y: 10, width: 200, height: 160 },
  { id: 'h', type: 'text', x: 10, y: 200, width: 300, height: 48, fontSize: 40, text: 'Watch' },
  { id: 'p', type: 'text', x: 20, y: 260, width: 280, height: 40, fontSize: 16, text: 'A calm description of the piece.' },
  { id: 'b', type: 'rect', x: 20, y: 40, width: 140, height: 44 },
], 'hierarchy');
/** Compute y of. Returns y from patch.props. */
function yOf(id) {
  const patch = arranged.patches.find(/** Match p.id to id. */ function (p) { return p.id === id; });
  return patch.props.y;
}
assert.ok(yOf('h') < yOf('p'));
assert.ok(yOf('p') < yOf('img'));
assert.ok(yOf('img') < yOf('b'));

const messy = [
  { id: 'a', type: 'rect', x: 1, y: 2, width: 100, height: 40, borderRadius: 3, fill: '#111' },
  { id: 'b', type: 'rect', x: 5, y: 9, width: 120, height: 48, borderRadius: 7, fill: '#222' },
  { id: 'c', type: 'rect', x: 8, y: 14, width: 90, height: 44, borderRadius: 13, fill: '#333' },
  { id: 'd', type: 'rect', x: 11, y: 18, width: 110, height: 36, borderRadius: 22, fill: '#444' },
  { id: 't', type: 'text', x: 3, y: 4, width: 200, height: 30, fontSize: 15, text: 'Hello' },
];
const found = AI.audit(messy);
assert.ok(found.radii.length >= 4);
assert.ok(found.issues.some(/** Test the text against this pattern. */ function (issue) { return /button styles|border radius/i.test(issue.title); }));
const fix = AI.consistencyPatches(messy);
const radii = fix.patches.map(/** Select p.props.border radius. */ function (p) { return p.props.borderRadius; }).filter(/** Complete fix.patches.map.filter. */ function (n) { return n != null; });
radii.forEach(/** Apply assert.ok and indexOf to this entry. */ function (n) { assert.ok([0, 8, 12, 16, 20, 24].indexOf(n) >= 0); });

const typeFix = AI.typography({ id: 'head', type: 'text', x: 40, y: 40, width: 900, height: 80, fontSize: 48, text: 'A very wide headline' });
assert.strictEqual(typeFix.patches[0].props.width, 560);
assert.ok(/too wide/i.test(typeFix.summary));

const placed = AI.placeImage(
  { id: 'shot', type: 'image', x: 40, y: 80, width: 200, height: 400 },
  [
    { id: 'shot', type: 'image', x: 40, y: 80, width: 200, height: 400 },
    { id: 'copy', type: 'text', x: 400, y: 120, width: 600, height: 80, text: 'Headline' },
  ],
  1440
);
const imagePatch = placed.patches.find(/** Check p.id against shot. */ function (p) { return p.id === 'shot'; });
assert.ok(imagePatch.props.x >= 1440 * 0.5);
assert.ok(imagePatch.props.width >= 1440 * 0.4);

const mobile = AI.mobilePatches([
  { id: 'a', type: 'text', x: 80, y: 40, width: 800, height: 48, fontSize: 40, text: 'Hello' },
  { id: 'b', type: 'rect', x: 80, y: 120, width: 400, height: 200, fill: '#eee' },
], 1440);
assert.ok(mobile.patches.every(/** Select p.responsive and select p.responsive.mobile and exclude p.props. */ function (p) { return p.responsive && p.responsive.mobile && !p.props; }));

const varied = AI.variationFrom([
  { id: 'card', type: 'rect', x: 10, y: 10, width: 240, height: 160, fill: '#ccc', borderRadius: 4 },
  { id: 'title', type: 'text', x: 24, y: 24, width: 200, height: 40, fontSize: 28, text: 'Title' },
], AI.RECIPES.luxury);
assert.ok(varied.patches.length >= 2);
assert.ok(!varied.patches.some(/** Select p.props and check p.props.text against. */ function (p) { return p.props && p.props.text === ''; }));

/** Compute same. */
function same(a, b) { assert.strictEqual(JSON.stringify(a), JSON.stringify(b)); }

// A single named page stays a single page; "website" becomes linked pages.
same(AI.planBrief('build just a login page').pages.map(/** Select p.kind. */ function (p) { return p.kind; }), ['login']);
same(AI.planBrief('Create a login page for my bakery website').pages.map(/** Select p.kind. */ function (p) { return p.kind; }), ['login']);
assert.strictEqual(AI.planBrief('contact page for a law firm').pages[0].kind, 'contact');
const sitePlan = AI.planBrief('Create a website for a luxury watch company');
assert.ok(sitePlan.pages.length >= 1);
assert.strictEqual(sitePlan.pages[0].kind, 'landing');
assert.ok(!sitePlan.pages.some(/** Check p.kind against about. */ function (p) { return p.kind === 'about'; }), 'no default About page');
assert.strictEqual(AI.planBrief('Create a landing page for a luxury watch company.').site, false);
assert.strictEqual(AI.infer('Create a website for a premium coffee brand', { kind: 'multi' }), 'generate');
assert.strictEqual(AI.infer('create apple store website', { kind: 'page' }), 'generate');
assert.strictEqual(AI.infer('design a university landing page. light background.', { kind: 'page' }), 'generate');
assert.strictEqual(AI.infer('add a contact page', {
  kind: 'page',
  elements: new Array(8).fill(0).map(/** Build a result with id, type, text. */ function (_, i) { return { id: 'e' + i, type: 'text', text: 'x' }; }),
}), 'add-page');
assert.strictEqual(AI.infer('add a contact page', { kind: 'page', elements: [] }), 'generate');
same(AI.parseAddPages('add about and contact pages').map(/** Select p.kind. */ function (p) { return p.kind; }), ['about', 'contact']);
same(AI.parseAddPages('need a services page').map(/** Select p.kind. */ function (p) { return p.kind; }), ['offer']);
same(AI.parseAddPages('create a help page').map(/** Select p.kind. */ function (p) { return p.kind; }), ['help']);
same(AI.parseAddPages('create I help page').map(/** Select p.kind. */ function (p) { return p.kind; }), ['help']);
same(AI.parseAddPages('add FAQ page').map(/** Select p.kind. */ function (p) { return p.kind; }), ['help']);
same(AI.parseAddPages('create a blog page').map(/** Select p.kind. */ function (p) { return p.kind; }), ['blog']);
assert.strictEqual(AI.kindFromPageName('Help', 'help'), 'help');
assert.strictEqual(AI.kindFromPageName('Services', 'services'), 'offer');
assert.strictEqual(AI.infer('create a help page', {
  kind: 'page',
  elements: new Array(8).fill(0).map(/** Build a result with id, type, text. */ function (_, i) { return { id: 'e' + i, type: 'text', text: 'x' }; }),
}), 'add-page');
assert.ok(typeof AI.normalizeOpenPlan === 'function', 'open plan normalizer exported');
assert.ok(AI.wantsSwapImage('try another picture'));
assert.ok(AI.wantsSwapImage('change the photo'));
assert.ok(!AI.wantsSwapImage('make the background navy'));
assert.strictEqual(AI.infer('try another picture', { kind: 'section', elements: [] }), 'swap-image');
assert.ok(AI.isMetaChatCommand('try another image'));
assert.ok(AI.isMetaChatCommand('Different design'));
assert.strictEqual(
  AI.cleanDesignBrief('Create a landing page for Horizon Timepieces.\nFollow-up: try another image\nFollow-up: Different design'),
  'Create a landing page for Horizon Timepieces.'
);
const polluted = AI.redesignSpecVariant(
  { brand: 'Try Another Image' },
  'Create a landing page for Horizon Timepieces.\nFollow-up: try another image',
  0
);
assert.ok(!/try another/i.test(polluted.brand), 'redesign must not keep command as brand');
assert.ok(Array.isArray(polluted._redesignSections) && polluted._redesignSections.length >= 4);
assert.ok(AI.isGenericBrandName('Luxury Watch Company'));
assert.ok(AI.isGenericBrandName('LUXURY WATCH COMPANY'));
assert.ok(AI.isGenericBrandName('Premium Coffee Brand'));
assert.ok(!AI.isGenericBrandName('Maison Varel'));
assert.ok(!AI.isGenericBrandName('Horizon Timepieces'));
const categoryBrand = AI.normalizeSpec(
  { brand: 'Luxury Watch Company' },
  'Create a landing page for a luxury watch company'
);
assert.ok(!AI.isGenericBrandName(categoryBrand.brand), 'normalizeSpec invents a real brand');
assert.ok(!/luxury\s+watch\s+company/i.test(categoryBrand.brand), 'category phrase never ships as brand');
const redesignedPoison = AI.redesignSpecVariant(
  { brand: 'LUXURY WATCH COMPANY' },
  'luxury watch company landing page',
  2
);
assert.ok(!/luxury\s+watch\s+company/i.test(redesignedPoison.brand), 'Different design drops category brand');
assert.ok(/watch|wristwatch|timepiece|horolog|movement|dial/i.test(
  AI.photoQueryForSlot('Steel that earned its scratches', redesignedPoison, 'luxury watch company')
), 'photo query stays on-theme for watches');
const genPrompt = AI.imagePromptForSlot(
  'hero',
  'campus at dusk',
  { brand: 'Meridian University', hero: { heading: 'Ideas that outlast the semester.' }, imageStyle: 'university campus', palette: { bg: '#0B1F3A' } },
  'Create a landing page for Meridian University'
);
assert.ok(/meridian university/i.test(genPrompt), 'generated image prompt names the brand');
assert.ok(/campus|universit|college|hero/i.test(genPrompt), 'generated image prompt stays on-brief');
assert.ok(/no text|no logo/i.test(genPrompt), 'generated image prompt forbids text overlays');
assert.ok(/watch|wristwatch/i.test(
  AI.photoQueryForSlot('pinecone forest', { imageStyle: 'nature' }, 'luxury watch company')
), 'watch brief forces watch terms even on bad slot prompts');
assert.strictEqual(AI.brandFromCanvas([
  { type: 'text', label: 'Brand', text: 'LUXURY WATCH COMPANY' },
]), '', 'canvas category brand is ignored');
assert.ok(AI.resolveBrand('luxury watches', 'Luxury Watch Company').length > 2);
assert.ok(!/company/i.test(AI.resolveBrand('luxury watches', 'Luxury Watch Company')));

// Taste / diagnose: weird prompts reason about design instead of asking “what should change?”
assert.ok(AI.moodFromPrompt('Make this website feel expensive without using gold'));
assert.ok(AI.moodFromPrompt('Make this website feel expensive without using gold').noGold);
assert.ok(AI.moodFromPrompt('Make my website look like a computer from an alien civilization designed it'));
assert.ok(AI.moodFromPrompt('Surprise me').surprise);
assert.strictEqual(
  AI.infer('Make this page look better. I don\'t know what\'s wrong with it.', {
    kind: 'page',
    elements: [{ id: 'a', type: 'text', text: 'Hi', fontSize: 18, x: 0, y: 0, width: 100, height: 24 }],
  }),
  'improve'
);
assert.strictEqual(
  AI.infer('Make the page feel like Apple and NASA had a child.', {
    kind: 'page',
    elements: [{ id: 'a', type: 'text', text: 'Hi', fontSize: 18, x: 0, y: 0, width: 100, height: 24 }],
  }),
  'improve'
);
assert.ok(!AI.isFreshCreate('Make my website look like it was designed in 2045.'));
assert.ok(AI.isFreshCreate('Create a landing page for a bakery in Lisbon'));
const weakPage = [
  { id: 'nav1', type: 'text', label: 'Nav link', text: 'Shop', fontSize: 18, fontWeight: 700, x: 40, y: 24, width: 80, height: 24 },
  { id: 'nav2', type: 'text', label: 'Nav link', text: 'About', fontSize: 18, fontWeight: 700, x: 140, y: 24, width: 80, height: 24 },
  { id: 'h1', type: 'text', label: 'Hero heading', text: 'Hello', fontSize: 28, fontWeight: 500, x: 40, y: 120, width: 800, height: 40 },
  { id: 'p1', type: 'text', label: 'Hero body', text: 'Body copy here for the section.', fontSize: 16, x: 40, y: 170, width: 400, height: 40 },
  { id: 'btn', type: 'rect', label: 'CTA', fill: '#111827', x: 40, y: 220, width: 120, height: 40 },
  { id: 'bg', type: 'frame', fill: '#0a0a0a', x: 0, y: 0, width: 1440, height: 900 },
];
const diagnosed = AI.diagnoseDesign(weakPage);
assert.ok(diagnosed.length >= 1, 'diagnose finds real problems');
assert.ok(diagnosed.some(/** Test the text against this pattern. */ function (i) { return /hierarchy|crowded|CTA|navigation|measure/i.test(i.title); }));
const improved = AI.improveDesign(weakPage, 'Make this page look better. I don\'t know what\'s wrong with it.');
assert.ok(improved.patches && improved.patches.length, 'improve emits patches');
assert.ok(/found \d+ problem/i.test(improved.summary), 'summary names problems: ' + improved.summary);
assert.ok(!/what would you like/i.test(improved.summary));
const expensive = AI.improveDesign(weakPage, 'Make this feel expensive without using gold');
assert.ok(expensive.patches.length);
const accentPatch = expensive.patches.find(/** Select p.props and select p.props.fill. */ function (p) { return p.props && p.props.fill; });
if (accentPatch) assert.ok(!/^#c6a15b$/i.test(accentPatch.props.fill), 'no gold accent');
const surpriseActions = AI.actionsFor({
  kind: 'page',
  elements: weakPage,
  kicker: '',
  title: '',
});
assert.ok(surpriseActions.some(/** Check a.id against improve and test the text against this pattern. */ function (a) { return a.id === 'improve' && /surprise/i.test(a.label); }));
// Truncated freeform JSON should repair instead of throwing a raw parser position error.
const truncated = AI.extractJSON('{"brand":"North","pages":[{"name":"Home","elements":[{"type":"text","text":"Hi"');
assert.strictEqual(truncated.brand, 'North');
assert.ok(Array.isArray(truncated.pages));
assert.ok(typeof AI.compositionFingerprint === 'function', 'composition fingerprint exported');
const fp = AI.compositionFingerprint([
  { type: 'text', label: 'Hero heading', y: 120, width: 600, fontSize: 72 },
  { type: 'image', label: 'Hero image', y: 200, width: 800 },
  { type: 'rect', label: 'CTA', y: 900, width: 200 },
]);
assert.ok(fp && fp.length > 8, 'fingerprint captures layout shape');
assert.notStrictEqual(
  AI.compositionFingerprint([{ type: 'text', label: 'Nav', y: 0, width: 100, fontSize: 14 }]),
  fp,
  'different layouts get different fingerprints'
);
assert.strictEqual(AI.isJunkCopy('form-button'), true);
assert.strictEqual(AI.isJunkCopy('D'), true);
assert.strictEqual(AI.isJunkCopy('Explore the collection'), false);
assert.strictEqual(AI.isReadableText({ type: 'text', text: 'Collections', fontSize: 14, width: 12, height: 20 }), false, 'clipped text unread');
assert.strictEqual(AI.isReadableText({ type: 'text', text: 'Collections', fontSize: 14, width: 160, height: 24 }), true);
const trash = AI.finalizeFreeformElements([
  { type: 'form-button', label: 'form-button', text: 'form-button', x: 40, y: 40, width: 120, height: 40 },
  { type: 'form-input', x: 200, y: 80, width: 280, height: 44 },
  { type: 'text', text: 'S', x: 40, y: 200, width: 20, height: 20, fontSize: 14 },
  { type: 'form-button', text: 'form-button', x: 40, y: 260, width: 120, height: 40 },
  { type: 'rect', x: 200, y: 200, width: 300, height: 160, fill: '#1d4ed8' },
], 1440);
assert.strictEqual(trash, null, 'sparse junk freeform is rejected');
const clippedSoup = AI.finalizeFreeformElements([
  { type: 'frame', x: 0, y: 0, width: 1440, height: 1400, fill: '#111' },
  { type: 'image', x: 40, y: 40, width: 400, height: 500 },
  { type: 'text', text: 'About', fontSize: 48, width: 18, height: 50, x: 40, y: 560 },
  { type: 'text', text: 'Lookbook', fontSize: 48, width: 18, height: 50, x: 40, y: 620 },
  { type: 'text', text: 'Collection', fontSize: 48, width: 18, height: 50, x: 40, y: 680 },
  { type: 'form-button', label: 'Button', text: 'Button', x: 40, y: 740, width: 100, height: 36 },
  { type: 'form-button', label: 'Button', text: 'Button', x: 40, y: 800, width: 100, height: 36 },
  { type: 'form-button', label: 'Button', text: 'Button', x: 40, y: 860, width: 100, height: 36 },
  { type: 'rect', x: 500, y: 200, width: 800, height: 400, fill: '#333' },
  { type: 'text', text: 'Timekeeper watches', fontSize: 40, width: 20, height: 48, x: 520, y: 220 },
  { type: 'text', text: 'Footer here', fontSize: 14, width: 12, height: 20, x: 40, y: 1200 },
  { type: 'text', text: 'More nav', fontSize: 14, width: 12, height: 20, x: 40, y: 1240 },
], 1440);
assert.strictEqual(clippedSoup, null, 'clipped letter soup is rejected');
const solid = AI.buildPage(AI.fallbackSpec('Create a landing page for a luxury watch company.'), { width: 1440 });
assert.ok(AI.freeformQuality(solid, 1440).ok, 'production landing layout passes quality');
const v0 = AI.redesignSpecVariant(AI.fallbackSpec('luxury watch'), 'luxury watch', 0);
const v1 = AI.redesignSpecVariant(AI.fallbackSpec('luxury watch'), 'luxury watch', 1);
assert.notStrictEqual(v0.layout, v1.layout, 'Different design rotates layout');
assert.ok(v0._redesignRecipe && v1._redesignRecipe);
// Avoid repeating the composition already on the canvas.
const skipSplit = AI.redesignSpecVariant(AI.fallbackSpec('luxury watch'), 'luxury watch', 6, 'split');
assert.notStrictEqual(skipSplit.layout, 'split', 'redesign skips avoided layout');
const uni = AI.fallbackSpec('Create a landing page for Meridian University');
assert.ok(!/clear page for/i.test(uni.hero.heading), 'university copy is not generic filler');
assert.ok(/universit|college|campus|admissions|apply|program|seminar|research/i.test(
  uni.hero.heading + ' ' + uni.hero.body + ' ' + (uni.products && uni.products.heading || '')
), 'university draft speaks education');
const coverPage = AI.buildPage(Object.assign({}, uni, { layout: 'cover' }), { width: 1440 });
const railPage = AI.buildPage(Object.assign({}, uni, { layout: 'rail' }), { width: 1440 });
const mosaicPage = AI.buildPage(Object.assign({}, uni, { layout: 'mosaic' }), { width: 1440 });
assert.notStrictEqual(
  AI.inferLayoutFromElements(coverPage),
  AI.inferLayoutFromElements(railPage),
  'cover and rail are different compositions'
);
assert.strictEqual(AI.inferLayoutFromElements(coverPage), 'cover');
assert.strictEqual(AI.inferLayoutFromElements(railPage), 'rail');
assert.strictEqual(AI.inferLayoutFromElements(mosaicPage), 'mosaic');
const eduAlts = AI.redesignCopyAlts('Meridian University', 'education');
assert.ok(eduAlts.length >= 3);
assert.ok(eduAlts.every(/** Exclude test. */ function (a) { return !/watch|calibre|atelier/i.test(a.hero.heading + a.imageStyle); }));
const a0 = AI.redesignSpecVariant(uni, 'Meridian University', 0);
const a1 = AI.redesignSpecVariant(uni, 'Meridian University', 1, a0.layout);
assert.notStrictEqual(a0.layout, a1.layout);
assert.ok(!AI.fingerprintsTooClose(
  AI.compositionFingerprint(coverPage),
  AI.compositionFingerprint(railPage)
), 'cover vs rail fingerprints diverge');

// Design DNA planner — consecutive Fresh directions must diverge structurally.
assert.ok(typeof AI.planLayoutDNA === 'function');
assert.ok(typeof AI.dnaSimilarity === 'function');
const priorDna = AI.dnaFromElements(coverPage);
assert.ok(priorDna && priorDna.hero);
const dna0 = AI.planLayoutDNA({ prior: priorDna, mode: 'fresh', attempt: 0, brief: 'Meridian University' });
const dna1 = AI.planLayoutDNA({ prior: dna0, mode: 'fresh', attempt: 1, brief: 'Meridian University' });
assert.ok(dna0.hero && dna0.sectionFlow && dna0.sectionFlow.length >= 4);
assert.notStrictEqual(dna0.hero, dna1.hero, 'Fresh planner changes hero type');
assert.ok(AI.dnaSimilarity(dna0, dna1) < 0.9, 'planned DNAs are not near-duplicates');
assert.ok(AI.dnaSimilarity(priorDna, dna0) < AI.exploreThreshold('fresh') + 0.35 || dna0.hero !== priorDna.hero);
const safeDna = AI.planLayoutDNA({ prior: priorDna, mode: 'safe', attempt: 0, brief: 'sneakers' });
const expDna = AI.planLayoutDNA({ prior: priorDna, mode: 'experimental', attempt: 0, brief: 'sneakers' });
assert.ok(['split-screen', 'stack', 'editorial', 'image-right'].indexOf(safeDna.hero) >= 0, 'Safe stays in reliable heroes');
assert.ok(['full-bleed', 'text-over-image', 'rail', 'mosaic', 'poster', 'product-first'].indexOf(expDna.hero) >= 0, 'Experimental uses bold heroes');
const applied = AI.applyLayoutDNA(AI.fallbackSpec('Meridian University'), dna0, 'Meridian University');
assert.strictEqual(applied.layout, dna0.layout);
assert.ok(applied._layoutDNA && applied._layoutDNA.hero === dna0.hero);
const bound = AI.bindPhotosToElements([
  { type: 'rect', label: 'Hero image', x: 0, y: 0, width: 600, height: 700, fill: '#333' },
  { type: 'rect', label: 'Story image', x: 0, y: 800, width: 400, height: 400, fill: '#222' },
  { type: 'text', label: 'Hero heading', text: 'Hello', x: 40, y: 40, width: 400, height: 60 },
], { hero: 'https://example.com/hero.jpg', story: 'https://example.com/story.jpg' });
assert.strictEqual(bound[0].type, 'image');
assert.strictEqual(bound[0].src, 'https://example.com/hero.jpg');
assert.strictEqual(bound[1].type, 'image');
assert.strictEqual(bound[1].src, 'https://example.com/story.jpg');
assert.strictEqual(bound[2].type, 'text');
assert.strictEqual(typeof AI.seedStarterCanvas, 'undefined', 'no starter seed on empty canvas');
assert.strictEqual(AI.requestedPageCount('make 5 pages for a clinic'), 5);
assert.strictEqual(AI.requestedPageCount('build four pages'), 4);
const openHelp = AI.normalizeOpenPlan({
  brand: 'Apex',
  pages: [
    { name: 'Home', kind: 'landing', sections: ['nav', 'hero', 'cta', 'footer'] },
    { name: 'Help', kind: 'help', sections: ['nav', 'intro', 'products', 'footer'], intro: { heading: 'How can we help?', body: 'Common answers.' } },
  ],
}, 'create a help-focused clinic site');
same(openHelp.pages.map(/** Select p.kind. */ function (p) { return p.kind; }), ['landing', 'help']);
assert.ok(openHelp.pages[1].sections.indexOf('intro') >= 0);
const openOnlyHelp = AI.normalizeOpenPlan({
  pages: [{ name: 'Help', kind: 'help', sections: ['nav', 'intro', 'footer'] }],
}, 'create a help page');
same(openOnlyHelp.pages.map(/** Select p.kind. */ function (p) { return p.kind; }), ['help']);
const openEmpty = AI.normalizeOpenPlan({ brand: 'X' }, 'something', { allowEmpty: true });
assert.strictEqual(openEmpty.pages.length, 0, 'no catalog pages invented when model omits pages');
const fivePages = AI.normalizeOpenPlan({
  pages: [
    { name: 'Home', kind: 'landing', sections: ['nav', 'hero', 'footer'] },
    { name: 'About', kind: 'about', sections: ['nav', 'intro', 'footer'] },
    { name: 'Help', kind: 'help', sections: ['nav', 'intro', 'footer'] },
    { name: 'Blog', kind: 'blog', sections: ['nav', 'intro', 'footer'] },
    { name: 'Contact', kind: 'contact', sections: ['nav', 'contact', 'footer'] },
  ],
}, 'make 5 pages');
assert.strictEqual(fivePages.pages.length, 5, 'keeps all five pages');
assert.strictEqual(new Set(fivePages.pages.map(/** Select p.slug. */ function (p) { return p.slug; })).size, 5, 'unique slugs');
// No default 5-image kit: hero-only page → only hero slot
same(AI.imageKeys(
  [{ kind: 'landing', sections: ['nav', 'hero', 'footer'] }],
  {},
  { products: { items: [] } }
), ['hero']);
same(AI.imageKeys(
  [{ kind: 'landing', sections: ['nav', 'hero', 'footer'] }],
  { imageSlots: [] },
  { products: { items: [{ name: 'A' }, { name: 'B' }, { name: 'C' }] } }
), []);
same(AI.imageKeys(
  [{ kind: 'offer', sections: ['nav', 'products', 'footer'] }],
  {},
  { products: { items: [{ name: 'A' }, { name: 'B' }] } }
), ['product0', 'product1']);
const openBlog = AI.normalizeOpenPlan({
  pages: [{ name: 'Blog', slug: 'blog', kind: 'blog', sections: ['nav', 'intro', 'story', 'footer'] }],
}, 'add a blog', { requireLanding: false, append: true });
assert.strictEqual(openBlog.pages[0].kind, 'blog');
assert.strictEqual(openBlog.pages[0].slug, 'blog');
const customPage = AI.buildPage(AI.fallbackSpec('studio'), {
  width: 1440,
  page: { kind: 'help', name: 'Help', slug: 'help', sections: ['nav', 'intro', 'cta', 'footer'], intro: { heading: 'Help center', body: 'Find answers fast.' }, site: { pages: [], byKind: {} } },
});
assert.ok(customPage.some(/** Check el.label against Page heading and test the text against this pattern. */ function (el) { return el.label === 'Page heading' && /Help center/i.test(el.text); }));
const noProducts = AI.normalizeSpec({ brand: 'Solo', hero: { heading: 'Hello there friends' } }, 'solo');
assert.strictEqual(noProducts.products.items.length, 0, 'does not invent three product cards');
assert.ok(typeof AI.finalizeFreeformElements === 'function');
const freeEls = [
  { type: 'frame', label: 'bg', x: 0, y: 0, width: 1440, height: 1500, fill: '#111111' },
  { type: 'rect', label: 'Nav bar', x: 0, y: 0, width: 1440, height: 72, fill: '#111111' },
  { type: 'text', label: 'Brand', x: 64, y: 24, width: 220, height: 32, text: 'North University', textColor: '#fff', fontSize: 20 },
  { type: 'text', label: 'Nav', x: 900, y: 28, width: 100, height: 24, text: 'Programs', textColor: '#fff', fontSize: 14 },
  { type: 'text', label: 'Nav', x: 1020, y: 28, width: 90, height: 24, text: 'Campus', textColor: '#fff', fontSize: 14 },
  { type: 'text', label: 'Nav', x: 1140, y: 28, width: 80, height: 24, text: 'Apply', textColor: '#fff', fontSize: 14 },
  { type: 'text', label: 'Hero', x: 64, y: 200, width: 600, height: 120, text: 'Study under open sky', textColor: '#fff', fontSize: 56 },
  { type: 'text', label: 'Hero body', x: 64, y: 340, width: 520, height: 60, text: 'A research university on the ridge.', textColor: '#ddd', fontSize: 18 },
  { type: 'form-button', label: 'Primary CTA', text: 'Explore programs', x: 64, y: 420, width: 180, height: 48, fill: '#C6A15B' },
  { type: 'image', label: 'Photo', x: 720, y: 120, width: 640, height: 640 },
  { type: 'text', label: 'Section', x: 64, y: 820, width: 400, height: 48, text: 'Fields of study', textColor: '#fff', fontSize: 36 },
  { type: 'text', label: 'Card', x: 64, y: 900, width: 360, height: 80, text: 'Climate science with fieldwork each term.', textColor: '#ccc', fontSize: 16 },
  { type: 'text', label: 'Card', x: 480, y: 900, width: 360, height: 80, text: 'Design studios overlooking the valley.', textColor: '#ccc', fontSize: 16 },
  { type: 'text', label: 'Card', x: 900, y: 900, width: 360, height: 80, text: 'Public policy rooted in place.', textColor: '#ccc', fontSize: 16 },
  { type: 'rect', label: 'Footer', x: 0, y: 1200, width: 1440, height: 200, fill: '#0a0a0a' },
  { type: 'text', label: 'Footer', x: 64, y: 1280, width: 220, height: 24, text: 'North University', textColor: '#fff', fontSize: 14 },
  { type: 'text', label: 'Footer link', x: 320, y: 1280, width: 120, height: 24, text: 'Contact us', textColor: '#aaa', fontSize: 14 },
];
const freePage = AI.normalizeOpenPlan({
  brand: 'North',
  pages: [{ name: 'Home', kind: 'landing', elements: freeEls }],
}, 'university');
assert.ok(Array.isArray(freePage.pages[0].elements) && freePage.pages[0].elements.length >= 5);
const finalized = AI.finalizeFreeformElements(freeEls, 1440, { hero: 'data:image/jpeg;base64,AA' });
assert.ok(finalized && finalized.length >= 10, 'complete freeform pages finalize');
assert.ok(finalized.some(/** Check el.type against image and select el.src. */ function (el) { return el.type === 'image' && el.src; }));
assert.ok(!finalized.some(/** Check el.label against Quote or check el.label against Call to action. */ function (el) { return el.label === 'Quote' || el.label === 'Call to action'; }));
same(AI.sortPagesCanonically([
  { kind: 'contact', name: 'Contact', slug: 'contact' },
  { kind: 'landing', name: 'Home', slug: 'home' },
  { kind: 'about', name: 'About', slug: 'about' },
]).map(/** Select p.kind. */ function (p) { return p.kind; }), ['landing', 'about', 'contact']);
const fromCanvas = AI.specFromCanvas([
  { type: 'frame', label: 'Hero', x: 0, y: 0, width: 1440, height: 800, fill: '#111111' },
  { type: 'text', label: 'Brand', x: 40, y: 20, width: 200, height: 28, text: 'Aether', fontSize: 18, fontWeight: 600, textColor: '#F5F5F5' },
  { type: 'text', label: 'Hero heading', x: 40, y: 120, width: 600, height: 80, text: 'Study without noise', fontSize: 48, fontWeight: 500, textColor: '#F5F5F5', fontFamily: 'Fraunces, Georgia, serif' },
  { type: 'rect', label: 'Hero button', x: 40, y: 280, width: 180, height: 48, fill: '#C6A15B' },
], 'university');
assert.strictEqual(fromCanvas.brand, 'Aether');
assert.strictEqual(String(fromCanvas.palette.bg).toLowerCase(), '#111111');
assert.strictEqual(String(fromCanvas.palette.primary).toLowerCase(), '#c6a15b');
assert.strictEqual(fromCanvas.headingStyle, 'serif');
assert.strictEqual(AI.isFreshCreate('design a university landing page. light background.'), true);
assert.strictEqual(AI.isFreshCreate('make the background light'), false);
assert.strictEqual(AI.infer('make it feel like apple', { kind: 'page' }), 'make-like');
assert.strictEqual(AI.infer('fade in on scroll', { kind: 'page', elements: [{ id: 'a' }] }), 'motion');
assert.strictEqual(AI.infer('add exit fade out', { kind: 'section', elements: [{ id: 'a' }] }), 'motion');
assert.strictEqual(AI.infer('create a landing page with scroll animations', { kind: 'page' }), 'generate');
assert.ok(AI.parseMotion('fade in on scroll').preset === 'fade-in-up');
assert.strictEqual(AI.parseMotion('fade in on scroll').trigger, 'inView');
assert.strictEqual(AI.parseMotion('fade out on click').preset, 'fade-out');
assert.ok(AI.parseMotion('remove animations').clear);
assert.strictEqual(AI.parseMotion('glow animation').preset, 'hover-glow');
assert.strictEqual(AI.parseMotion('glow animation').trigger, 'hover');
assert.strictEqual(AI.parseMotion('lift').preset, 'hover-lift');
assert.strictEqual(AI.parseMotion('pulse').preset, 'pulse-soft');
assert.strictEqual(AI.parseMotion('bounce in').preset, 'bounce-in');
assert.strictEqual(AI.parseMotion('blur in').preset, 'blur-in');
assert.strictEqual(AI.parseMotion('spring pop').preset, 'scale-in-spring');
assert.strictEqual(AI.parseMotion('nudge').preset, 'hover-shake');
assert.strictEqual(AI.parseMotion('brighten').preset, 'hover-brighten');
assert.strictEqual(AI.parseMotion('fade in left').preset, 'fade-in-left');
assert.strictEqual(AI.parseMotion('hover glow').preset, 'hover-glow');

const dressed = AI.dressMotion(AI.buildPage(AI.fallbackSpec('Create a landing page for a bakery.'), { width: 1440 }));
assert.ok(dressed.some(/** Select el.motion preset or select el.motion and select el.motion.tracks. */ function (el) { return el.motionPreset || (el.motion && el.motion.tracks); }), 'generated pages get entrance motion');
assert.ok(dressed.some(/** Check el.motion trigger against inView. */ function (el) { return el.motionTrigger === 'inView'; }), 'scroll trigger is inView');
const motionKept = AI.sanitizeElements(dressed.filter(/** Select el.motion preset. */ function (el) { return el.motionPreset; }).slice(0, 3));
assert.ok(motionKept.every(/** Select el.motion preset or select el.motion. */ function (el) { return el.motionPreset || el.motion; }), 'sanitize keeps motion');

const motionEdit = AI.editPatches(
  { motion: { preset: 'fade-in-up', trigger: 'inView' } },
  [{ id: 'h1', type: 'text', label: 'Hero heading', x: 0, y: 0, width: 200, height: 40, fontSize: 48, text: 'Hi' }]
);
assert.ok(motionEdit.patches.length === 1);
assert.strictEqual(motionEdit.patches[0].props.motionTrigger, 'inView');
assert.strictEqual(motionEdit.patches[0].props.motionPreset, 'fade-in-up');

const heroScope = AI.motionProposal([
  { id: 'hero', type: 'frame', label: 'Hero', x: 0, y: 0, width: 1440, height: 800, fill: '#111' },
  { id: 'h1', type: 'text', label: 'Hero heading', x: 40, y: 120, width: 600, height: 80, fontSize: 48, text: 'Hi' },
  { id: 'btn', type: 'rect', label: 'Hero button', x: 40, y: 280, width: 180, height: 48, fill: '#22C55E' },
], 'fade in left');
assert.ok(heroScope.patches.length >= 1, 'hero scope animates content');
assert.ok(heroScope.preview, 'motion proposals auto-preview');
assert.ok(!heroScope.patches.some(/** Check p.id against hero. */ function (p) { return p.id === 'hero'; }) || heroScope.patches.length > 1);
assert.strictEqual(AI.pageKey('Sign in'), 'login');
assert.strictEqual(AI.pageKey('Create an account'), 'signup');

const authSpec = AI.normalizeSpec(null, 'bakery');
authSpec.extra = AI.normalizeExtras(null, authSpec);
const login = AI.buildPage(authSpec, { width: 1440, page: { kind: 'login', name: 'Log in', slug: 'login' } });
const inputs = login.filter(/** Check el.type against form-input. */ function (el) { return el.type === 'form-input'; });
same(inputs.map(/** Select el.input type. */ function (el) { return el.inputType; }), ['email', 'password']);
assert.ok(login.some(/** Check el.type against form-button and select el.button type. */ function (el) { return el.type === 'form-button' && el.buttonType; }));
assert.ok(!login.some(/** Check el.label against Hero heading or check el.label against Footer. */ function (el) { return el.label === 'Hero heading' || el.label === 'Footer'; }), 'login page is not a landing page');
assert.ok(login.every(/** Select el.responsive and select el.responsive.mobile. */ function (el) { return el.responsive && el.responsive.mobile; }));
const sideImage = login.find(/** Check el.label against Side image. */ function (el) { return el.label === 'Side image'; });
assert.strictEqual(sideImage.responsive.mobile.visible, false);
assert.ok(AI.sanitizeElements(login).some(/** Check el.type against form-input and select el.placeholder and check el.input type against password. */ function (el) { return el.type === 'form-input' && el.placeholder && el.inputType === 'password'; }));

const sitePages = [
  { kind: 'landing', name: 'Home', slug: 'home' },
  { kind: 'about', name: 'About', slug: 'about' },
  { kind: 'offer', name: 'Collection', slug: 'collection' },
  { kind: 'contact', name: 'Contact', slug: 'contact' },
];
const siteMap = { pages: sitePages, byKind: {} };
sitePages.forEach(/** Update siteMap.byKind from sitePages. */ function (p) { siteMap.byKind[p.kind] = p.slug; });
const home = AI.buildPage(authSpec, { width: 1440, page: Object.assign({}, sitePages[0], { site: siteMap }) });
const navLinks = home.filter(/** Check el.label against Nav link. */ function (el) { return el.label === 'Nav link'; }).map(/** Select el.link. */ function (el) { return el.link; });
same(navLinks, ['about', 'collection']);
assert.strictEqual(home.find(/** Check el.label against Nav button. */ function (el) { return el.label === 'Nav button'; }).link, 'contact');
const contact = AI.buildPage(authSpec, { width: 1440, page: Object.assign({}, sitePages[3], { site: siteMap }) });
assert.ok(contact.some(/** Check el.type against form-textarea. */ function (el) { return el.type === 'form-textarea'; }));

// Follow-up instructions on a selection edit it instead of offering generic variations.
assert.strictEqual(AI.infer('make it have light background', { kind: 'section' }), 'edit');
assert.strictEqual(AI.infer('make the background light', { kind: 'section' }), 'edit');
assert.strictEqual(AI.infer('make the buttons blue', { kind: 'page' }), 'edit');
assert.strictEqual(AI.infer('make it more modern', { kind: 'section', elements: [{ id: 'a', type: 'text', text: 'Hi', fontSize: 16, x: 0, y: 0, width: 40, height: 20 }] }), 'improve');
assert.strictEqual(AI.infer('make it more modern', { kind: 'section' }), 'make-like');
assert.strictEqual(AI.infer('make it more premium', { kind: 'section' }), 'redesign');
assert.strictEqual(AI.infer('create a dark landing page for a bakery', { kind: 'page' }), 'generate');
assert.strictEqual(AI.parseEdit('make it have light background').theme, 'light');
assert.strictEqual(AI.parseEdit('change the background to light blue').bg, '#DBEAFE');
assert.strictEqual(AI.parseEdit('red buttons please').accent, '#DC2626');
assert.strictEqual(AI.parseEdit('bigger headings').sizeHeadings, true);

const darkHero = [
  { id: 's', type: 'frame', label: 'Hero', x: 0, y: 0, width: 1440, height: 800, fill: '#0C0C0D' },
  { id: 'h', type: 'text', label: 'Hero heading', x: 120, y: 200, width: 600, height: 120, fontSize: 64, text: 'Hello', textColor: '#F7F4EF' },
  { id: 'b', type: 'text', label: 'Hero text', x: 120, y: 340, width: 600, height: 60, fontSize: 18, text: 'Body', textColor: '#A39E96' },
  { id: 'btn', type: 'rect', label: 'Hero button', x: 120, y: 440, width: 200, height: 52, fill: '#C6A15B', borderRadius: 0 },
  { id: 'bl', type: 'text', label: 'Hero button label', x: 120, y: 440, width: 200, height: 52, fontSize: 15, text: 'Shop', textColor: '#111827' },
  { id: 'out', type: 'rect', label: 'Hero secondary', x: 340, y: 440, width: 180, height: 52, fill: 'transparent', borderWidth: 1, borderColor: '#F7F4EF' },
];
const lightEdit = AI.editPatches(AI.parseEdit('make it have light background', 'section'), darkHero);
const byId = {};
lightEdit.patches.forEach(/** Update byId from lightEdit.patches. */ function (p) { byId[p.id] = p.props; });
assert.strictEqual(byId.s.fill, '#F7F6F3');
assert.strictEqual(byId.h.textColor, '#18181B');
assert.strictEqual(byId.b.textColor, '#52525B');
assert.ok(!byId.btn, 'accent button keeps its color');
assert.ok(!byId.bl, 'button label stays readable on the button');
assert.strictEqual(byId.out.borderColor, '#18181B', 'outline button keeps a visible edge');

const blueEdit = AI.editPatches(AI.parseEdit('now make the buttons blue', 'section'), darkHero);
const blue = {};
blueEdit.patches.forEach(/** Update blue from blueEdit.patches. */ function (p) { blue[p.id] = p.props; });
assert.strictEqual(blue.btn.fill, '#2563EB');
assert.strictEqual(blue.bl.textColor, '#FAFAFA', 'label on a blue button is light, not muted');
assert.ok(!blue.out.fill, 'outline button stays an outline');
assert.strictEqual(blue.out.borderColor, '#2563EB');

const panel = fs.readFileSync(path.join(root, 'js/ai.js'), 'utf8');
assert.ok(panel.indexOf('_showProposal') >= 0);
assert.ok(panel.indexOf('Nothing is kept until you apply') >= 0);
assert.ok(panel.indexOf('_placeElementsOnCanvas(parsed.elements)') < 0);
const loader = fs.readFileSync(path.join(root, 'js/lazy-loader.js'), 'utf8');
assert.ok(loader.indexOf('js/ai-design.js') < loader.indexOf('js/ai.js'));
assert.ok(loader.indexOf('js/ai-design-normalize.js') > loader.indexOf('js/ai-design.js'));
assert.ok(loader.indexOf('js/ai-design-ir.js') > loader.indexOf('js/ai-design-normalize.js'));
assert.ok(loader.indexOf('js/ai-design-ir.js') < loader.indexOf('js/ai.js'));
assert.ok(panel.indexOf('Only that element is edited') >= 0);
assert.ok(panel.indexOf('rebuildScreenshot') >= 0, 'the assistant rebuilds an uploaded screenshot');
assert.ok(panel.indexOf('_measureScreenshot') >= 0, 'a screenshot is split into sections before it is read');
assert.ok(panel.indexOf('layoutScreenshotSections') >= 0);
assert.ok(panel.indexOf('screenshotIntent') >= 0);
assert.ok(panel.indexOf('assistantSiteId') >= 0, 'a new site replaces the pages it created');
assert.strictEqual(AI.screenshotIntent('', 1), true);
assert.strictEqual(AI.screenshotIntent('recreate this screenshot', 1), true);
assert.strictEqual(AI.screenshotIntent('create a landing page for a bakery', 1), true);
assert.strictEqual(AI.screenshotIntent('use this photo as the hero', 1), false);
assert.strictEqual(AI.usesUploadedPhotos('use this photo as the hero'), true);
assert.strictEqual(AI.screenshotIntent('make the hero bigger', 1), true);
assert.strictEqual(AI.screenshotIntent('make it shorter', 0), false);
const rebuilt = AI.elementsFromScreenshot({
  background: '#f7f5f2',
  elements: [
    { type: 'image', label: 'Whole page', x: 0, y: 0, width: 1000, height: 1000 },
    { type: 'rect', label: 'Nav', x: 0, y: 0, width: 1000, height: 72, fill: '#111111' },
    { type: 'text', label: 'Logo', x: 40, y: 20, width: 120, height: 28, text: 'North', fontSize: 18, fontWeight: 700, textColor: '#ffffff' },
    { type: 'text', label: 'Hero heading', x: 80, y: 180, width: 480, height: 80, text: 'Quiet rooms', fontSize: 48, fontWeight: 600, textColor: '#111111', fontFamily: 'Georgia' },
    { type: 'image', label: 'Hero photo', x: 620, y: 160, width: 320, height: 240, fill: '#cccccc' },
    { type: 'rect', label: 'Button', x: 80, y: 300, width: 140, height: 44, fill: '#111111', borderRadius: 8, text: 'View', textColor: '#ffffff' },
  ],
}, { width: 1440, imageAspect: 900 / 1440 });
assert.strictEqual(rebuilt.ok, true);
assert.ok(rebuilt.elements.length >= 5);
assert.ok(rebuilt.elements.some(/** Check el.type against text and check el.text against Quiet rooms and test the text against this pattern. */ function (el) { return el.type === 'text' && el.text === 'Quiet rooms' && /Georgia/.test(el.fontFamily); }));
assert.ok(rebuilt.elements.some(/** Check el.type against rect and check el.text against View. */ function (el) { return el.type === 'rect' && el.text === 'View'; }));
const photo = rebuilt.elements.find(/** Check el.label against Hero photo. */ function (el) { return el.label === 'Hero photo'; });
assert.strictEqual(photo.type, 'image');
assert.ok(!photo.crop && !photo.src, 'a picture is an empty frame for an upload');
const pageArea = rebuilt.width * rebuilt.height;
assert.ok(!rebuilt.elements.some(/** Complete rebuilt.elements.some. */ function (el) {
  return el.type === 'image' && (el.width * el.height) / pageArea > 0.82;
}));
assert.strictEqual(AI.elementsFromScreenshot({ elements: [{ type: 'image', x: 0, y: 0, width: 1000, height: 1000 }] }).ok, false);
const split = AI.bandsFromActivity([0, 0, 0.2, 0.4, 0.3, 0, 0, 0, 0, 0.5, 0.6, 0.4], { threshold: 0.1, min: 2, gap: 1 });
assert.strictEqual(split.length, 2);
assert.ok(split[0].end < split[1].start);
const scaledItem = AI.screenshotSectionItems({ items: [{ kind: 'text', role: 'heading', text: 'Hello there friends of the page', x: 200, y: 300, w: 400, h: 80 }] });
assert.strictEqual(scaledItem[0].x, 20);
const spoken = AI.readScreenshotItems('Buttons: Get Started Free, Learn More\nA rectangular button\nA rectangle with rounded\nBuild something amazing, together.');
assert.ok(spoken.some(/** Check item.kind against button and check item.text against Get Started Free. */ function (item) { return item.kind === 'button' && item.text === 'Get Started Free'; }));
assert.ok(spoken.some(/** Check item.kind against button and check item.text against Learn More. */ function (item) { return item.kind === 'button' && item.text === 'Learn More'; }));
assert.ok(!spoken.some(/** Test the text against this pattern. */ function (item) { return /button|rectangle|rounded/i.test(item.text || ''); }));
assert.ok(spoken.some(/** Test the text against this pattern. */ function (item) { return /build something amazing/i.test(item.text); }));
assert.ok(!spoken.some(/** Check item.kind against image. */ function (item) { return item.kind === 'image'; }));
const spokenIr = DesignIR.buildDesignIR({
  background: '#ffffff',
  card: { x: 0, y: 0, w: 1, h: 1, fill: '#ffffff', radius: 0 },
  sections: [{ y: 0.08, h: 0.4, align: 'left', items: spoken }],
}, { width: 1440, imageAspect: 1.2 });
const spokenPage = DesignIR.canvasFromDesignIR(spokenIr);
assert.strictEqual(spokenPage.ok, true, spokenPage.reason);
assert.ok(spokenPage.elements.some(/** Check el.type against rect and check el.text against Get Started Free. */ function (el) { return el.type === 'rect' && el.text === 'Get Started Free'; }));
assert.ok(!spokenPage.elements.some(/** Test the text against this pattern. */ function (el) { return /button|rectangle|rounded/i.test(el.text || ''); }));
assert.ok(DesignNormalize);
assert.strictEqual(DesignNormalize.cleanVisibleText('CTA button'), '');
assert.strictEqual(DesignNormalize.cleanVisibleText('Get Started'), 'Get Started');
const ocrMerged = DesignNormalize.normalizeItems(
  [{ kind: 'button', text: 'CTA button' }, { kind: 'text', role: 'heading', text: 'heading' }],
  [
    { text: 'Get Started Free', x: 10, y: 40, confidence: 0.96 },
    { text: 'Build something amazing, together.', x: 10, y: 20, confidence: 0.94 },
  ]
);
assert.ok(ocrMerged.some(/** Check item.kind against button and check item.text against Get Started Free. */ function (item) { return item.kind === 'button' && item.text === 'Get Started Free'; }));
assert.ok(ocrMerged.some(/** Test the text against this pattern. */ function (item) { return /build something amazing/i.test(item.text); }));
assert.ok(!ocrMerged.some(/** Test the text against this pattern. */ function (item) { return /cta|heading/i.test(item.text); }));
const bands = DesignNormalize.assignOcrToSections(
  [{ y: 0.05, h: 0.2, items: [] }, { y: 0.4, h: 0.2, items: [] }],
  [
    { text: 'BrandName', y: 8, confidence: 0.9 },
    { text: 'Easy to Use', y: 45, confidence: 0.9 },
  ]
);
assert.ok(bands[0].items.some(/** Check item.text against BrandName. */ function (item) { return item.text === 'BrandName'; }));
assert.ok(bands[1].items.some(/** Check item.text against Easy to Use. */ function (item) { return item.text === 'Easy to Use'; }));
const portfolio = AI.layoutScreenshotSections({
  background: '#d9d9d9',
  card: { x: 0.06, y: 0.03, w: 0.88, h: 0.94, fill: '#f6f6f4', radius: 32 },
  sections: [
    {
      y: 0.04, h: 0.28,
      items: [
        { kind: 'text', role: 'link', text: 'kareem@design.com' },
        { kind: 'text', role: 'link', text: 'Copy' },
        { kind: 'text', role: 'link', text: 'CV' },
        { kind: 'image', label: 'Portrait', w: 12 },
        { kind: 'text', role: 'heading', text: 'Building digital products, brands, and experience.' },
        { kind: 'button', text: 'Latest Works', fill: '#171717', color: '#ffffff' },
      ],
    },
    {
      y: 0.34, h: 0.08,
      slices: [{ start: 0.08, end: 0.2 }, { start: 0.28, end: 0.4 }, { start: 0.48, end: 0.62 }],
    },
    {
      y: 0.44, h: 0.1,
      items: [{ kind: 'text', role: 'body', text: 'Collaborate with brands and agencies to create impactful results.' }],
    },
    {
      y: 0.56, h: 0.22,
      items: [
        { kind: 'text', role: 'label', text: 'Services' },
        { kind: 'text', role: 'heading', text: 'UX & UI' },
        { kind: 'text', role: 'heading', text: 'Web & Mobile App' },
        { kind: 'text', role: 'heading', text: 'Design & Creative' },
        { kind: 'text', role: 'heading', text: 'Development' },
        { kind: 'text', role: 'body', text: 'Designing interfaces that are intuitive.' },
        { kind: 'text', role: 'body', text: 'Transforming ideas into apps.' },
        { kind: 'text', role: 'body', text: 'Crafting visually stunning designs.' },
        { kind: 'text', role: 'body', text: 'Bringing your vision to life.' },
      ],
    },
  ],
}, { width: 1440, imageAspect: 1.8 });
assert.strictEqual(portfolio.ok, true);
assert.ok(portfolio.elements.length > 12, 'portfolio rebuild has more than a handful of layers');
assert.strictEqual(portfolio.elements[0].fill, '#d9d9d9');
const card = portfolio.elements.find(/** Check el.label against Page card. */ function (el) { return el.label === 'Page card'; });
assert.ok(card && card.borderRadius >= 28);
const builtHeading = portfolio.elements.find(/** Check el.text against Building digital products, brands, and experience. */ function (el) { return el.text === 'Building digital products, brands, and experience.'; });
assert.ok(builtHeading && builtHeading.fontSize >= 40 && builtHeading.textAlign === 'center');
assert.ok(/Inter/.test(builtHeading.fontFamily));
const works = portfolio.elements.find(/** Check el.text against Latest Works. */ function (el) { return el.text === 'Latest Works'; });
assert.strictEqual(works.type, 'rect');
assert.ok(Math.abs((works.x + works.width / 2) - (card.x + card.width / 2)) < 24, 'button sits in the middle of the card');
const portrait = portfolio.elements.find(/** Check el.label against Portrait. */ function (el) { return el.label === 'Portrait'; });
assert.strictEqual(portrait.type, 'image');
assert.ok(portrait.borderRadius >= portrait.width / 2 - 1);
assert.ok(builtHeading.y > portrait.y);
assert.ok(works.y > builtHeading.y);
assert.ok(portfolio.elements.filter(/** Check el.type against image and test the text against this pattern. */ function (el) { return el.type === 'image' && /^Logo /.test(el.label); }).length >= 3);
['UX & UI', 'Web & Mobile App', 'Design & Creative', 'Development'].forEach(/** Apply assert.ok and portfolio.elements.some to this entry. */ function (title) {
  assert.ok(portfolio.elements.some(/** Match el.text to title. */ function (el) { return el.text === title; }), title);
});
const ux = portfolio.elements.find(/** Check el.text against UX & UI. */ function (el) { return el.text === 'UX & UI'; });
const dev = portfolio.elements.find(/** Check el.text against Development. */ function (el) { return el.text === 'Development'; });
assert.ok(dev.x > ux.x);
assert.ok(!portfolio.elements.some(/** Test the text against this pattern. */ function (el) { return /Learn More/i.test(el.text || ''); }));
assert.ok(portfolio.elements.filter(/** Check el.type against image. */ function (el) { return el.type === 'image'; }).every(/** Exclude el.src and exclude el.crop. */ function (el) { return !el.src && !el.crop; }));
const saas = AI.layoutScreenshotSections({
  background: '#ffffff',
  card: { x: 0, y: 0, w: 1, h: 1, fill: '#ffffff', radius: 0 },
  sections: [
    {
      y: 0.06, h: 0.28, align: 'left', color: '#0f172a',
      items: [
        { kind: 'text', role: 'heading', text: 'Build something amazing, together.' },
        { kind: 'text', role: 'body', text: 'A simple and powerful platform to help you turn your ideas into reality.' },
        { kind: 'button', text: 'Get Started Free', fill: '#111827', color: '#ffffff' },
        { kind: 'button', text: 'Learn More' },
        { kind: 'image', label: 'Feature icon', w: 8 },
      ],
    },
    {
      y: 0.7, h: 0.16, align: 'center', fill: '#0f172a', color: '#ffffff',
      items: [
        { kind: 'text', role: 'heading', text: 'Ready to get started?' },
        { kind: 'button', text: 'Get Started Free' },
      ],
    },
  ],
}, { width: 1440, imageAspect: 1.5 });
assert.strictEqual(saas.ok, true);
const saasHeading = saas.elements.find(/** Check el.text against Build something amazing, together. */ function (el) { return el.text === 'Build something amazing, together.'; });
assert.strictEqual(saasHeading.textAlign, 'left');
assert.ok(saasHeading.fontSize >= 40);
assert.ok(saasHeading.x < 220);
const learn = saas.elements.find(/** Check el.text against Learn More. */ function (el) { return el.text === 'Learn More'; });
assert.strictEqual(learn.fill, '#ffffff');
assert.ok(learn.borderWidth >= 1);
const icon = saas.elements.find(/** Check el.label against Feature icon. */ function (el) { return el.label === 'Feature icon'; });
assert.strictEqual(icon.type, 'image');
assert.ok(!icon.src && !icon.crop);
const banner = saas.elements.find(/** Check el.label against Section and check el.fill against #0f172a. */ function (el) { return el.label === 'Section' && el.fill === '#0f172a'; });
assert.ok(banner);
const ready = saas.elements.find(/** Check el.text against Ready to get started?. */ function (el) { return el.text === 'Ready to get started?'; });
assert.strictEqual(ready.textAlign, 'center');
assert.strictEqual(ready.textColor.toLowerCase(), '#ffffff');
assert.ok(DesignIR, 'Design IR module loads');
const irPage = DesignIR.buildDesignIR({
  background: '#ffffff',
  card: { x: 0, y: 0, w: 1, h: 1, fill: '#ffffff', radius: 0 },
  sections: [
    {
      y: 0.02, h: 0.08, align: 'left',
      items: [
        { kind: 'text', role: 'link', text: 'BrandName' },
        { kind: 'text', role: 'link', text: 'Home' },
        { kind: 'text', role: 'link', text: 'Features' },
        { kind: 'button', text: 'Get Started', fill: '#111827', color: '#ffffff' },
      ],
    },
    {
      y: 0.12, h: 0.28, align: 'left',
      items: [
        { kind: 'text', role: 'heading', text: 'Build something amazing, together.' },
        { kind: 'text', role: 'body', text: 'A simple and powerful platform to help you turn your ideas into reality.' },
        { kind: 'button', text: 'Get Started Free', fill: '#111827', color: '#ffffff' },
        { kind: 'button', text: 'Learn More' },
      ],
    },
    {
      y: 0.42, h: 0.22, align: 'left',
      pictures: [{ start: 0.08, end: 0.14 }, { start: 0.3, end: 0.36 }, { start: 0.52, end: 0.58 }, { start: 0.74, end: 0.8 }],
      items: [
        { kind: 'text', role: 'heading', text: 'Easy to Use' },
        { kind: 'text', role: 'heading', text: 'Secure' },
        { kind: 'text', role: 'heading', text: 'Flexible' },
        { kind: 'text', role: 'heading', text: 'Reliable' },
        { kind: 'text', role: 'body', text: 'No steep learning curve.' },
        { kind: 'text', role: 'body', text: 'Your data is always protected.' },
        { kind: 'text', role: 'body', text: 'Works for solo creators.' },
        { kind: 'text', role: 'body', text: 'We are here 24/7.' },
      ],
    },
    {
      y: 0.72, h: 0.18, align: 'center', fill: '#111827', color: '#ffffff',
      items: [
        { kind: 'text', role: 'heading', text: 'Ready to get started?' },
        { kind: 'button', text: 'Get Started Free' },
      ],
    },
  ],
}, { width: 1440, imageAspect: 1.5 });
assert.strictEqual(irPage.sections[0].type, 'header');
assert.strictEqual(irPage.sections[1].type, 'hero');
assert.strictEqual(irPage.sections[2].type, 'features');
assert.strictEqual(irPage.sections[3].type, 'cta');
const fromIr = DesignIR.canvasFromDesignIR(irPage);
assert.strictEqual(fromIr.ok, true, fromIr.reason);
assert.ok(fromIr.elements.some(/** Check el.label against Logo and check el.text against BrandName. */ function (el) { return el.label === 'Logo' && el.text === 'BrandName'; }));
assert.ok(fromIr.elements.some(/** Check el.text against Build something amazing, together. and check el.text align against left and check el.font size against 40. */ function (el) { return el.text === 'Build something amazing, together.' && el.textAlign === 'left' && el.fontSize >= 40; }));
assert.ok(fromIr.elements.some(/** Check el.text against Learn More and check el.border width against 1. */ function (el) { return el.text === 'Learn More' && el.borderWidth >= 1; }));
assert.ok(fromIr.elements.filter(/** Check el.label against Feature photo. */ function (el) { return el.label === 'Feature photo'; }).length === 4);
assert.ok(fromIr.elements.every(/** Exclude el.type against image or exclude el.src and exclude el.crop. */ function (el) { return el.type !== 'image' || (!el.src && !el.crop); }));
assert.ok(fromIr.elements.some(/** Test the text against this pattern and check el.fill against #111827. */ function (el) { return /cta background/i.test(el.label || '') && el.fill === '#111827'; }));
const fenced = AI.parseScreenshotJSON('```json\n{"background":"#fff","elements":[{"type":"text","text":"Hi","x":0,"y":0,"width":100,"height":20}]}\n```');
assert.strictEqual(fenced.elements[0].text, 'Hi');
assert.ok(fs.readFileSync(path.join(root, 'js/canvas.js'), 'utf8').indexOf('_dropEmptiedPage') >= 0);

/** Compute hero text. Returns text from page.find. */
function heroText(brief) {
  const page = AI.buildPage(AI.fallbackSpec(brief), { width: 1440 });
  return page.find(/** Check el.label against Hero heading. */ function (el) { return el.label === 'Hero heading'; }).text;
}
const bakeryHeading = heroText('Create a website for a bakery in Lisbon');
const clinicHeading = heroText('Create a website for a dental clinic');
const studioHeading = heroText('Create a website for an architecture studio');
const toolHeading = heroText('Create a website for a project management tool');
assert.notStrictEqual(bakeryHeading, clinicHeading);
assert.notStrictEqual(clinicHeading, studioHeading);
assert.notStrictEqual(studioHeading, toolHeading);
assert.ok(bakeryHeading.indexOf('calm workspace') < 0, 'bakery copy is not the software template');
assert.ok(toolHeading.toLowerCase().indexOf('calm workspace') < 0);
const bakeryPage = AI.buildPage(AI.fallbackSpec('Create a website for a bakery in Lisbon'), { width: 1440 });
const toolPage = AI.buildPage(AI.fallbackSpec('Create a website for a project management tool'), { width: 1440 });
const bakeryImage = bakeryPage.find(/** Check el.label against Hero image. */ function (el) { return el.label === 'Hero image'; });
const toolImage = toolPage.find(/** Check el.label against Hero image. */ function (el) { return el.label === 'Hero image'; });
assert.ok(bakeryImage.width > toolImage.width, 'a bakery uses a wider hero picture than a product page');
assert.ok(bakeryPage.some(/** Check el.label against Hero shade. */ function (el) { return el.label === 'Hero shade'; }));
assert.ok(bakeryPage.filter(/** Check el.label against Hero image. */ function (el) { return el.label === 'Hero image'; }).length === 1);
bakeryPage.forEach(/** Apply assert.ok to this entry. */ function (el) {
  assert.ok(el.responsive && el.responsive.mobile && el.responsive.tablet, el.label + ' keeps breakpoint layouts');
});
assert.strictEqual(AI.fallbackSpec('Create a landing page for a luxury watch company.').layout, undefined);
assert.ok(panel.indexOf('Follow-up:') >= 0);

assert.strictEqual(AI.infer('make the page darker', { kind: 'page', elements: [{ id: 'a' }] }), 'edit');
for (const kind of ['page', 'text', 'image', 'section', 'multi']) {
  const ctx = { kind, elements: [{ id: 'a' }], followUp: true };
  for (const message of ['hi', 'hello!', 'thanks', 'okay', 'How are you?', 'What colors did I specify?', 'Can you explain this design?', 'Do you remember the website?', 'I like this website', 'just checking in']) {
    assert.strictEqual(AI.infer(message, ctx), 'ask', message + ' is conversation with ' + kind + ' selected');
  }
  assert.strictEqual(AI.infer('make the buttons blue', ctx), 'edit');
  assert.strictEqual(AI.infer('different design', ctx), 'generate');
}
assert.strictEqual(AI.infer('hi', { kind: 'page', elements: [] }), 'ask');
assert.strictEqual(AI.infer('add a footer', { kind: 'page', followUp: true }), 'edit');
assert.strictEqual(AI.infer('create a dark landing page for a bakery', { kind: 'page', elements: [{ id: 'a' }], followUp: true }), 'generate');
assert.strictEqual(AI.isFreshCreate('create a landing page for a bakery'), true);
assert.strictEqual(AI.isFreshCreate('make the buttons blue'), false);
assert.strictEqual(AI.isFreshCreate('add a footer'), false);

AI.reviseProposal({ mode: 'create', title: 'Watches', elements: darkHero }, 'make the buttons blue').then(/** Compute run. */ function (revised) {
  assert.ok(revised.changed, 'follow-up changes the current proposal');
  const btn = revised.elements.find(/** Check el.id against btn. */ function (el) { return el.id === 'btn'; });
  assert.strictEqual(btn.fill, '#2563EB');
  return AI.run('edit', 'make the buttons blue', {
    kind: 'section',
    elements: darkHero,
    selected: [darkHero.find(/** Check el.id against btn. */ function (el) { return el.id === 'btn'; })],
    scope: darkHero,
  });
}).then(/** Compute run. */ function (only) {
  const ids = only.patches.map(/** Select p.id. */ function (p) { return p.id; });
  assert.strictEqual(ids.join(','), 'btn', 'edit touches only the selected element, got ' + ids.join(','));
  return AI.run('edit', 'make the buttons blue', { kind: 'page', elements: darkHero, selected: [], scope: darkHero });
}).then(/** Continue the test ai design workflow after completion. */ function (none) {
  assert.strictEqual(none.patches.length, 0);
  assert.ok(/select the element/i.test(none.summary));
console.log('ai design checks passed');
}).catch(/** Handle a rejected test ai design operation; run process.exit. */ function (err) {
  console.error(err);
  process.exit(1);
});
