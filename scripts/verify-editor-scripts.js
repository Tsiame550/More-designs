#!/usr/bin/env node
/**
 * scripts/editor-scripts.js is the only editor boot list.
 * app.html holds <!-- MORE_EDITOR_SCRIPTS -->; server.js injects the tags.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const canonical = require('./editor-scripts');
const html = fs.readFileSync(path.join(root, 'app.html'), 'utf8');
const server = fs.readFileSync(path.join(root, 'server.js'), 'utf8');

const marker = '<!-- MORE_EDITOR_SCRIPTS -->';
if (!html.includes(marker)) {
  console.error('app.html is missing ' + marker);
  process.exit(1);
}
if (html.split(marker).length !== 2) {
  console.error('app.html must contain the editor script marker once');
  process.exit(1);
}

const hardcoded = [...html.matchAll(/<script\s+src="\/?js\/[^"]+"/g)]
  .map(/** Select m. */ m => m[0])
  // Mobile routing must run in the head, before the editor boots.
  .filter(/** Exclude test. */ s => !/(?:error-handler|mobile-shell)\.js/.test(s));
if (hardcoded.length) {
  console.error('app.html still hardcodes editor scripts:');
  hardcoded.forEach(/** Visit each entry while preparing verify editor scripts. */ s => console.error('  -', s));
  process.exit(1);
}

if (!server.includes('scripts/editor-scripts') || !server.includes(marker)) {
  console.error('server.js must inject editor scripts from scripts/editor-scripts.js');
  process.exit(1);
}
const routeAt = server.indexOf("app.get('/app.html', serveApp)");
const staticAt = server.indexOf('app.use(express.static');
if (routeAt < 0 || staticAt < 0 || routeAt > staticAt) {
  console.error('serveApp must be registered before express.static so the boot list is injected');
  process.exit(1);
}

if (!Array.isArray(canonical) || !canonical.length) {
  console.error('editor-scripts.js must export a non-empty list');
  process.exit(1);
}

const missing = canonical.filter(/** Exclude fs.exists sync. Accesses filesystem data. */ src => !fs.existsSync(path.join(root, src)));
if (missing.length) {
  console.error('editor-scripts.js lists files that are not on disk:');
  missing.forEach(/** Visit each entry while preparing verify editor scripts. */ s => console.error('  -', s));
  process.exit(1);
}

console.log(`Editor scripts verified: ${canonical.length} files, one boot list`);
