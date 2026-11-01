#!/usr/bin/env node
'use strict';
/**
 * Codemod: await MegStudio prompts + async tool.run handlers that need them.
 * Skips megstudio.js (handled manually).
 */
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '../js');
const files = fs.readdirSync(dir).filter(function (f) {
  return /^megstudio.*\.js$/.test(f)
    && f !== 'megstudio-inspect.js'
    && f !== 'megstudio.js';
});

function addHelper(src) {
  if (src.indexOf('function megInspectPrompt') >= 0) return src;
  return src.replace(
    /(function\s*\([^)]*\)\s*\{\s*'use strict';\s*)/,
    '$1\n  function megInspectPrompt(label, def, opts) {\n' +
      '    if (typeof global !== \'undefined\' && global.MegstudioInspect && global.MegstudioInspect.prompt) {\n' +
      '      return global.MegstudioInspect.prompt(label, def, opts);\n' +
      '    }\n' +
      '    if (typeof window !== \'undefined\' && window.MegstudioInspect && window.MegstudioInspect.prompt) {\n' +
      '      return window.MegstudioInspect.prompt(label, def, opts);\n' +
      '    }\n' +
      '    const p = (typeof global !== \'undefined\' && global.prompt) || (typeof window !== \'undefined\' && window.prompt);\n' +
      '    return Promise.resolve(p ? p(label, def != null ? def : \'\') : null);\n' +
      '  }\n'
  );
}

function transform(src) {
  let out = src;
  let touchedGlobal = false;

  out = out.replace(/(^|[^\w$.])ctx\.prompt\s*\(/gm, function (m, pre) {
    if (/await\s*$/.test(pre)) return m;
    return pre + 'await ctx.prompt(';
  });
  out = out.replace(/(^|[^\w$.])handlers\.prompt\s*\(/gm, function (m, pre) {
    if (/await\s*$/.test(pre)) return m;
    return pre + 'await handlers.prompt(';
  });
  out = out.replace(/(^|[^\w$.])global\.prompt\s*\(/gm, function (m, pre) {
    if (/await\s*$/.test(pre)) return m;
    touchedGlobal = true;
    return pre + 'await megInspectPrompt(';
  });

  if (touchedGlobal) out = addHelper(out);

  // Async-ify every run: function — then revert those without await
  out = out.replace(/(\brun:\s*)function(\s*\([^)]*\)\s*\{)/g, '$1async function$2');
  out = out.replace(/run:\s*async function\s*(\([^)]*\))\s*\{([\s\S]*?)\n( {4}\},)/g, function (m, args, body, closer) {
    if (/\bawait\s+/.test(body)) return 'run: async function ' + args + ' {' + body + '\n' + closer;
    return 'run: function ' + args + ' {' + body + '\n' + closer;
  });

  return out;
}

let n = 0;
files.forEach(function (f) {
  const p = path.join(dir, f);
  const src = fs.readFileSync(p, 'utf8');
  const out = transform(src);
  if (out !== src) {
    fs.writeFileSync(p, out);
    n++;
    console.log('updated', f);
  } else {
    console.log('skip', f);
  }
});
console.log('done,', n, 'files');
