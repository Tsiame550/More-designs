import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve, extname } from 'node:path';
import { assessmentRoute as week01Assessment } from './week01/verify.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const shared = resolve(root, '../../../js/learning');
const scripts = new Set(['course.mjs', 'framework.mjs', 'studio.mjs', 'prototypes.mjs', 'main.mjs', 'preview.mjs', 'lesson-blocks.mjs']);
const week = new Set([
  'index.html', 'page.mjs', 'activities.mjs', 'elements.mjs', 'week.css', 'questions.json', 'lab-files.zip',
  'interactive/models.js', 'interactive/week01.js', 'interactive/style.css',
  'diagrams/dns.svg', 'diagrams/http.svg', 'diagrams/layers.svg', 'diagrams/network.svg', 'diagrams/url.svg',
  'lab/index.html', 'lab/plain.html', 'lab/broken.html', 'lab/style.css', 'lab/app.js', 'lab/assets/library.svg',
]);
const week02 = new Set([
  'index.html', 'questions.json', 'practical-files.json', 'lab-files.zip', 'interactive/week02.js', 'interactive/style.css',
  'interactive/fixtures/index.html', 'interactive/fixtures/services/index.html',
  'diagrams/document.svg', 'diagrams/element.svg', 'diagrams/parse.svg', 'diagrams/paths.svg', 'diagrams/tree.svg',
]);
const week03 = new Set([
  'index.html', 'questions.json', 'practical-files.json', 'lab-files.zip',
  'interactive/assets.js', 'interactive/week03.js', 'interactive/style.css',
  'diagrams/alt.svg', 'diagrams/captions.svg', 'diagrams/landmarks.svg', 'diagrams/source.svg', 'diagrams/table.svg',
  'lab/media-demo.html', 'lab/assets/decoration.png', 'lab/assets/workshop-small.png', 'lab/assets/workshop-wide.png',
  'lab/assets/welcome.mp4', 'lab/assets/welcome.wav', 'lab/assets/welcome.vtt',
]);
const week04 = new Set([
  'index.html', 'questions.json', 'practical-files.json', 'rubrics.json', 'lab-files.zip',
  'interactive/week04.js', 'interactive/style.css',
  'diagrams/focus.svg', 'diagrams/label.svg', 'diagrams/request.svg', 'diagrams/sitemap.svg', 'diagrams/validation.svg',
]);
const week05 = new Set([
  'index.html', 'questions.json', 'practical-files.json', 'rubrics.json', 'lab-files.zip', 'placement.json',
  'interactive/week05.js', 'interactive/style.css',
  'diagrams/box.png', 'diagrams/measure.png', 'diagrams/rule.png', 'diagrams/selectors.png', 'diagrams/specificity.png',
]);
const week06 = new Set([
  'index.html', 'questions.json', 'practical-files.json', 'rubrics.json', 'lab-files.zip', 'placement.json',
  'interactive/week06.js', 'interactive/style.css',
  'diagrams/axes.png', 'diagrams/composition.png', 'diagrams/flow.png', 'diagrams/measure.png',
  'diagrams/position.png', 'diagrams/tracks.png',
]);
const week07 = new Set([
  'index.html', 'questions.json', 'practical-files.json', 'lab-files.zip', 'placement.json',
  'interactive/week07.js', 'interactive/style.css',
  'diagrams/breakpoints.png', 'diagrams/contrast.png', 'diagrams/hierarchy.png',
  'diagrams/type.png', 'diagrams/viewport.png', 'diagrams/wireframe.png',
]);
const week08 = new Set([
  'index.html', 'questions.json', 'practical-files.json', 'lab-files.zip', 'placement.json',
  'interactive/week08.js', 'interactive/style.css',
  'diagrams/coordinates.png', 'diagrams/easing.png', 'diagrams/keyframes.png',
  'diagrams/motion.png', 'diagrams/path.png', 'diagrams/tokens.png',
]);
const week09 = new Set([
  'index.html', 'questions.json', 'practical-files.json', 'placement.json', 'lab-files.zip',
  'interactive/week09.js', 'interactive/style.css',
  'diagrams/assignment.svg', 'diagrams/debugging.svg', 'diagrams/decision.svg', 'diagrams/logic.svg',
  'diagrams/loop.svg', 'diagrams/responsibilities.svg', 'diagrams/types.svg',
]);
const week10 = new Set([
  'index.html', 'preview.html', 'questions.json', 'practical-files.json', 'placement.json', 'lab-files.zip',
  'interactive/week10.js', 'interactive/preview.js', 'interactive/style.css',
  'interactive/modules/data.mjs', 'interactive/modules/logic.mjs', 'interactive/modules/valid.mjs',
  'interactive/modules/wrong-name.mjs', 'interactive/modules/missing-file.mjs',
  'diagrams/array.svg', 'diagrams/function.svg', 'diagrams/modules.svg', 'diagrams/reference.svg',
  'diagrams/scope.svg', 'diagrams/test.svg', 'diagrams/transform.svg',
]);
const week11 = new Set([
  'index.html', 'preview.html', 'questions.json', 'practical-files.json', 'placement.json', 'lab-files.zip',
  'interactive/week11.js', 'interactive/preview.js', 'interactive/style.css', 'interactive/frame-bundle.js',
  'interactive/frame.html', 'interactive/frame.js', 'interactive/frame.css',
  'diagrams/create.svg', 'diagrams/debug.svg', 'diagrams/delegate.svg', 'diagrams/event.svg',
  'diagrams/state.svg', 'diagrams/tree.svg',
]);
const week12 = new Set([
  'index.html', 'preview.html', 'questions.json', 'rubrics.json', 'practical-files.json', 'placement.json', 'lab-files.zip',
  'interactive/week12.js', 'interactive/preview.js', 'interactive/style.css', 'interactive/frame-bundle.js',
  'diagrams/promise.svg', 'diagrams/race.svg', 'diagrams/request.svg', 'diagrams/states.svg',
  'diagrams/storage.svg', 'diagrams/timeline.svg',
]);
const frameScriptHashes = new Map(await Promise.all(['week11', 'week12'].map(async week => {
  const script = await readFile(resolve(root, week, 'interactive/frame.js'));
  return ['/'.concat(week, '/preview.html'), createHash('sha256').update(script).digest('base64')];
})));
const week13 = new Set(['index.html', 'questions.json', 'practical-files.json', 'placement.json', 'lab-files.zip', 'interactive/week13.js', 'interactive/records.js', 'interactive/runtime.js', 'interactive/style.css', 'diagrams/architecture.png', 'diagrams/compiler.png', 'diagrams/interface.png', 'diagrams/narrow.png', 'diagrams/packages.png', 'diagrams/pipeline.png', 'diagrams/validation.png']);
const week14 = new Set(['index.html', 'questions.json', 'practical-files.json', 'placement.json', 'lab-files.zip', 'interactive/week14.js', 'interactive/react-runtime.js', 'interactive/style.css', 'diagrams/architecture.png', 'diagrams/dashboard.png', 'diagrams/jsx.png', 'diagrams/keys.png', 'diagrams/props.png', 'diagrams/render.png', 'diagrams/tree.png']);
const week15 = new Set([
  'index.html', 'questions.json', 'practical-files.json', 'placement.json', 'lab-files.zip',
  'bundle/week15.js', 'bundle/style.css',
  'diagrams/decision.png', 'diagrams/effect.png', 'diagrams/form.png',
  'diagrams/ownership.png', 'diagrams/routes.png', 'diagrams/snapshot.png',
]);
const week16 = new Set([
  'index.html', 'questions.json', 'practical-files.json', 'placement.json', 'lab-files.zip',
  'interactive/week16.js', 'interactive/style.css',
  'diagrams/accessibility.png', 'diagrams/dependencies.png', 'diagrams/measurement.png',
  'diagrams/ownership.png', 'diagrams/release.png', 'diagrams/testing.png',
]);
const week17 = new Set([
  'index.html', 'questions.json', 'practical-files.json', 'placement.json', 'lab-files.zip',
  'interactive/week17.js', 'interactive/routing.js', 'interactive/records.js', 'interactive/style.css',
  'diagrams/eventloop.png', 'diagrams/files.png', 'diagrams/http.png', 'diagrams/lifecycle.png', 'diagrams/process.png', 'diagrams/runtime.png',
]);
const week18 = new Set([
  'index.html', 'questions.json', 'practical-files.json', 'placement.json', 'lab-files.zip',
  'interactive/week18.js', 'interactive/service.js', 'interactive/style.css',
  'diagrams/layers.png', 'diagrams/paging.png', 'diagrams/pipeline.png', 'diagrams/resources.png', 'diagrams/response.png', 'diagrams/validation.png',
]);
const week19 = new Set([
  'index.html', 'questions.json', 'practical-files.json', 'placement.json', 'lab-files.zip',
  'interactive/week19.js', 'interactive/fixtures.js', 'interactive/style.css',
  'diagrams/binding.png', 'diagrams/constraints.png', 'diagrams/index.png', 'diagrams/join.png', 'diagrams/relations.png', 'diagrams/transaction.png',
]);
const week20 = new Set([
  'index.html', 'questions.json', 'practical-files.json', 'placement.json', 'lab-files.zip',
  'interactive/week20.js', 'interactive/policy.js', 'interactive/style.css',
  'diagrams/gates.png', 'diagrams/hash.png', 'diagrams/identity.png', 'diagrams/membership.png', 'diagrams/session.png', 'diagrams/tests.png',
]);
const week21 = new Set(['index.html', 'questions.json', 'practical-files.json', 'placement.json', 'lab-files.zip', 'interactive/week21.js', 'interactive/style.css', 'diagrams/contract.png', 'diagrams/layers.png', 'diagrams/race.png', 'diagrams/rollback.png', 'diagrams/session.png', 'diagrams/workflow.png']);
const week22 = new Set([
  'index.html', 'manifest.json', 'questions.json', 'placement.json', 'practical-files.json',
  'student.docx', 'lab-files.zip', 'interactive/week22.js', 'interactive/style.css',
  ...['l01-s01', 'l01-s02', 'l02-s01', 'l02-s02', 'l03-s01', 'l04-s01', 'l04-s02']
    .map(screen => 'assets/webdev-w22-' + screen + '.png'),
]);
const week23 = new Set([
  'index.html', 'manifest.json', 'questions.json', 'placement.json', 'practical-files.json',
  'student.docx', 'lab-files.zip', 'interactive/week23.js', 'interactive/release.js', 'interactive/style.css',
  ...['l01-s01', 'l01-s02', 'l02-s01', 'l03-s01', 'l03-s02', 'l04-s01']
    .map(screen => 'assets/webdev-w23-' + screen + '.png'),
]);
const week24 = new Set([
  'index.html', 'manifest.json', 'questions.json', 'placement.json', 'practical-files.json',
  'student.docx', 'lab-files.zip', 'interactive/week24.js', 'interactive/capstone.js', 'interactive/style.css',
  ...['l01-s01', 'l01-s02', 'l02-s01', 'l03-s01', 'l03-s02', 'l04-s01']
    .map(screen => 'assets/webdev-w24-' + screen + '.png'),
]);
const types = { '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.zip': 'application/zip', '.png': 'image/png', '.webp': 'image/webp', '.mp4': 'video/mp4', '.wav': 'audio/wav', '.vtt': 'text/vtt; charset=utf-8' };

function sendMedia(request, response, file, body) {
  const headers = {
    'Content-Type': types[extname(file)],
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Accept-Ranges': 'bytes',
  };
  const range = request.headers.range;
  if (!range) {
    response.writeHead(200, { ...headers, 'Content-Length': body.length });
    return response.end(body);
  }
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  const start = match?.[1] ? Number(match[1]) : Math.max(0, body.length - Number(match?.[2]));
  const end = match?.[1] && match[2] ? Math.min(body.length - 1, Number(match[2])) : body.length - 1;
  if (!match || !Number.isSafeInteger(start) || start > end) {
    response.writeHead(416, { ...headers, 'Content-Range': 'bytes */' + body.length });
    return response.end();
  }
  response.writeHead(206, {
    ...headers, 'Content-Length': end - start + 1,
    'Content-Range': 'bytes ' + start + '-' + end + '/' + body.length,
  });
  return response.end(body.subarray(start, end + 1));
}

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
  if (process.env.NODE_ENV === 'production' && /^\/week2[2-4]\//.test(path)) {
    response.writeHead(404);
    return response.end();
  }
  if (path.startsWith('/week01/api/')) return week01Assessment(request, response, url, origin);
  if (/^\/(?:math8|bio(?:[89]|1[01]))\//.test(path) && process.env.NODE_ENV === 'production') {
    response.writeHead(404);
    return response.end();
  }
  const specimenGrade = /^\/bio([89])\/api\/specimen-feedback$/.exec(path)?.[1];
  if (specimenGrade) {
    const { specimenFeedback } = await import('../biology-specimen-feedback.mjs');
    return specimenFeedback(request, response, specimenGrade, url.searchParams.get('id'));
  }
  const apiWeek = /^\/(math8|bio(?:[89]|1[01])|week(?:0[2-9]|1[0-9]|2[0-4]))\/api\//.exec(path)?.[1];
  if (apiWeek) {
    try {
      const { assessmentRoute } = await import((!apiWeek.startsWith('week') ? '../' : './') + apiWeek + '/verify.mjs');
      return assessmentRoute(request, response, url, origin);
    } catch (error) {
      console.warn('[Web Development verifier]', error.message);
      response.writeHead(503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      return response.end(JSON.stringify({ error: 'The local verifier could not load the private assessment bundle.' }));
    }
  }
  const biology = /^\/(bio(?:[89]|1[01]))\//.exec(path)?.[1];
  const asset = path.slice(biology ? biology.length + 2 : '/week01/'.length) || 'index.html';
  let file;
  if (biology && (!asset.startsWith('assets/') || asset.startsWith('assets/' + biology + '-')) && /^(?:manifest\.json|questions\.json|quarter-[1-4]\.html|student\.docx|models\.js|labs\.js|style\.css|assets\/bio(?:[89]|1[01])-l(?:0[1-9]|1[0-9]|2[0-4])\.(?:svg|png))$/.test(asset)) {
    file = resolve(root, '..', biology, asset);
  }
  if (biology && /^assets\/specimens\/(?:bean-seedling|bird|fish|flower|flowering-bean|frog|germination|grasshopper|microorganisms|mouse|bean|grass|rabbit|natural-history|adaptation-plate|bird-beaks|moth-forms)\.(?:webp|png)$/.test(asset)) {
    file = resolve(root, '..', biology, asset);
  }
  if (biology && asset === 'specimen-atlas.docx') file = resolve(root, '../bio8/specimen-atlas.docx');
  if (path.startsWith('/math8/')) {
    const mathAsset = path.slice('/math8/'.length);
    if (/^(?:manifest\.json|questions\.json|quarter-[1-4]\.html|student\.docx|models\.js|labs\.js|style\.css|assets\/l(?:0[1-9]|1[0-9]|2[0-8])\.(?:svg|png))$/.test(mathAsset)) {
      file = resolve(root, '../math8', mathAsset);
    }
  }
  if (path === '/') file = resolve(root, 'index.html');
  else if (path.startsWith('/week01/') && week.has(asset)) file = resolve(root, 'week01', asset);
  else if (path.startsWith('/week02/') && week02.has(asset)) file = resolve(root, 'week02', asset);
  else if (path.startsWith('/week03/') && week03.has(asset)) file = resolve(root, 'week03', asset);
  else if (path.startsWith('/week04/') && week04.has(asset)) file = resolve(root, 'week04', asset);
  else if (path.startsWith('/week05/') && week05.has(asset)) file = resolve(root, 'week05', asset);
  else if (path.startsWith('/week06/') && week06.has(asset)) file = resolve(root, 'week06', asset);
  else if (path.startsWith('/week07/') && week07.has(asset)) file = resolve(root, 'week07', asset);
  else if (path.startsWith('/week08/') && week08.has(asset)) file = resolve(root, 'week08', asset);
  else if (path.startsWith('/week09/') && week09.has(asset)) file = resolve(root, 'week09', asset);
  else if (path.startsWith('/week10/') && week10.has(asset)) file = resolve(root, 'week10', asset);
  else if (path.startsWith('/week11/') && week11.has(asset)) file = resolve(root, 'week11', asset);
  else if (path.startsWith('/week12/') && week12.has(asset)) file = resolve(root, 'week12', asset);
  else if (path.startsWith('/week13/') && week13.has(asset)) file = resolve(root, 'week13', asset);
  else if (path.startsWith('/week14/') && week14.has(asset)) file = resolve(root, 'week14', asset);
  else if (path.startsWith('/week15/') && week15.has(asset)) file = resolve(root, 'week15', asset);
  else if (path.startsWith('/week16/') && week16.has(asset)) file = resolve(root, 'week16', asset);
  else if (path.startsWith('/week17/') && week17.has(asset)) file = resolve(root, 'week17', asset);
  else if (path.startsWith('/week18/') && week18.has(asset)) file = resolve(root, 'week18', asset);
  else if (path.startsWith('/week19/') && week19.has(asset)) file = resolve(root, 'week19', asset);
  else if (path.startsWith('/week20/') && week20.has(asset)) file = resolve(root, 'week20', asset);
  else if (path.startsWith('/week21/') && week21.has(asset)) file = resolve(root, 'week21', asset);
  else if (path.startsWith('/week22/') && week22.has(asset)) file = resolve(root, 'week22', asset);
  else if (path.startsWith('/week23/') && week23.has(asset)) file = resolve(root, 'week23', asset);
  else if (path.startsWith('/week24/') && week24.has(asset)) file = resolve(root, 'week24', asset);
  else if (path === '/lab.css' || scripts.has(path.slice(1))) file = resolve(root, path.slice(1));
  else if (/^\/shared\/[a-z\d.-]+\.(?:css|m?js)$/i.test(path)) file = resolve(shared, path.slice('/shared/'.length));
  try {
    if (!file || request.method !== 'GET') throw new Error('Unknown path');
    const body = await readFile(file);
    if (['.wav', '.mp4'].includes(extname(file))) return sendMedia(request, response, file, body);
    response.writeHead(200, {
      'Content-Type': types[extname(file)],
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Opener-Policy': 'same-origin',
      ...(asset === 'index.html' && path.startsWith('/week01/') ? {
        'Content-Security-Policy': 'frame-ancestors http://localhost:* http://127.0.0.1:*',
      } : {}),
      ...(path.startsWith('/week02/interactive/fixtures/') ? {
        'Content-Security-Policy': "default-src 'none'; base-uri 'none'; form-action 'none'; sandbox",
      } : {}),
      ...(path === '/week03/lab/media-demo.html' ? {
        'Content-Security-Policy': "default-src 'none'; media-src 'self'; img-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'",
      } : {}),
      ...(path === '/week10/preview.html' ? {
        'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      } : {}),
      ...(frameScriptHashes.has(path) ? {
        'Content-Security-Policy': "default-src 'none'; script-src 'self' 'sha256-" + frameScriptHashes.get(path) +
          "'; style-src 'self' 'unsafe-inline'; frame-src 'self' about:; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      } : {}),
      ...(path === '/week11/interactive/frame.html' ? {
        'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'; sandbox allow-scripts allow-forms",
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
