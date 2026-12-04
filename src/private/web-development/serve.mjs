import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, extname } from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));
const shared = resolve(root, '../../../js/learning');
const scripts = new Set(['course.mjs', 'framework.mjs', 'studio.mjs', 'prototypes.mjs', 'main.mjs', 'preview.mjs', 'lesson-blocks.mjs']);
const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css' };

createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  let file;
  if (path === '/') file = resolve(root, 'index.html');
  else if (path === '/lab.css' || scripts.has(path.slice(1))) file = resolve(root, path.slice(1));
  else if (/^\/shared\/[a-z\d.-]+\.(?:css|m?js)$/i.test(path)) file = resolve(shared, path.slice('/shared/'.length));
  try {
    if (!file || request.method !== 'GET') throw new Error('Unknown path');
    const body = await readFile(file);
    response.writeHead(200, {
      'Content-Type': types[extname(file)] + '; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Opener-Policy': 'same-origin',
    });
    response.end(body);
  } catch {
    response.writeHead(404);
    response.end();
  }
}).listen(Number(process.env.WEB_PREP_PORT ?? 4179), '127.0.0.1', () => {
  console.log('Web Development preparation harness listening on loopback');
});
