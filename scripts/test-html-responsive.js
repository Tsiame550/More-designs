/**
 * test-html-responsive.js — Simple responsive overrides for live HTML.
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const code = fs.readFileSync(path.join(root, 'js/html-responsive.js'), 'utf8');

const state = {
  breakpoints: [
    { id: 'desktop', name: 'Desktop', width: 1440 },
    { id: 'tablet', name: 'Tablet', width: 768 },
    { id: 'mobile', name: 'Mobile', width: 390 },
  ],
  htmlResponsive: {},
};

const sandbox = {
  console,
  State: {
    /** Read k. Returns k from state. */ get(k) { return state[k]; },
    /** Set k and v. */ set(k, v) { state[k] = v; },
    /** Read active page. Returns an object containing id, htmlResponsive. */ getActivePage() { return { id: 'p1', htmlResponsive: state.htmlResponsive }; },
  },
  window: {},
};
sandbox.window = sandbox;
vm.runInNewContext(code + '\nthis.HtmlResponsive = HtmlResponsive;', sandbox);
const HR = sandbox.HtmlResponsive;

console.log('1) buildCss emits tablet + mobile media…');
const map = {
  tablet: { '7': { maxWidth: 320, flexDirection: 'column' } },
  mobile: { '7': { fontSize: 14 }, '12': { hide: true } },
};
const css = HR.buildCss(map);
assert.ok(css.includes('@media (max-width:768px)'));
assert.ok(css.includes('@media (max-width:390px)'));
assert.ok(css.includes('[data-sv-edit="7"]'));
assert.ok(css.includes('max-width:320px'));
assert.ok(css.includes('flex-direction:column'));
assert.ok(css.includes('[data-sv-edit="12"]'));
assert.ok(css.includes('display:none !important'));
console.log('   OK');

console.log('2) injectIntoHtml places style in head…');
const html = '<!DOCTYPE html><html><head><title>t</title></head><body><h1 data-sv-edit="7">Hi</h1></body></html>';
const out = HR.injectIntoHtml(html, map);
assert.ok(out.includes('id="more-html-responsive"'));
assert.ok(out.indexOf('more-html-responsive') < out.indexOf('</head>'));
assert.ok(!HR.stripInjected(out).includes('more-html-responsive'));
console.log('   OK');

console.log('3) setOverride / clear via State…');
HR.setOverride('7', 'mobile', { hide: true, fontSize: 12 });
assert.strictEqual(state.htmlResponsive.mobile['7'].hide, true);
assert.strictEqual(state.htmlResponsive.mobile['7'].fontSize, 12);
HR.clearOverride('7', 'mobile');
assert.ok(!state.htmlResponsive.mobile || !state.htmlResponsive.mobile['7']);
console.log('   OK');

console.log('4) desktop ignored…');
HR.setOverride('7', 'desktop', { hide: true });
assert.ok(!state.htmlResponsive.desktop);
console.log('   OK');

console.log('test-html-responsive: ok');
