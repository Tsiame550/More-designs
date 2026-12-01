#!/usr/bin/env node
'use strict';

const assert = require('assert');
const {
  pageHasContent,
  isTemplateBundle,
  validateDesignDocument,
} = require('../src/lib/documentSchema');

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

console.log('\nDocument schema tests:\n');

test('page with rawPageHtml is valid content', /** Verify page with rawPageHtml is valid content. */ () => {
  assert.strictEqual(pageHasContent({ id: 'p1', rawPageHtml: '<h1>Hi</h1>' }), true);
});

test('template bundle validates', /** Verify template bundle validates. */ () => {
  const data = {
    moreTemplate: 2,
    pages: [{ id: 'a', html: '<section>Home</section>' }],
  };
  assert.strictEqual(isTemplateBundle(data), true);
  assert.strictEqual(validateDesignDocument(data), true);
});

test('pending html import validates', /** Verify pending html import validates. */ () => {
  const data = {
    morePendingTemplateHtml: '<html><body>Hi</body></html>',
    pages: [{ id: 'p1', elements: {}, layerOrder: [] }],
  };
  assert.strictEqual(validateDesignDocument(data), true);
});

test('blank canvas page saves', /** Verify blank canvas page saves. */ () => {
  const data = {
    pages: [
      { id: 'p1', elements: { a: { id: 'a', type: 'rect' } }, layerOrder: ['a'] },
      { id: 'p2', name: 'Empty', elements: {}, layerOrder: [] },
    ],
  };
  assert.strictEqual(pageHasContent(data.pages[1]), true);
  assert.strictEqual(validateDesignDocument(data), true);
});

test('empty page rejected', /** Verify empty page rejected. */ () => {
  const res = { statusCode: 0, body: null, /** Compute status. */ status(c) { this.statusCode = c; return this; }, /** Compute json. */ json(b) { this.body = b; } };
  assert.strictEqual(validateDesignDocument({ pages: [{ id: 'x' }] }, res), false);
  assert.strictEqual(res.statusCode, 400);
});

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
