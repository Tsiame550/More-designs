// Run on the private, approved input directories before mounting the bundle read-only.
const fs = require('node:fs');
const path = require('node:path');
const { inventory, version } = require('../src/lib/javaInstructorBundle');

const root = process.argv[2];
if (!root) throw new Error('Pass the path to the private instructor bundle directory.');
const manifest = path.join(root, 'manifest.json');
if (!fs.existsSync(manifest)) fs.writeFileSync(manifest, '{}\n', { mode: 0o600, flag: 'wx' });
fs.writeFileSync(manifest, JSON.stringify({ version, files: inventory(root) }, null, 2) + '\n');
