#!/usr/bin/env node
'use strict';

/**
 * AI router provider selection and Gemini message mapping.
 * No network calls.
 */
const assert = require('assert');
const router = require('../src/lib/aiRouter');

const saved = {
  AI_ENABLE_GROQ: process.env.AI_ENABLE_GROQ,
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  GROQ_API_KEY: process.env.GROQ_API_KEY,
  CLOUDFLARE_ACCOUNT_ID: process.env.CLOUDFLARE_ACCOUNT_ID,
  CLOUDFLARE_API_TOKEN: process.env.CLOUDFLARE_API_TOKEN,
};

/** Set env. */
function setEnv(map) {
  Object.keys(map).forEach(/** Update process.env.key from Object.keys. */ function (key) {
    if (map[key] == null) delete process.env[key];
    else process.env[key] = map[key];
  });
}

/** Restore the supplied value. */
function restore() {
  setEnv(saved);
}

let failed = 0;

/** Test name and fn. */
function test(name, fn) {
  try {
    fn();
    console.log('  ✓', name);
  } catch (err) {
    failed++;
    console.error('  ✗', name, err.message);
  }
}

console.log('\nAI router:\n');

test('Gemini mapping keeps system + image parts', /** Verify Gemini mapping keeps system + image parts. */ function () {
  const mapped = router.mapGemini('You are a designer.', [{
    role: 'user',
    content: [
      { type: 'text', text: 'Rebuild this' },
      { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'abc' } },
    ],
  }]);
  assert.strictEqual(mapped.sawImage, true);
  assert.ok(mapped.body.system_instruction);
  assert.strictEqual(mapped.body.contents[0].role, 'user');
  assert.strictEqual(mapped.body.contents[0].parts[1].inline_data.data, 'abc');
});

test('textFromGemini reads candidates', /** Verify textFromGemini reads candidates. */ function () {
  assert.strictEqual(router.textFromGemini({
    candidates: [{ content: { parts: [{ text: 'hello' }] } }],
  }), 'hello');
});

test('provider chain defaults to Gemini then Cloudflare despite existing Groq key', /** Verify provider chain defaults to Gemini then Cloudflare despite existing Groq key. */ function () {
  setEnv({
    AI_ENABLE_GROQ: '0',
    GEMINI_API_KEY: 'g',
    GROQ_API_KEY: 'r',
    CLOUDFLARE_ACCOUNT_ID: 'a',
    CLOUDFLARE_API_TOKEN: 't',
  });
  // Re-require would cache — use exported helpers that read env live.
  delete require.cache[require.resolve('../src/lib/aiRouter')];
  delete require.cache[require.resolve('../src/lib/cloudflareAi')];
  const fresh = require('../src/lib/aiRouter');
  assert.deepStrictEqual(fresh.providerChain(false), ['gemini', 'cloudflare']);
  assert.deepStrictEqual(fresh.providerChain(true), ['gemini', 'cloudflare']);
  assert.strictEqual(fresh.activeProvider(), 'gemini');
  restore();
  delete require.cache[require.resolve('../src/lib/aiRouter')];
  delete require.cache[require.resolve('../src/lib/cloudflareAi')];
});

test('missing Gemini uses Cloudflare and ignores disabled Groq', /** Verify missing Gemini uses Cloudflare and ignores disabled Groq. */ function () {
  setEnv({
    AI_ENABLE_GROQ: '0',
    GEMINI_API_KEY: '',
    GROQ_API_KEY: 'r',
    CLOUDFLARE_ACCOUNT_ID: 'a',
    CLOUDFLARE_API_TOKEN: 't',
  });
  delete require.cache[require.resolve('../src/lib/aiRouter')];
  delete require.cache[require.resolve('../src/lib/cloudflareAi')];
  const fresh = require('../src/lib/aiRouter');
  assert.deepStrictEqual(fresh.providerChain(false), ['cloudflare']);
  assert.strictEqual(fresh.activeProvider(), 'cloudflare');
  restore();
  delete require.cache[require.resolve('../src/lib/aiRouter')];
  delete require.cache[require.resolve('../src/lib/cloudflareAi')];
});

restore();

if (failed) {
  console.error('\n' + failed + ' failed\n');
  process.exit(1);
}
console.log('\nai router checks passed\n');
