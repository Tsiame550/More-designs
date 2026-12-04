import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve, extname } from 'node:path';
import { assessmentRoute } from './week01/verify.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const shared = resolve(root, '../../../js/learning');
const scripts = new Set(['course.mjs', 'framework.mjs', 'studio.mjs', 'prototypes.mjs', 'main.mjs', 'preview.mjs', 'lesson-blocks.mjs']);
const week = new Set([
  'index.html', 'page.mjs', 'activities.mjs', 'elements.mjs', 'week.css', 'questions.json', 'lab-files.zip',
  'interactive/models.js', 'interactive/week01.js', 'interactive/style.css',
  'diagrams/dns.svg', 'diagrams/http.svg', 'diagrams/layers.svg', 'diagrams/network.svg', 'diagrams/url.svg',
  'lab/index.html', 'lab/plain.html', 'lab/broken.html', 'lab/style.css', 'lab/app.js', 'lab/assets/library.svg',
]);
const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.zip': 'application/zip' };

export async function handlePreviewRequest(request, response) {
  const port = request.socket.localPort;
  const hosts = new Set(['127.0.0.1:' + port, 'localhost:' + port]);
  if (!hosts.has(request.headers.host)) {
    response.writeHead(403);
    return response.end();
  }
  const origin = 'http://' + request.headers.host;
  const url = new URL(request.url, origin);
  const path = url.pathname;
  if (path.startsWith('/week01/api/')) return assessmentRoute(request, response, url, origin);
  const asset = path.slice('/week01/'.length) || 'index.html';
  let file;
  if (path === '/') file = resolve(root, 'index.html');
  else if (path.startsWith('/week01/') && week.has(asset)) file = resolve(root, 'week01', asset);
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
      ...(asset === 'index.html' && path.startsWith('/week01/') ? {
        'Content-Security-Policy': 'frame-ancestors http://localhost:* http://127.0.0.1:*',
      } : {}),
      ...(path.startsWith('/week01/lab/') ? {
        'Content-Security-Policy': "default-src 'none'; script-src " + origin + "; style-src " + origin +
          "; img-src " + origin + "; base-uri 'none'; form-action 'none'; sandbox allow-scripts",
      } : {}),
    });
    response.end(body);
  } catch {
    response.writeHead(404);
    response.end();
  }
}

export function startPreview(port = 4179) {
  return new Promise((resolve, reject) => {
    const server = createServer(handlePreviewRequest);
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => {
      server.removeListener('error', reject);
      console.log('Web Development preparation harness listening on loopback');
      resolve(server);
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await startPreview(Number(process.env.WEB_PREP_PORT ?? 4179));
}
