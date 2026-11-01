/**
 * test-billing.js — Plan features & HTML import tests
 */
'use strict';

const assert = require('assert');
const { planHasFeature, normalizePlan, PLAN_FEATURES } = require('../src/lib/planFeatures');
const { htmlToCanvasData } = require('../src/lib/htmlToCanvas');
const { fileLimitForPlan } = require('../src/lib/planLimits');

let passed = 0;
let failed = 0;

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

test('free plan has no AI', () => {
  assert.strictEqual(planHasFeature('free', 'ai'), false);
});

test('pro plan has AI', () => {
  assert.strictEqual(planHasFeature('pro', 'ai'), true);
});

test('free plan has no external_deploy', () => {
  assert.strictEqual(planHasFeature('free', 'external_deploy'), false);
});

test('pro plan has external_deploy', () => {
  assert.strictEqual(planHasFeature('pro', 'external_deploy'), true);
});

test('free plan has deploy (more host)', () => {
  assert.strictEqual(planHasFeature('free', 'deploy'), true);
});

test('team has shared_library', () => {
  assert.strictEqual(planHasFeature('team', 'shared_library'), true);
});

test('normalizePlan defaults unknown', () => {
  assert.strictEqual(normalizePlan('enterprise'), 'free');
});

test('file limit for free is 3', () => {
  assert.strictEqual(fileLimitForPlan('free'), 3);
});

test('file limit for pro is unlimited', () => {
  assert.strictEqual(fileLimitForPlan('pro'), null);
});

test('tool kinds are separate from design', () => {
  const { isToolKind, TOOL_KINDS } = require('../src/lib/planLimits');
  assert.strictEqual(isToolKind('megstudio'), true);
  assert.strictEqual(isToolKind('design'), false);
  assert.ok(TOOL_KINDS.includes('photolab'));
  assert.ok(TOOL_KINDS.includes('writer'));
});

test('htmlToCanvas parses simple HTML', () => {
  const data = htmlToCanvasData('<h1>Hello</h1><p>World</p>');
  assert.ok(data.elements);
  assert.ok(Object.keys(data.elements).length >= 1);
});

test('htmlToCanvas parses JSON canvas', () => {
  const raw = JSON.stringify({ elements: { a: { id: 'a', type: 'rect' } }, layerOrder: ['a'] });
  const data = htmlToCanvasData(raw);
  assert.ok(data.elements.a);
});

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
