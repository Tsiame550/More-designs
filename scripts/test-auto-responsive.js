#!/usr/bin/env node
'use strict';

/**
 * Tests for auto-responsive.js — the breakpoint reflow solver that adapts a
 * hand-drawn desktop artboard to tablet / mobile without manual overrides.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

let passed = 0;
let failed = 0;

/** Check cond and msg. */
function assert(cond, msg) {
  if (cond) { passed++; return; }
  failed++;
  console.error('FAIL:', msg);
}

/** Load the supplied value. Returns auto responsive from sandbox. Accesses filesystem data. */
function load() {
  const src = fs.readFileSync(path.join(__dirname, '../js/auto-responsive.js'), 'utf8');
  const sandbox = { console, document: { createElement: /** Create element. Returns an object. */ () => ({}) } };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox, { filename: 'auto-responsive.js' });
  return sandbox.AutoResponsive;
}

const AR = load();
assert(AR && typeof AR.computeLayout === 'function', 'AutoResponsive loads in Node sandbox');

/** Compute el. Returns a merged object. */
function el(props) {
  return Object.assign({
    type: 'rect', x: 0, y: 0, width: 100, height: 100,
    fontSize: 16, fontWeight: 400, lineHeight: 1.5, text: '', visible: true,
  }, props);
}

/** Compute doc. Returns an object containing elements, layerOrder. */
function doc(list) {
  const elements = {};
  const layerOrder = [];
  list.forEach(/** Update elements.id from list. */ (e, i) => {
    const id = e.id || 'el' + i;
    elements[id] = Object.assign({ id }, e);
    layerOrder.push(id);
  });
  return { elements, layerOrder };
}

/** Compute fit. Returns the result of AR.computeLayout. */
function fit(list, targetWidth, baseWidth) {
  const d = doc(list);
  return AR.computeLayout({
    elements: d.elements,
    layerOrder: d.layerOrder,
    baseWidth: baseWidth || 1440,
    targetWidth,
  });
}

// ── Nothing to do ────────────────────────────────────────────────────
assert(Object.keys(fit([], 390).map).length === 0, 'empty document yields no patches');
assert(Object.keys(fit([el({ x: 0, y: 0, width: 300, height: 200 })], 1600).map).length === 0,
  'wider target than the design needs no reflow');

// ── Everything on the canvas gets a patch ────────────────────────────
const basic = fit([
  el({ id: 'hero',  x: 0,   y: 0,   width: 1440, height: 480 }),
  el({ id: 'card1', x: 80,  y: 560, width: 380,  height: 300 }),
  el({ id: 'card2', x: 530, y: 560, width: 380,  height: 300 }),
  el({ id: 'card3', x: 980, y: 560, width: 380,  height: 300 }),
], 390);
assert(['hero', 'card1', 'card2', 'card3'].every(/** Select basic.map.id. */ id => basic.map[id]), 'every visible element is repositioned');
assert(basic.height > 0, 'reflow reports a content height');

// ── Mobile: rows of columns stack, nothing overflows the artboard ────
const m = basic.map;
assert(m.card1.y + m.card1.height <= m.card2.y, 'mobile stacks card1 above card2');
assert(m.card2.y + m.card2.height <= m.card3.y, 'mobile stacks card2 above card3');
assert([m.card1, m.card2, m.card3].every(/** Complete every. */ c => c.x + c.width <= 390), 'stacked cards stay inside the artboard');
assert(m.card1.width === m.card2.width && m.card2.width === m.card3.width, 'stacked cards share one column width');
assert(m.card1.width > 300, 'stacked cards fill the content column');
assert(m.hero.x === 0 && m.hero.width === 390, 'full-bleed hero spans the artboard edge to edge');
assert(m.hero.y + m.hero.height <= m.card1.y, 'hero stays above the cards');

// ── Tablet: equal columns wrap 2-up instead of going one-per-row ─────
const t = fit([
  el({ id: 'a', x: 80,  y: 100, width: 380, height: 260 }),
  el({ id: 'b', x: 530, y: 100, width: 380, height: 260 }),
  el({ id: 'c', x: 980, y: 100, width: 380, height: 260 }),
], 768).map;
assert(t.a.y === t.b.y, 'tablet keeps the first two columns on one line');
assert(t.b.x > t.a.x, 'tablet second column sits right of the first');
assert(t.c.y > t.a.y, 'tablet wraps the third column to the next line');
assert(t.a.x + t.a.width <= t.b.x, 'tablet columns do not overlap');

// ── Wide rows that still fit stay side by side ───────────────────────
const inline = fit([
  el({ id: 'left',  x: 0,   y: 0, width: 720, height: 400 }),
  el({ id: 'right', x: 720, y: 0, width: 720, height: 400 }),
], 768).map;
assert(inline.left.y === inline.right.y, 'two wide halves stay on one row at tablet width');
assert(inline.right.x > inline.left.x, 'inline order is preserved');

// ── Overlapping content travels together ────────────────────────────
const overlay = fit([
  el({ id: 'bg',      x: 0,  y: 0,  width: 1440, height: 600 }),
  el({ id: 'caption', x: 80, y: 240, width: 500, height: 80, type: 'text', text: 'Ship it', fontSize: 48 }),
], 390).map;
assert(overlay.caption.y >= overlay.bg.y && overlay.caption.y < overlay.bg.y + overlay.bg.height,
  'text on a hero image stays inside it instead of being stacked below');
assert(overlay.caption.fontSize < 48, 'display type shrinks with the artboard');
assert(overlay.caption.fontSize >= 15, 'type never shrinks below the readable floor');

// ── Body copy keeps its size and grows taller when it wraps ─────────
const body = fit([
  el({
    id: 'para', x: 80, y: 0, width: 1200, height: 40, type: 'text', fontSize: 16,
    text: 'more turns a design into code you own, then ships it to your own infrastructure in one pass.',
  }),
], 390).map;
assert(body.para.fontSize === undefined || body.para.fontSize === 16, 'body copy holds its font size on mobile');
assert(body.para.height > 40, 'wrapped paragraph gets taller so later rows are pushed down');

// ── Small controls do not collapse to nothing ───────────────────────
const btn = fit([
  el({ id: 'cta', x: 620, y: 0, width: 200, height: 56, text: 'Get started', fontSize: 16 }),
], 390).map;
assert(btn.cta.width >= 100, 'a button does not shrink to an unusable width');
assert(btn.cta.x + btn.cta.width <= 390, 'a centered button stays inside the artboard');

// ── Nested children scale with their frame ──────────────────────────
const nested = fit([
  el({
    id: 'frame', type: 'frame', x: 0, y: 0, width: 1440, height: 400,
    children: [
      { id: 'c1', type: 'text', x: 80, y: 40, width: 400, height: 60, text: 'Nested', fontSize: 40, lineHeight: 1.5 },
    ],
  }),
], 390).map;
assert(Array.isArray(nested.frame.children) && nested.frame.children.length === 1, 'children are emitted with the frame');
assert(nested.frame.children[0].width < 400, 'nested child scales down with its frame');
assert(nested.frame.children[0].fontSize < 40, 'nested type scales down with its frame');

// ── Nested frame columns reflow (hand-drawn cards, not just templates) ──
const framed = fit([
  el({
    id: 'row', type: 'frame', x: 80, y: 0, width: 1280, height: 360,
    children: [
      { id: 'left',  type: 'rect', x: 40,  y: 40, width: 560, height: 280 },
      { id: 'right', type: 'rect', x: 680, y: 40, width: 560, height: 280 },
    ],
  }),
], 390);
const kids = framed.map.row && framed.map.row.children;
assert(kids && kids.length === 2, 'frame children are reflowed into the parent patch');
assert(kids[0].width > 200 && kids[1].width > 200, 'reflowed children keep a usable width');
assert(kids[0].x + kids[0].width <= 390 || kids[0].width <= framed.map.row.width,
  'nested children stay inside the reflowed frame');
assert(
  kids[0].y + kids[0].height <= kids[1].y + 1 || kids[1].y + kids[1].height <= kids[0].y + 1,
  'side-by-side frame children stack on mobile instead of staying a squeezed row'
);

// ── Hidden and off-canvas elements ──────────────────────────────────
const hidden = fit([
  el({ id: 'shown',  x: 0, y: 0, width: 1440, height: 200 }),
  el({ id: 'gone',   x: 0, y: 300, width: 400, height: 100, visible: false }),
], 390).map;
assert(hidden.shown && !hidden.gone, 'hidden elements are left alone');

const stray = fit([
  el({ id: 'main',  x: 80,   y: 0, width: 1280, height: 300 }),
  el({ id: 'stray', x: 4000, y: 0, width: 200,  height: 100 }),
], 390).map;
assert(stray.main.width > 300, 'one element parked far off-canvas does not shrink the page');

// ── Font scale helper ───────────────────────────────────────────────
assert(AR.scaleFont(64, 0.27) < 64 && AR.scaleFont(64, 0.27) > 20, 'scaleFont dampens headings');
assert(AR.scaleFont(14, 0.27) === 14, 'scaleFont leaves small text untouched');
assert(AR.scaleFont(32, 1) === 32, 'scaleFont is a no-op at full scale');

// ── Determinism + ordering independence ─────────────────────────────
const list = [
  el({ id: 'x', x: 80,  y: 400, width: 380, height: 200 }),
  el({ id: 'y', x: 530, y: 400, width: 380, height: 200 }),
  el({ id: 'z', x: 0,   y: 0,   width: 1440, height: 320 }),
];
assert(JSON.stringify(fit(list, 390).map) === JSON.stringify(fit(list, 390).map), 'reflow is deterministic');
assert(fit(list, 390).map.z.y < fit(list, 390).map.x.y, 'rows flow in document order, top-down');

// ── Performance: a 500-element page solves fast enough for a render ──
const big = [];
for (let i = 0; i < 500; i++) {
  big.push(el({
    id: 'b' + i,
    x: 80 + (i % 3) * 450,
    y: Math.floor(i / 3) * 320,
    width: 380,
    height: 260,
    type: i % 4 === 0 ? 'text' : 'rect',
    text: i % 4 === 0 ? 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.' : '',
  }));
}
const t0 = Date.now();
const bigOut = fit(big, 390);
const ms = Date.now() - t0;
assert(Object.keys(bigOut.map).length === 500, '500-element page reflows completely');
assert(ms < 250, 'reflow of 500 elements stays under 250ms (took ' + ms + 'ms)');

// Controls must remain usable when a wide desktop form contracts.
const controls=fit([el({id:'email',type:'form-input',x:80,y:20,width:1100,height:48}),el({id:'password',type:'form-input',x:80,y:100,width:1100,height:48})],390);
assert(controls.map.email.height>=44 && controls.map.password.height>=44,'mobile inputs keep a 44px touch target');
assert(controls.map.password.y>=controls.map.email.y+controls.map.email.height,'control growth pushes the next row');
// AI section wrappers, page background, and nested content should retain reading order.
const sectionPage=[el({id:'bg',x:0,y:0,width:1440,height:1100}),el({id:'intro',type:'frame',x:0,y:0,width:1440,height:500,children:[el({id:'copy',type:'text',x:80,y:60,width:560,height:100,text:'A clear introduction to our work and our services.',fontSize:40}),el({id:'photo',type:'image',x:800,y:60,width:560,height:320})]}),el({id:'work',type:'frame',x:0,y:500,width:1440,height:600,children:[el({id:'heading',type:'text',x:80,y:40,width:1000,height:80,text:'Selected projects',fontSize:40})]})];
const original=JSON.stringify(sectionPage);
for(const width of [390,768]){
  const responsive=fit(sectionPage,width);
  assert(responsive.map.work.y>=responsive.map.intro.y+responsive.map.intro.height,'sections do not overlap at '+width);
  assert(responsive.map.intro.width<=width,'section stays within '+width+'px artboard');
  assert(responsive.map.intro.children[0].fontSize>=16,'nested text stays readable at '+width);
}
assert(JSON.stringify(sectionPage)===original,'responsive derivation preserves desktop geometry');

const wrapping=fit([el({id:'headline',type:'text',x:80,y:40,width:1000,height:100,text:'A long heading that must wrap to fit on a narrow phone',fontSize:48,textWrap:false})],390);
assert(wrapping.map.headline.textWrap===true,'auto-fit wrap behavior matches its text height measurement');
const manualDesktop=fit([el({id:'headline',type:'text',x:80,y:40,width:1000,height:100,text:'Desktop remains unchanged',fontSize:48,textWrap:false})],1440);
assert(!manualDesktop.map.headline,'desktop wrap setting is preserved');

// An AI image may be a page-level sibling placed inside a section's bounds.
// Its presence must not make that section's existing children scale rigidly.
const imagePage=[
  el({id:'hero-frame',type:'frame',x:0,y:0,width:1440,height:540,children:[el({id:'hero-copy',type:'text',x:80,y:80,width:560,height:160,text:'Empowering tomorrow with an education for everyone',fontSize:48})]}),
  el({id:'following',type:'frame',x:0,y:540,width:1440,height:320,children:[el({id:'following-copy',type:'text',x:80,y:40,width:560,height:120,text:'Discover our programmes and learning opportunities',fontSize:32})]}),
  el({id:'ai-photo',type:'image',x:800,y:80,width:560,height:360,src:'fixture.png'}),
];
const imageOriginal=JSON.stringify(imagePage);
for(const width of [390,768]) {
  const {map}=fit(imagePage,width),hero=map['hero-frame'],copy=hero.children[0],photo=map['ai-photo'];
  assert(copy.fontSize>=16,'sibling image preserves readable nested text at '+width);
  assert(photo.x>=hero.x+copy.x+copy.width-1 || photo.y>=hero.y+copy.y+copy.height,'sibling image does not overlap section copy at '+width);
  assert(photo.y+photo.height<=hero.y+hero.height+1,'section grows to contain sibling photograph at '+width);
  assert(map.following.y>=hero.y+hero.height,'following section clears expanded hero at '+width);
  assert(photo.x>=0&&photo.x+photo.width<=width+1,'photograph fits the artboard at '+width);
  assert(!map['hero-copy'],'nested text remains owned by its original parent');
}
assert(JSON.stringify(imagePage)===imageOriginal,'image reflow never mutates desktop or reparents layers');

console.log('\nAuto-responsive tests: ' + passed + ' passed, ' + failed + ' failed');
process.exit(failed > 0 ? 1 : 0);
