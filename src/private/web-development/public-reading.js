'use strict';
// Only authored reading assets are exposed. Never serve local assessment APIs,
// instructor bundles, project archives, or executable lab files.
const path = require('node:path');
const fs = require('node:fs/promises');
const week = /^(week(?:0[1-9]|1[0-9]|2[0-4]))$/;
const school = /^(?:bio(?:[89]|1[01])|math[89])$/;
const diagram = /^(?:diagrams|assets)\/[a-zA-Z0-9_-]+\.(?:svg|png|webp)$/;
const specimens = /^assets\/specimens\/[a-zA-Z0-9_-]+\.(?:png|webp)$/;
const types = { '.html': 'text/plain; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };
function resolveReading(urlPath) {
  const match = /^\/([^/]+)\/(.*)$/.exec(urlPath);
  if (!match) return null;
  const [, course, suffix] = match;
  const isWeek = week.test(course);
  if (!isWeek && !school.test(course)) return null;
  const asset = suffix || (isWeek ? 'index.html' : '');
  const allowed = isWeek
    ? /^(?:index\.html|questions\.json|manifest\.json)$/.test(asset) || diagram.test(asset)
    : /^(?:manifest\.json|questions\.json|quarter-[1-4]\.html)$/.test(asset) || diagram.test(asset) || specimens.test(asset);
  if (!allowed) return null;
  const root = path.resolve(__dirname, isWeek ? '.' : '..', course);
  return { root, file: path.resolve(root, asset), type: types[path.extname(asset)] };
}
async function serveReading(req, res) {
  const target = resolveReading(req.path);
  if (!target || !['GET','HEAD'].includes(req.method)) return res.sendStatus(404);
  try {
    const [root, file] = await Promise.all([fs.realpath(target.root), fs.realpath(target.file)]);
    if (!file.startsWith(root + path.sep)) return res.sendStatus(404);
    res.set({ 'Content-Type': target.type, 'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store', 'Content-Security-Policy': "default-src 'none'; sandbox; frame-ancestors 'none'" });
    return res.sendFile(file, { acceptRanges: false }, error => {
      if (error && !res.headersSent) res.sendStatus(error.statusCode === 404 ? 404 : 500);
      else if (error) res.end();
    });
  } catch { return res.sendStatus(404); }
}
module.exports = { resolveReading, serveReading };
