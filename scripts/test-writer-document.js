#!/usr/bin/env node
'use strict';

const assert = require('assert');
const path = require('path');
const { emptyWriterDocument, validateWriterDocument, PRODUCT } = require('../src/lib/writerDocument');

console.log('1) empty Writer envelope…');
const doc = emptyWriterDocument({ title: 'Spec', paragraphId: 'blk-1', sectionId: 'sec-1' });
assert.strictEqual(doc.product, PRODUCT);
assert.strictEqual(doc.schemaVersion, 1);
assert.ok(Array.isArray(doc.content));
assert.ok(doc.content[0].id);
assert.strictEqual(doc.content[0].type, 'paragraph');
assert.ok(doc.pageSetup.margins);
assert.ok(Array.isArray(doc.styles) && doc.styles.length >= 4);
assert.ok(Array.isArray(doc.objects));
assert.ok(doc.citations && Array.isArray(doc.citations.sources));
assert.ok(Array.isArray(doc.fields));
assert.ok(Array.isArray(doc.assetIds));
assert.strictEqual(doc.brandKitId, null);
assert.strictEqual(doc.meta.title, 'Spec');
console.log('   OK');

console.log('2) validateWriterDocument…');
assert.strictEqual(validateWriterDocument(doc, null), true);
assert.strictEqual(validateWriterDocument({ product: 'design', content: [] }, null), false);
assert.strictEqual(validateWriterDocument({ product: 'writer' }, null), false);
assert.strictEqual(validateWriterDocument({ product: 'writer', content: [], styles: [], pageSetup: {} }, null), true);
assert.strictEqual(validateWriterDocument({ product: 'writer', content: [{ type: 'paragraph' }], styles: [], pageSetup: {} }, null), false);
console.log('   OK');

console.log('test-writer-document: ok');
