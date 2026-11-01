#!/usr/bin/env node
'use strict';

/**
 * Lock MegStudio meg-clean chrome contracts (HTML / CSS / workspace).
 * Prevents regressions that re-bury Publish, Spread, align, or fatten PRIMARY_ACTIONS.
 *
 * Run: node scripts/test-megstudio-chrome.js
 *      npm run test:megstudio-chrome
 */

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const htmlPath = path.join(root, 'megstudio.html');
const cssPath = path.join(root, 'css', 'megstudio.css');
const workspacePath = path.join(root, 'js', 'megstudio-workspace.js');
const menubarPath = path.join(root, 'js', 'megstudio-menubar.js');
const todoPath = path.join(root, 'docs', 'MEGSTUDIO_TODO.md');

let passed = 0;
let failed = 0;

function ok(label, cond) {
  if (cond) {
    passed++;
    console.log('  OK  ' + label);
  } else {
    failed++;
    console.error(' FAIL ' + label);
  }
}

function loadScript(filePath, globalName) {
  const src = fs.readFileSync(filePath, 'utf8');
  const wrapped = src.replace(/}\)\(typeof window[^)]+\);?\s*$/, '})(globalThis);');
  globalThis[globalName] = undefined;
  // eslint-disable-next-line no-eval
  eval(wrapped);
  return globalThis[globalName];
}

function between(hay, startMarker, endMarker) {
  const i = hay.indexOf(startMarker);
  if (i < 0) return '';
  const j = endMarker ? hay.indexOf(endMarker, i + startMarker.length) : hay.length;
  return j < 0 ? hay.slice(i) : hay.slice(i, j);
}

console.log('MegStudio meg-clean chrome lock\n');

const html = fs.readFileSync(htmlPath, 'utf8');
const css = fs.readFileSync(cssPath, 'utf8');

ok('html has meg-clean root class', /<html[^>]*\bclass="[^"]*\bmeg-clean\b/.test(html));
ok('Publish primary ship CTA present', html.indexOf('id="btn-publish"') >= 0 && html.indexOf('ship-primary') >= 0);
ok('Advanced export is caret under ship-wrap', html.indexOf('id="btn-export"') >= 0 && html.indexOf('ship-wrap') >= 0);
ok('workflow-bar hosts PRIMARY_ACTIONS', html.indexOf('id="workflow-bar"') >= 0);
ok('align bar starts hidden', /id="subbar-align"[^>]*\bhidden\b/.test(html));
ok('masters strip in pages panel', html.indexOf('id="masters-strip"') >= 0);
ok('Page setup menu present', html.indexOf('data-menu="page-setup"') >= 0);
ok('moreSpine + brand scripts loaded', html.indexOf('more-spine.js') >= 0 && html.indexOf('megstudio-brand.js') >= 0);
ok('inspect helper loaded', html.indexOf('megstudio-inspect.js') >= 0);

const flyout = between(html, 'id="view-flyout"', 'id="btn-zoom-out"');
ok('Guides flyout exists', html.indexOf('id="view-flyout"') >= 0 && html.indexOf('id="btn-view-more"') >= 0);
ok('Spread is not buried inside Guides flyout', flyout.indexOf('btn-toggle-spread') < 0);
const spreadIdx = html.indexOf('id="btn-toggle-spread"');
const flyoutIdx = html.indexOf('id="view-flyout"');
ok('Spread is a first-class subbar control before Guides', spreadIdx >= 0 && flyoutIdx > spreadIdx);

const fileMenu = between(html, 'data-panel="file"', 'data-panel="edit"');
ok('File menu lists Publish desk before Advanced PDFs', fileMenu.indexOf('open-publish-desk') < fileMenu.indexOf('menu-label">Advanced'));
ok('File Advanced holds PDF exports', fileMenu.indexOf('export-pdf') >= 0 && fileMenu.indexOf('server-pdf') >= 0);

ok('meg-clean hides align until needed', css.indexOf('html.meg-clean .subbar-align[hidden]') >= 0);
ok('meg-clean styles Guides flyout', css.indexOf('html.meg-clean .view-flyout') >= 0);
ok('chrome overflow stays visible for menus', /\.app-chrome\{[^}]*overflow:\s*visible/.test(css.replace(/\s+/g, ' ')));
ok('portaled menus use high z-index', css.indexOf('z-index:10050') >= 0);

const MegstudioWorkspace = loadScript(workspacePath, 'MegstudioWorkspace');
ok('workspace module loads', !!MegstudioWorkspace);

const actions = MegstudioWorkspace.PRIMARY_ACTIONS || [];
ok('PRIMARY_ACTIONS length is 3', actions.length === 3);
ok('PRIMARY_ACTIONS labels locked', actions.map(function (a) { return a.label; }).join(',') === 'Insert,Styles,Issue');
ok('workflow bar has no Publish CTA', actions.every(function (a) { return a.action !== 'open-publish-desk'; }));
ok('chrome is the only Publish to Readly button', (html.match(/Publish to Readly/g) || []).length === 1);
ok('overlay CSS exists for publish desk', css.indexOf('.meg-mag-overlay') >= 0 && css.indexOf('z-index:20000') >= 0);

const modes = MegstudioWorkspace.MODES || {};
ok('three publication modes', !!modes.magazine && !!modes.newspaper && !!modes.newsletter);
ok('newsletter mode hides print categories', (modes.newsletter.categories || []).indexOf('Print') < 0);
ok('newsletter hides print tools', (modes.newsletter.hideToolIds || []).indexOf('print-booklet') >= 0);
ok('magazine keeps Magazine category', (modes.magazine.categories || []).indexOf('Magazine') >= 0);
ok('newspaper keeps Newspaper category', (modes.newspaper.categories || []).indexOf('Newspaper') >= 0);

const fakePrintTool = { id: 'print-booklet', category: 'Print', label: 'Booklet' };
const letterDoc = { publicationMode: 'newsletter' };
const magDoc = { publicationMode: 'magazine' };
ok('toolVisible hides print booklet in newsletter', !MegstudioWorkspace.toolVisible(fakePrintTool, letterDoc));
ok('toolVisible allows print booklet in magazine', MegstudioWorkspace.toolVisible(fakePrintTool, magDoc));

const MegstudioMenubar = loadScript(menubarPath, 'MegstudioMenubar');
ok('menubar module loads', !!MegstudioMenubar && typeof MegstudioMenubar.filterGroups === 'function');
const letterGroups = MegstudioMenubar.filterGroups({ publicationMode: 'newsletter' });
const letterCats = [];
letterGroups.forEach(function (g) {
  (g.sections || []).forEach(function (s) { letterCats.push(s.category); });
});
ok('menubar newsletter hides Print', letterCats.indexOf('Print') < 0);
ok('menubar newsletter keeps Publish', letterCats.indexOf('Publish') >= 0);

ok('MegStudio TODO doc exists', fs.existsSync(todoPath));
if (fs.existsSync(todoPath)) {
  const todo = fs.readFileSync(todoPath, 'utf8');
  ok('TODO doc names meg-clean contract', /meg-clean/i.test(todo));
  ok('TODO doc lists success check', /Success check/i.test(todo));
  ok('TODO doc points at chrome tests', /test-megstudio-chrome/i.test(todo) || /test:megstudio-chrome/i.test(todo));
}

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
