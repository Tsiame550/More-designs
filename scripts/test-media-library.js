#!/usr/bin/env node
'use strict';

/**
 * More Library: 23 shelves, generated files, and a closed remote-host list.
 */

const http = require('http');
const express = require('express');
const catalog = require('../src/lib/mediaLibrary');
const mediaRoutes = require('../src/routes/mediaLibrary');

let passed = 0;
let failed = 0;

/** Test name and cond. */
function test(name, cond) {
  if (cond) { passed++; console.log('  ✓', name); }
  else { failed++; console.error('  ✗', name); }
}

/** Compute listen. Returns an object containing server, port. */
async function listen(app) {
  const server = http.createServer(app);
  await new Promise(/** Connect completion and rejection for the listen promise. */ function (resolve) { server.listen(0, '127.0.0.1', resolve); });
  const port = server.address().port;
  return { server: server, port: port };
}

(/** Initialize the test media library module in its private scope. Performs a network request. */ async function () {
  console.log('\nMore Library:\n');

  test('exposes 23 shelves', catalog.CATEGORIES.length === 23);
  test('starts with photos, videos, and logos', catalog.CATEGORIES[0].id === 'photos' && catalog.CATEGORIES[1].id === 'videos' && catalog.CATEGORIES[2].id === 'logos');

  const shapes = await catalog.items({ category: 'shapes', limit: 50 });
  test('shapes shelf returns items', shapes.items.length >= 8);
  test('shape file is same-origin', shapes.items[0].src.indexOf('/media/file/shapes/') === 0);
  const svg = catalog.generatedSvg('shapes', 'circle');
  test('circle is an svg document', svg && svg.indexOf('<svg') >= 0 && svg.indexOf('</svg>') > 0);

  const logos = await catalog.items({ category: 'logos', q: 'stripe' });
  test('logo search finds Stripe', logos.items.some(/** Check item.id against stripe. */ function (item) { return item.id === 'stripe'; }));
  test('stripe logo comes from Simple Icons', catalog.remoteUrl('logos', 'stripe') === 'https://cdn.simpleicons.org/stripe');
  test('photo url is a picsum id', catalog.remoteUrl('photos', '1015') === 'https://picsum.photos/id/1015/1200/800');
  test('openverse ids are not sent to picsum', catalog.remoteUrl('photos', 'ov-0d6afa92667849b086df37154a083a32') === null);
  const cars = await catalog.items({ category: 'photos', q: 'car', limit: 8 });
  test('searching car returns photos', cars.items.length > 0);
  test('search label is the picture title', cars.items.every(/** Check item.id.index of against 0 and select item.name and check item.credit.index of against 0. */ function (item) {
    return item.id.indexOf('ov-') === 0 && item.name && item.credit.indexOf('Openverse') === 0;
  }));
  const carFile = await catalog.load('photos', cars.items[0].id);
  test('search photo downloads as an image', carFile.body.length > 100 && carFile.mime.indexOf('image/') === 0);

  const faces = await catalog.items({ category: 'avatars', limit: 12 });
  const facesAgain = await catalog.items({ category: 'avatars', limit: 12, shuffle: true });
  test('avatars fill the page', faces.items.length === 12);
  test('avatar file is dicebear', catalog.remoteUrl('avatars', faces.items[0].id).indexOf('https://api.dicebear.com/9.x/notionists/svg?seed=') === 0);
  test('shuffle mints different faces', faces.items[0].id !== facesAgain.items[0].id);
  test('avatars keep coming', faces.hasMore === true);
  const named = await catalog.items({ category: 'avatars', q: 'ada' });
  test('avatar search keeps the typed seed', named.items.some(/** Check item.id against ada. */ function (item) { return item.id === 'ada'; }));

  let blocked = false;
  try { catalog.remoteUrl('logos', '../etc'); } catch (_) { blocked = true; }
  test('rejects path tricks in ids', blocked);

  let unknown = false;
  try { await catalog.items({ category: 'stickers' }); } catch (err) { unknown = err.status === 400; }
  test('rejects an unknown shelf', unknown);

  const flower = catalog.videoItemFromHit({
    id: 125,
    pageURL: 'https://pixabay.com/videos/id-125/',
    tags: 'flowers, yellow, blossom',
    duration: 12,
    user: 'Coverr-Free-Footage',
    videos: {
      large: { url: '', width: 0, height: 0, size: 0, thumbnail: '' },
      medium: { url: 'https://cdn.pixabay.com/video/2015/08/08/125-135736646_medium.mp4', width: 1280, height: 720, size: 3562083, thumbnail: 'https://cdn.pixabay.com/video/2015/08/08/125-135736646_medium.jpg' },
      small: { url: 'https://cdn.pixabay.com/video/2015/08/08/125-135736646_small.mp4', width: 640, height: 360, size: 1030736, thumbnail: 'https://cdn.pixabay.com/video/2015/08/08/125-135736646_small.jpg' },
      tiny: { url: 'https://cdn.pixabay.com/video/2015/08/08/125-135736646_tiny.mp4', width: 480, height: 270, size: 426799, thumbnail: 'https://cdn.pixabay.com/video/2015/08/08/125-135736646_tiny.jpg' },
    },
  });
  test('pixabay clip keeps the contributor credit', flower && flower.credit === 'Pixabay / Coverr-Free-Footage' && flower.duration === 12);
  test('pixabay clip uses the small file', flower && flower.kind === 'video' && flower.width === 640 && flower.height === 360);
  test('pixabay clip is served from our library', flower && flower.src === '/media/file/videos/pb-125' && flower.poster === '/media/file/videos/pb-125?poster=1');
  test('pixabay page link stays on pixabay.com', flower && flower.pageUrl === 'https://pixabay.com/videos/id-125/');

  const heavy = catalog.mapPixabayVideo({
    id: 9,
    tags: 'city',
    user: 'A',
    videos: {
      small: { url: 'https://cdn.pixabay.com/video/a_small.mp4', thumbnail: 'https://cdn.pixabay.com/video/a_small.jpg', size: 20 * 1024 * 1024, width: 1280, height: 720 },
      tiny: { url: 'https://cdn.pixabay.com/video/a_tiny.mp4', thumbnail: 'https://cdn.pixabay.com/video/a_tiny.jpg', size: 400000, width: 480, height: 270 },
    },
  });
  test('oversized rendition falls back to tiny', heavy && heavy.videoUrl.indexOf('a_tiny.mp4') > 0 && heavy.width === 480);

  const foreign = catalog.mapPixabayVideo({
    id: 8,
    tags: 'x',
    user: 'A',
    videos: {
      small: { url: 'https://evil.example/a.mp4', thumbnail: 'https://cdn.pixabay.com/video/t.jpg', size: 1000, width: 640, height: 360 },
    },
  });
  test('rejects a video host outside Pixabay', foreign === null);

  const app = express();
  app.use('/media', mediaRoutes);
  const live = await listen(app);
  try {
    const cats = await fetch('http://127.0.0.1:' + live.port + '/media/categories');
    const body = await cats.json();
    test('HTTP categories returns 23', cats.status === 200 && body.categories.length === 23);

    const file = await fetch('http://127.0.0.1:' + live.port + '/media/file/badges/live');
    const text = await file.text();
    test('HTTP badge is svg', file.status === 200 && file.headers.get('content-type').indexOf('image/svg+xml') >= 0 && text.indexOf('Live') >= 0);
    test('svg response sets a tight CSP', (file.headers.get('content-security-policy') || '').indexOf("default-src 'none'") >= 0);

    const missing = await fetch('http://127.0.0.1:' + live.port + '/media/file/logos/' + encodeURIComponent('../passwd'));
    test('HTTP rejects a bad id', missing.status === 404);

    const clips = await fetch('http://127.0.0.1:' + live.port + '/media/items?category=videos');
    const clipBody = await clips.json();
    if (!process.env.PIXABAY_API_KEY) {
      test('videos shelf explains the missing key', clips.status === 503 && /PIXABAY_API_KEY/.test(clipBody.error || ''));
    } else {
      test('videos shelf responds', clips.status === 200 && Array.isArray(clipBody.items));
    }
  } finally {
    await new Promise(/** Connect completion and rejection for the test media library promise. */ function (resolve) { live.server.close(resolve); });
  }

  console.log('\n' + passed + ' passed, ' + failed + ' failed\n');
  process.exit(failed ? 1 : 0);
})().catch(/** Handle a rejected test media library operation; run process.exit. */ function (err) {
  console.error(err);
  process.exit(1);
});
