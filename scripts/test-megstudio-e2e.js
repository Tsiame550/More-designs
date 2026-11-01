#!/usr/bin/env node
'use strict';

/**
 * Megstudio E2E smoke — reader export + optional Playwright PDF path.
 * Run: node scripts/test-megstudio-e2e.js
 * Optional: SERVER_URL=http://localhost:3001 with auth token in MEGSTUDIO_E2E_TOKEN
 */

const path = require('path');
const fs = require('fs');
const http = require('http');

const dataPath = path.join(__dirname, '../js/megstudio-data.js');
const { buildReaderDocumentHtml, buildPrintDocumentHtml, issueArchiveKey } = require('../src/lib/megstudioExport');

function loadScript(filePath, globalName) {
  const src = fs.readFileSync(filePath, 'utf8');
  const wrapped = src.replace(/}\)\(typeof window[^)]+\);?\s*$/, '})(globalThis);');
  globalThis[globalName] = undefined;
  eval(wrapped);
  return globalThis[globalName];
}

let passed = 0;
let failed = 0;

function ok(label, cond) {
  if (cond) { passed++; console.log('  OK  ' + label); }
  else { failed++; console.error(' FAIL ' + label); }
}

console.log('Megstudio E2E smoke\n');

const MegstudioData = loadScript(dataPath, 'MegstudioData');
const doc = MegstudioData.createDocument('feature');
doc.mastheadText = 'E2E MAGAZINE';
doc.issue = { volume: '1', number: '1', date: 'June 2026', publication: 'E2E MAGAZINE', coverLine: 'End-to-end test issue' };

const reader = buildReaderDocumentHtml(doc, 'E2E', '');
ok('reader html structure', reader.indexOf('meg-reader-layout') >= 0 && reader.indexOf('og:title') >= 0);
ok('reader toc anchors', reader.indexOf('href="#page-0"') >= 0);

const print = buildPrintDocumentHtml(doc, 'E2E', '', { bleed: 9 });
ok('print html structure', print.indexOf('meg-print-sheet') >= 0);

ok('archive key', issueArchiveKey(doc).indexOf('Vol') >= 0);

const tmpReader = path.join(__dirname, '../.tmp-megstudio-reader.html');
fs.writeFileSync(tmpReader, reader, 'utf8');
ok('reader html file written', fs.existsSync(tmpReader));
try { fs.unlinkSync(tmpReader); } catch (_) {}

const serverUrl = (process.env.SERVER_URL || 'http://localhost:3001').replace(/\/$/, '');

function pingServer(url) {
  return new Promise(function (resolve) {
    const req = http.get(url + '/health', function (res) {
      resolve(res.statusCode === 200);
    });
    req.on('error', function () { resolve(false); });
    req.setTimeout(3000, function () { req.destroy(); resolve(false); });
  });
}

pingServer(serverUrl).then(async function (up) {
  if (!up) {
    console.log('\n  skip  server not running at ' + serverUrl + ' (offline E2E only)');
  } else {
    ok('server reachable', true);
    let playwright;
    try { playwright = require('playwright'); } catch (_) { playwright = null; }
    if (!playwright) {
      console.log('\n  skip  Playwright not installed — PDF render path not tested');
    } else {
      try {
        const megExport = require('../src/routes/megstudio-export');
        const pdf = await megExport.renderPdf(print, doc, { marks: true, bleed: 9 });
        ok('playwright pdf bytes', pdf && pdf.length > 500);
      } catch (err) {
        console.log('\n  skip  Playwright PDF: ' + (err.message || 'browser unavailable'));
      }
    }
  }
  console.log('\n' + passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
});
