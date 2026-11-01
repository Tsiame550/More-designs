#!/usr/bin/env node
'use strict';
/** Replace remaining window.prompt in megstudio.js with await inspectPrompt / inspectCopy */
const fs = require('fs');
const path = require('path');
const p = path.join(__dirname, '../js/megstudio.js');
let src = fs.readFileSync(p, 'utf8');

// Protect fallbacks
src = src.replace(
  /return Promise\.resolve\(window\.prompt\(label, def != null \? def : ''\)\);/,
  'return Promise.resolve(__NATIVE_PROMPT__(label, def != null ? def : \'\'));'
);
src = src.replace(
  /window\.prompt\(label, value\);\n    return Promise\.resolve\(value\);/,
  '__NATIVE_PROMPT__(label, value);\n    return Promise.resolve(value);'
);

// Copy-style prompts
src = src.replace(/window\.prompt\('Hosted edition link',\s*copyUrl\);/g, "await inspectCopy('Hosted edition link', copyUrl);");
src = src.replace(/window\.prompt\('Share link',\s*url\);/g, "await inspectCopy('Share link', url);");

src = src.replace(/window\.prompt\(/g, 'await inspectPrompt(');

src = src.replace(/__NATIVE_PROMPT__/g, 'window.prompt');

// Make common callback handlers async when they now await
const asyncPatterns = [
  [/(\.addEventListener\('click',\s*)function(\s*\([^)]*\)\s*\{)/g, "$1async function$2"],
  [/(\.addEventListener\('change',\s*)function(\s*\([^)]*\)\s*\{)/g, "$1async function$2"],
  [/(\.addEventListener\('dblclick',\s*)function(\s*\([^)]*\)\s*\{)/g, "$1async function$2"],
];
// Only apply near await inspect — safer: mark functions containing await inspectPrompt as async via line scan

const lines = src.split('\n');
const out = [];
for (let i = 0; i < lines.length; i++) {
  out.push(lines[i]);
}
// Walk backwards from await inspectPrompt lines and flip nearest function ( to async function (
for (let i = 0; i < lines.length; i++) {
  if (!/await inspect(Prompt|Copy)\(/.test(lines[i])) continue;
  for (let j = i; j >= 0 && j > i - 40; j--) {
    const m = lines[j].match(/^(\s*)(async\s+)?function(\s*\()/);
    const m2 = lines[j].match(/^(\s*)([a-zA-Z_$][\w$]*)\s*:\s*(async\s+)?function(\s*\()/);
    const m3 = lines[j].match(/^(\s*)(.*\.addEventListener\([^,]+,\s*)(async\s+)?function(\s*\()/);
    if (m3) {
      if (!m3[3]) lines[j] = lines[j].replace(m3[2] + (m3[3] || '') + 'function', m3[2] + 'async function');
      break;
    }
    if (m2) {
      if (!m2[3]) lines[j] = lines[j].replace(/:\s*function\s*\(/, ': async function (');
      break;
    }
    if (m) {
      if (!m[2]) lines[j] = lines[j].replace(/function\s*\(/, 'async function (');
      break;
    }
  }
}
src = lines.join('\n');

fs.writeFileSync(p, src);
console.log('megstudio.js prompts migrated');
