#!/usr/bin/env node
'use strict';

/**
 * Codebridge editor contracts: diagnostics engine + light-theme chrome.
 *
 * Run: node scripts/test-codebridge.js
 *      npm run test:codebridge
 */

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const CodeLint = require(path.join(root, 'js', 'code-lint.js'));
const CodeEditor = require(path.join(root, 'js', 'code-editor.js'));

let passed = 0;
let failed = 0;

/** Compute ok. */
function ok(label, cond) {
  if (cond) {
    passed++;
    console.log('  OK  ' + label);
  } else {
    failed++;
    console.error(' FAIL ' + label);
  }
}

/** Check whether . Returns whether the condition matches. */
function has(diags, rule, line) {
  return diags.some(/** Complete diags.some. */ function (d) { return d.rule === rule && (line == null || d.line === line); });
}

/** Compute describe. Returns the result of diags.map.join. */
function describe(diags) {
  return diags.map(/** Complete diags.map. */ function (d) { return d.rule + '@' + d.line; }).join(', ');
}

console.log('Codebridge — diagnostics engine\n');

// ── JavaScript ────────────────────────────────────────────────────────────────
{
  const src = [
    'function greet(name) {',
    '  if (name = "x") {',
    '    return "hi"',
    '  }',
    '}',
    'var legacy = 1;',
    'if (legacy == 1) greet();',
    'document.getElementByID("app");',
  ].join('\n');
  const d = CodeLint.js(src);
  ok('js: assignment in condition on line 2', has(d, 'js/cond-assign', 2));
  ok('js: flags var', has(d, 'js/no-var', 6));
  ok('js: flags == comparison', has(d, 'js/eqeqeq', 7));
  ok('js: catches getElementByID typo', has(d, 'js/api-typo', 8));
  ok('js: clean structure reports no bracket errors', !has(d, 'js/unclosed-bracket'));
}
{
  const d = CodeLint.js('function a() {\n  const x = 1;\n');
  ok('js: unclosed brace points at the opening line', has(d, 'js/unclosed-bracket', 1));
}
{
  const d = CodeLint.js('const s = "oops;\nconst t = 2;');
  ok('js: unterminated string on line 1', has(d, 'js/unterminated-string', 1));
}
{
  const d = CodeLint.js('function f(a) {\n  return a);\n}');
  ok('js: unexpected closing paren', has(d, 'js/unmatched-bracket') || has(d, 'js/mismatched-bracket'));
}
{
  const d = CodeLint.js('const re = /a\\/b[/]c/g;\nconst n = 4 / 2;\nconst u = "a";');
  ok('js: regex literals do not confuse the scanner', d.filter(/** Check x.severity against error. */ function (x) { return x.severity === 'error'; }).length === 0);
}
{
  const d = CodeLint.js('const t = `a ${ {x: 1}.x } b`;\nlet ok = 1;');
  ok('js: template literals with nested braces parse clean', d.filter(/** Check x.severity against error. */ function (x) { return x.severity === 'error'; }).length === 0);
}
{
  const d = CodeLint.js('// a === b is fine in a comment\nconst url = "http://x?a==b";\nlet z = 1;');
  ok('js: comments and strings are excluded from rules', d.length === 0, describe(d));
}

// ── CSS ───────────────────────────────────────────────────────────────────────
{
  const src = [
    '.card {',
    '  colour: red;',
    '  width: 10;',
    '  background: #ff;',
    '  color red;',
    '}',
    '.orphan {',
  ].join('\n');
  const d = CodeLint.css(src);
  ok('css: unknown property with suggestion', has(d, 'css/unknown-property', 2) &&
    /did you mean "color"/.test(d.find(/** Check x.rule against css/unknown-property. */ function (x) { return x.rule === 'css/unknown-property'; }).message));
  ok('css: missing unit', has(d, 'css/missing-unit', 3));
  ok('css: invalid hex', has(d, 'css/bad-hex', 4));
  ok('css: missing colon', has(d, 'css/missing-colon', 5));
  ok('css: unclosed brace points at opener', has(d, 'css/unclosed-brace', 7));
}
{
  const d = CodeLint.css('.a { color: red; }\n}\n');
  ok('css: stray closing brace', has(d, 'css/unmatched-brace', 2));
}
{
  const src = [
    ':root { --brand: #7B1FA2; }',
    '@media (max-width: 600px) { .a { display: none; } }',
    '@keyframes spin { from { transform: rotate(0); } to { transform: rotate(360deg); } }',
    '.b { background: url(a.png) no-repeat; -webkit-box-shadow: 0 0 2px #000; }',
    '.c { margin: 0; padding: 0 auto; grid-template-columns: repeat(2, 1fr); }',
  ].join('\n');
  const d = CodeLint.css(src);
  ok('css: real-world stylesheet is clean', d.length === 0, describe(d));
}
{
  const d = CodeLint.css('/* unterminated\n.a { color: red; }');
  ok('css: unterminated comment', has(d, 'css/unterminated-comment', 1));
}

// ── HTML ──────────────────────────────────────────────────────────────────────
{
  const src = [
    '<div id="app">',
    '  <img src="a.png">',
    '  <p>Hello</p>',
    '</div>',
    '<section id="app"></section>',
  ].join('\n');
  const d = CodeLint.html(src);
  ok('html: img without alt', has(d, 'html/img-alt', 2));
  ok('html: duplicate id', has(d, 'html/duplicate-id', 5));
  ok('html: void tags need no closing tag', !has(d, 'html/unclosed-element'));
}
{
  const d = CodeLint.html('<div>\n  <span>text\n</div>');
  ok('html: mismatched close reports the unclosed element', has(d, 'html/mismatched-close', 2));
}
{
  const d = CodeLint.html('<ul>\n  <li>one\n  <li>two\n</ul>');
  ok('html: implicit <li> close is not an error', d.filter(/** Check x.severity against error. */ function (x) { return x.severity === 'error'; }).length === 0);
}
{
  const d = CodeLint.html('<p>a</p>\n</div>');
  ok('html: stray closing tag', has(d, 'html/stray-close', 2));
}
{
  const d = CodeLint.html('<div>\n<style>\n.a { colour: red; }\n</style>\n</div>');
  ok('html: inline <style> is linted with the right line number', has(d, 'css/unknown-property', 3), describe(d));
}
{
  const d = CodeLint.html('<div>\n<script>\nvar x = 1;\n</script>\n</div>');
  ok('html: inline <script> is linted with the right line number', has(d, 'js/no-var', 3), describe(d));
}
{
  const d = CodeLint.html('<blockquote cite="x" cite="y">hi</blockquote>');
  ok('html: duplicate attribute', has(d, 'html/duplicate-attribute', 1));
}
{
  const d = CodeLint.html('<centre>x</centre>');
  ok('html: unknown element', has(d, 'html/unknown-element', 1));
}
{
  const src = [
    '<!DOCTYPE html>',
    '<main class="wrap">',
    '  <h1>Title</h1>',
    '  <img src="a.png" alt="A">',
    '  <svg viewBox="0 0 10 10"><path d="M0 0h10" /></svg>',
    '  <my-widget></my-widget>',
    '  <!-- comment -->',
    '</main>',
  ].join('\n');
  const d = CodeLint.html(src);
  ok('html: well-formed markup is clean', d.length === 0, describe(d));
}

// ── Built-in templates ────────────────────────────────────────────────────────
console.log('\nCodebridge — starter templates\n');

const TEMPLATES = require(path.join(root, 'js', 'codebridge-templates.js'));
ok('twelve templates ship with the editor', TEMPLATES.length >= 12);

TEMPLATES.forEach(/** Apply concat.concat.concat and concat.concat to this entry. */ function (tpl) {
  const found = []
    .concat(CodeLint.html(tpl.html || ''))
    .concat(CodeLint.css(tpl.css || ''))
    .concat(tpl.settings && tpl.settings.jsMode === 'jsx' ? [] : CodeLint.js(tpl.js || ''))
    .filter(/** Exclude d.severity against info. */ function (d) { return d.severity !== 'info'; });
  ok('template "' + tpl.name + '" is diagnostics-clean', found.length === 0,
    found.map(/** Complete found.map. */ function (d) { return d.source + ':' + d.line + ' ' + d.message; }).join(' | '));
  if (found.length) console.error('        ' + found.map(/** Complete found.map. */ function (d) { return d.source + ':' + d.line + ' ' + d.message; }).join('\n        '));
});

// ── CSS highlighter must finish on an unfinished declaration ─────────────────
console.log('\nCodebridge — CSS highlight\n');

/** Compute highlight finishes. */
function highlightFinishes(src) {
  const started = Date.now();
  const tokens = CodeEditor.tokenize('css', src);
  return Date.now() - started < 500 && tokens.length > 0 && tokens.length < 500;
}

[
  'body {\n  background-color:\n}\n',
  'body {\n  background-color:red\n}\n',
  'body {\r\n  background-color:\r\n}\r\n',
  'body {\n  background-color:red;\n}\n',
].forEach(/** Apply ok and highlightFinishes to this entry. */ function (src) {
  ok('css highlight finishes for ' + JSON.stringify(src), highlightFinishes(src));
});
{
  const tokens = CodeEditor.tokenize('css', 'body {\n  background-color: red;\n}\n');
  const flat = tokens.map(/** Select t. */ function (t) { return t[1]; }).join('');
  ok('finished declaration still highlights the value', flat.indexOf('red') >= 0 && flat.indexOf(':') >= 0);
}

// ── Chrome / theme contracts ──────────────────────────────────────────────────
console.log('\nCodebridge — editor chrome\n');

const html = fs.readFileSync(path.join(root, 'codebridge.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css', 'codebridge.css'), 'utf8');
const app = fs.readFileSync(path.join(root, 'js', 'codebridge.js'), 'utf8');
const editor = fs.readFileSync(path.join(root, 'js', 'code-editor.js'), 'utf8');

ok('theme is light (no dark page background)', /--cb-bg:\s*#f/i.test(css) && !/body\{[^}]*background:#0f172a/.test(css));
ok('editor scripts are wired', html.indexOf('/js/code-editor.js') >= 0 && html.indexOf('/js/code-lint.js') >= 0);
ok('problems panel exists', html.indexOf('id="problems-list"') >= 0 && html.indexOf('id="tab-problems"') >= 0);
ok('console panel exists', html.indexOf('id="console-list"') >= 0 && html.indexOf('id="tab-console"') >= 0);
ok('editor tabs cover html/css/js + head + libraries', ['data-lang="html"', 'data-lang="css"', 'data-lang="js"',
  'data-lang="head"'].every(/** Check html.index of against 0. */ function (sel) { return html.indexOf(sel) >= 0; }));
ok('preview device widths present', html.indexOf('data-width="390"') >= 0 && html.indexOf('data-width="768"') >= 0);
ok('preview sandbox has no allow-same-origin (snippets cannot read the session)',
  /id="preview-frame"[^>]*sandbox="[^"]*"/.test(html) &&
  html.match(/id="preview-frame"[^>]*sandbox="([^"]*)"/)[1].indexOf('allow-same-origin') < 0);
ok('preview bridge forwards console + errors', app.indexOf('cb-console') >= 0 &&
  app.indexOf('addEventListener("error"') >= 0 && app.indexOf('unhandledrejection') >= 0);
ok('runtime error lines are mapped back to the JS pane', app.indexOf('JS_LINE_OFFSET') >= 0);
ok('editor supports go-to-line for problem clicks', /revealLine/.test(editor) && /revealLine/.test(app));
ok('editor keeps native undo via insertText', editor.indexOf("insertText") >= 0);
ok('editor has autocomplete', editor.indexOf('cb-suggest') >= 0);
ok('editor has find and replace', /replaceAll/.test(editor) && html.indexOf('id="find-input"') >= 0);
ok('export offers a zip of separate files', app.indexOf('index.html') >= 0 && /crc32|zip/i.test(app));
ok('templates are a real gallery, not a prompt()', app.indexOf('prompt(') < 0 && html.indexOf('id="template-modal"') >= 0);

// ── Zip export ────────────────────────────────────────────────────────────────
// The exporter is hand-rolled (store-only), so prove a real unzipper can read it.
(/** Compute zip export. */ async function zipExport() {
  console.log('\nCodebridge — zip export\n');
  const AdmZip = require('adm-zip');
  const start = app.indexOf('const CRC_TABLE');
  const end = app.indexOf('function doExport(');
  const source = app.slice(start, end);
  // eslint-disable-next-line no-new-func
  const zipBlob = new Function(source + '; return zipBlob;')();

  const files = [
    { name: 'index.html', text: '<!DOCTYPE html>\n<html lang="en"><body><h1>Ünïcode ✓</h1></body></html>\n' },
    { name: 'style.css', text: 'body{color:#7B1FA2}\n' },
    { name: 'script.js', text: 'console.log("ok");\n' },
  ];
  const buffer = Buffer.from(await zipBlob(files).arrayBuffer());
  const zip = new AdmZip(buffer);
  const entries = zip.getEntries().map(/** Select e.entry name. */ function (e) { return e.entryName; });

  ok('zip contains index.html, style.css and script.js',
    entries.join(',') === 'index.html,style.css,script.js', entries.join(','));
  ok('zip entries decode back to the original text',
    files.every(/** Match zip.read as text to f.text. */ function (f) { return zip.readAsText(f.name) === f.text; }));

  console.log('\n' + passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
})();
