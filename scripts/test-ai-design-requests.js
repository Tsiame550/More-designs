#!/usr/bin/env node
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

// Expose request helpers only inside this isolated test context.
const source = fs.readFileSync(path.join(__dirname, '../js/ai-design.js'), 'utf8')
  .replace('  const PAGE_EXAMPLE =',
    '  globalThis.requestHelpers = { ask: ask, aiReason: aiReason };\n  const PAGE_EXAMPLE =');

async function main() {
  let calls = 0;
  const sandbox = {
    console,
    AbortSignal,
    localStorage: { getItem: () => null },
    fetch: async () => {
      calls++;
      if (calls === 1) return {
        ok: false,
        status: 429,
        json: async () => ({ error: 'Gemini rate limit. Retry shortly.', code: 'AI_QUOTA' }),
      };
      return { ok: true, json: async () => ({ text: 'Recovered design' }) };
    },
  };
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox);
  const { ask, aiReason } = sandbox.requestHelpers;
  await assert.rejects(ask('Design assistant', 'Create a page'), err => {
    assert.strictEqual(err.status, 429);
    assert.strictEqual(err.code, 'AI_QUOTA');
    assert.strictEqual(aiReason(err), 'Gemini rate limit. Retry shortly.');
    return true;
  });
  assert.strictEqual(await ask('Design assistant', 'Try again'), 'Recovered design');
  assert.strictEqual(calls, 2, 'retry reaches the server after a quota error');
  assert.strictEqual(aiReason({ code: 'AI_QUOTA' }), 'the AI provider quota was reached');
  console.log('AI design request checks passed');
}

main().catch(err => { console.error(err); process.exitCode = 1; });
