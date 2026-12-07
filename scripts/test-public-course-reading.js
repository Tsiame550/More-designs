'use strict';
const assert = require('node:assert/strict');
const { resolveReading } = require('../src/private/web-development/public-reading');
for (const url of ['/week01/','/week21/questions.json','/week22/manifest.json','/week24/index.html','/week24/assets/webdev-w24-l01-s01.png','/bio8/manifest.json','/bio9/quarter-4.html','/bio10/assets/bio10-l01.svg','/bio11/questions.json','/math8/assets/l01.png']) {
  assert.ok(resolveReading(url), 'Reading asset missing: ' + url);
}
for (const url of ['/week01/api/webdev-w01-c01','/week02/verify.mjs','/week03/rubrics.json','/week01/interactive/week01.js','/week07/lab-files.zip','/bio8/api/review','/bio9/verify.mjs','/math8/models.js','/sesotho8/manifest.json','/week01/../week02/questions.json','/week01/%2e%2e/questions.json','/week01/assets/../../private.json','/src/private/learning/java-week01-feedback.json']) {
  assert.equal(resolveReading(url), null, 'Private path permitted: ' + url);
}
console.log('Public course reading route: allowed and blocked path checks passed.');
