/**
 * test-billing.js — Plan features & HTML import tests
 */
'use strict';

// Exercise the original paid-mode policy independently of the release branch default.
process.env.MORE_PUBLIC_BETA = '0';
process.env.more_BILLING_DISABLED = '0';
const assert = require('assert');
const { planHasFeature, normalizePlan, PLAN_FEATURES } = require('../src/lib/planFeatures');
const { htmlToCanvasData } = require('../src/lib/htmlToCanvas');
const { fileLimitForPlan } = require('../src/lib/planLimits');

let passed = 0;
let failed = 0;

/** Test name and fn. */
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('  ✓', name);
  } catch (e) {
    failed++;
    console.error('  ✗', name, '-', e.message);
  }
}

console.log('\nBilling / plan tests:\n');

test('free plan has no external_deploy', /** Verify free plan has no external_deploy. */ () => {
  assert.strictEqual(planHasFeature('free', 'external_deploy'), false);
});

test('pro plan has external_deploy', /** Verify pro plan has external_deploy. */ () => {
  assert.strictEqual(planHasFeature('pro', 'external_deploy'), true);
});

test('free plan has deploy (more host)', /** Verify free plan has deploy (more host). */ () => {
  assert.strictEqual(planHasFeature('free', 'deploy'), true);
});

test('team has shared_library', /** Verify team has shared_library. */ () => {
  assert.strictEqual(planHasFeature('team', 'shared_library'), true);
});

test('normalizePlan defaults unknown', /** Verify normalizePlan defaults unknown. */ () => {
  assert.strictEqual(normalizePlan('enterprise'), 'free');
});

test('file limit for free is 3', /** Verify file limit for free is 3. */ () => {
  assert.strictEqual(fileLimitForPlan('free'), 3);
});

test('file limit for pro is unlimited', /** Verify file limit for pro is unlimited. */ () => {
  assert.strictEqual(fileLimitForPlan('pro'), null);
});

test('tool kinds are separate from design', /** Verify tool kinds are separate from design. */ () => {
  const { isToolKind, TOOL_KINDS } = require('../src/lib/planLimits');
  assert.strictEqual(isToolKind('studio'), true);
  assert.strictEqual(isToolKind('design'), false);
  assert.ok(TOOL_KINDS.includes('photolab'));
  assert.ok(TOOL_KINDS.includes('writer'));
});

test('htmlToCanvas parses simple HTML', /** Verify htmlToCanvas parses simple HTML. */ () => {
  const data = htmlToCanvasData('<h1>Hello</h1><p>World</p>');
  assert.ok(data.elements);
  assert.ok(Object.keys(data.elements).length >= 1);
});

test('htmlToCanvas parses JSON canvas', /** Verify htmlToCanvas parses JSON canvas. */ () => {
  const raw = JSON.stringify({ elements: { a: { id: 'a', type: 'rect' } }, layerOrder: ['a'] });
  const data = htmlToCanvasData(raw);
  assert.ok(data.elements.a);
});

test('public beta unlocks selected features without granting unrestricted privileges', () => {
  const { isPublicBeta, isBillingDisabled, isPaymentsDisabled } = require('../src/lib/billingBypass');
  process.env.MORE_PUBLIC_BETA = '1';
  process.env.more_BILLING_DISABLED = '1';
  try {
    assert.strictEqual(isPublicBeta(), true);
    assert.strictEqual(isPaymentsDisabled(), true);
    assert.strictEqual(isBillingDisabled(), false);
    for (const feature of ['version_history', 'react_export', 'shared_library', 'collab']) {
      assert.strictEqual(planHasFeature('free', feature), true);
    }
    for (const feature of ['external_deploy', 'unlimited_files', 'unknown_feature']) {
      assert.strictEqual(planHasFeature('free', feature), false);
    }
    assert.strictEqual(fileLimitForPlan('free'), 3);
  } finally {
    process.env.MORE_PUBLIC_BETA = '0';
    process.env.more_BILLING_DISABLED = '0';
  }
});

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
