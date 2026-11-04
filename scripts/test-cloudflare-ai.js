#!/usr/bin/env node
'use strict';

/**
 * Cloudflare provider selection and client message mapping.
 * No network calls.
 */
const assert = require('assert');
const cf = require('../src/lib/cloudflareAi');

const saved = {
  CLOUDFLARE_ACCOUNT_ID: process.env.CLOUDFLARE_ACCOUNT_ID,
  CLOUDFLARE_API_TOKEN: process.env.CLOUDFLARE_API_TOKEN,
};

/** Restore the supplied value. */
function restore() {
  Object.keys(saved).forEach(/** Update process.env.key from Object.keys. */ function (key) {
    if (saved[key] == null) delete process.env[key];
    else process.env[key] = saved[key];
  });
}

let failed = 0;

const pending = [];

/** Test name and fn. */
function test(name, fn) {
  try {
    const result = fn();
    if (result && typeof result.then === 'function') {
      pending.push(result.then(/** Continue the test workflow after completion. */ function () {
        console.log('  ✓', name);
      }).catch(/** Handle a rejected test operation. */ function (err) {
        failed++;
        console.error('  ✗', name, err.message);
      }));
      return;
    }
    console.log('  ✓', name);
  } catch (err) {
    failed++;
    console.error('  ✗', name, err.message);
  }
}

console.log('\nCloudflare AI adapter:\n');

test('image parts become data URLs', /** Verify image parts become data URLs. */ function () {
  const mapped = cf.mapMessages('Read the page.', [{
    role: 'user',
    content: [
      { type: 'text', text: 'What is this?' },
      { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'abc' } },
    ],
  }]);
  assert.strictEqual(mapped.sawImage, true);
  assert.strictEqual(mapped.messages[0].role, 'system');
  assert.strictEqual(mapped.messages[0].content, 'Read the page.');
  const image = mapped.messages[1].content[1];
  assert.strictEqual(image.type, 'image_url');
  assert.strictEqual(image.image_url.url, 'data:image/png;base64,abc');
});

test('plain text stays a string', /** Verify plain text stays a string. */ function () {
  const mapped = cf.mapMessages('', [{ role: 'user', content: 'Rewrite this.' }]);
  assert.strictEqual(mapped.sawImage, false);
  assert.strictEqual(mapped.messages.length, 1);
  assert.strictEqual(mapped.messages[0].content, 'Rewrite this.');
});

test('textFromResult reads response and chat choices', /** Verify textFromResult reads response and chat choices. */ function () {
  assert.strictEqual(cf.textFromResult({ response: 'hello' }), 'hello');
  assert.strictEqual(cf.textFromResult({ choices: [{ message: { content: 'there' } }] }), 'there');
});

test('the vision license prompt is recognized', /** Verify the vision license prompt is recognized. */ function () {
  assert.strictEqual(cf.needsModelAgreement("AiError: Model Agreement: Prior to using this model, you must submit the prompt 'agree'."), true);
  assert.strictEqual(cf.needsModelAgreement('Cloudflare AI error 502'), false);
});

test('a vision call accepts the license, then reads the image', /** Verify a vision call accepts the license, then reads the image. */ async function () {
  cf.resetAgreement();
  const bodies = [];
  const original = global.fetch;
  global.fetch = /** Compute global.fetch. Returns an object containing ok, status, json. */ async function (_url, opts) {
    const body = JSON.parse(opts.body);
    bodies.push(body);
    if (body.prompt === 'agree') {
      return { ok: true, status: 200, json: /** Compute json. Returns an object containing success, result. */ async function () { return { success: true, result: { response: 'agreed' } }; } };
    }
    return { ok: true, status: 200, json: /** Compute json. Returns an object containing success, result. */ async function () { return { success: true, result: { response: '{"elements":[]}' } }; } };
  };
  try {
    const out = await cf.complete({
      system: 'Read it.',
      max_tokens: 9000,
      messages: [{
        role: 'user',
        content: [
          { type: 'text', text: 'Recreate this screenshot.' },
          { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: 'abc' } },
        ],
      }],
    });
    assert.strictEqual(bodies[0].prompt, 'agree');
    assert.ok(Array.isArray(bodies[1].messages));
    assert.strictEqual(bodies[1].max_tokens, 8192);
    assert.strictEqual(out.text, '{"elements":[]}');
    assert.strictEqual(out.model, cf.VISION_MODEL);
  } finally {
    global.fetch = original;
    cf.resetAgreement();
  }
});

test('Cloudflare is the only provider when the account token is set', /** Verify Cloudflare is the only provider when the account token is set. */ function () {
  process.env.CLOUDFLARE_ACCOUNT_ID = 'acct';
  process.env.CLOUDFLARE_API_TOKEN = 'tok';
  assert.strictEqual(cf.activeProvider(), 'cloudflare');
});

test('a missing Cloudflare token leaves AI off', /** Verify a missing Cloudflare token leaves AI off. */ function () {
  delete process.env.CLOUDFLARE_ACCOUNT_ID;
  delete process.env.CLOUDFLARE_API_TOKEN;
  assert.strictEqual(cf.activeProvider(), '');
});

restore();

Promise.all(pending).then(/** Continue the test cloudflare ai workflow after completion. */ function () {
  if (failed) {
    console.error('\n' + failed + ' failed\n');
    process.exit(1);
  }
  console.log('\nAll Cloudflare AI adapter checks passed\n');
});
