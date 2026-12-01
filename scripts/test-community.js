/**
 * test-community.js — Library community IA (constants, storage, Use/Remix).
 * Run: node scripts/test-community.js
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const root = path.join(__dirname, '..');
const constants = require(path.join(root, 'src/lib/communityConstants'));
const storage = require(path.join(root, 'src/lib/communityStorage'));
const rateLimit = require(path.join(root, 'src/lib/communityRateLimit'));

let passed = 0;
/** Compute ok. */
function ok(label, cond) {
  assert.ok(cond, label);
  passed++;
  console.log('  OK  ' + label);
}

/** Request base url and method and url path and input. Returns a new Promise value. */
function request(baseUrl, method, urlPath, { token, body } = {}) {
  const u = new URL(urlPath, baseUrl);
  const payload = body != null ? JSON.stringify(body) : null;
  return new Promise(/** Connect completion and rejection for the request promise. Performs a network request. */ (resolve, reject) => {
    const req = http.request(
      {
        hostname: u.hostname,
        port: u.port,
        path: u.pathname + u.search,
        method,
        headers: {
          Accept: 'application/json',
          ...(token ? { Authorization: 'Bearer ' + token } : {}),
          ...(payload
            ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
            : {}),
        },
      },
      /** Complete http.request; run res.on. */ (res) => {
        let raw = '';
        res.on('data', /** Handle data for res; update raw. */ (c) => { raw += c; });
        res.on('end', /** Handle end for res; run resolve. */ () => {
          let data = {};
          try { data = raw ? JSON.parse(raw) : {}; } catch (_) { data = { raw }; }
          resolve({ status: res.statusCode, data });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

console.log('Community Library IA smoke\n');

console.log('1) constants / validation');
ok('meta auth required', constants.publicMeta().auth === 'required');
ok('guest_browse false', constants.publicMeta().guest_browse === false);
ok('categories include Magazine', constants.CATEGORIES.includes('Magazine'));
ok('validate rejects empty title', !constants.validatePublishBody({}).ok);
ok(
  'validate accepts design publish',
  constants.validatePublishBody({
    title: 'Test Mag',
    source_type: 'design_file',
    source_id: 'file-1',
    is_showcase: true,
    is_template: true,
  }).ok
);
ok(
  'trending weights uses highest',
  constants.TRENDING_WEIGHTS.uses >= constants.TRENDING_WEIGHTS.likes
);
ok(
  'trendingScore prefers uses',
  constants.trendingScore({ uses_count: 2, likes_count: 0 }) >
    constants.trendingScore({ uses_count: 0, likes_count: 2 })
);

console.log('\n2) snapshot storage');
storage.ensureDirs();
ok('snapshots dir exists', fs.existsSync(storage.snapshotsDir()));
ok('covers dir exists', fs.existsSync(storage.coversDir()));
const sid = 'test-creation-' + Date.now();
const rel = storage.writeSnapshot(sid, { hello: 'library', pages: [] });
ok('writeSnapshot returns rel path', rel.includes('community/snapshots/'));
const loaded = storage.readSnapshot(rel);
ok('readSnapshot roundtrip', loaded && loaded.hello === 'library');
storage.deleteSnapshot(sid);
ok('deleteSnapshot removes file', !fs.existsSync(storage.snapshotPath(sid)));

const tinyPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const coverId = '00000000-0000-4000-8000-000000000001';
const coverRel = storage.writeCoverFromDataUrl(coverId, tinyPng);
ok('writeCoverFromDataUrl stores png', coverRel === '/community/covers/' + coverId + '.png');
ok('cover file exists', fs.existsSync(path.join(storage.coversDir(), coverId + '.png')));
try { fs.unlinkSync(path.join(storage.coversDir(), coverId + '.png')); } catch (_) {}

console.log('\n3) route module + Use/Remix wiring');
const communityRoutes = require(path.join(root, 'src/routes/community'));
ok('community router exported', typeof communityRoutes === 'function' || typeof communityRoutes === 'object');

const serverSrc = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
ok('server mounts /community', serverSrc.includes("app.use('/community', communityRoutes)"));
ok('server requires community routes', serverSrc.includes("require('./src/routes/community')"));

const dbSrc = fs.readFileSync(path.join(root, 'src/lib/db.js'), 'utf8');
ok('db creates creations table', dbSrc.includes('CREATE TABLE IF NOT EXISTS creations'));
ok('db creates user_follows', dbSrc.includes('CREATE TABLE IF NOT EXISTS user_follows'));
ok('db creates creation_likes', dbSrc.includes('CREATE TABLE IF NOT EXISTS creation_likes'));
ok('db creates creation_uses', dbSrc.includes('CREATE TABLE IF NOT EXISTS creation_uses'));

const communityRouteSrc = fs.readFileSync(path.join(root, 'src/routes/community.js'), 'utf8');
ok('route POST use', communityRouteSrc.includes("router.post('/creations/:id/use'"));
ok('route POST remix', communityRouteSrc.includes("router.post('/creations/:id/remix'"));
ok('materialize bumps uses_count', communityRouteSrc.includes('uses_count = uses_count + 1'));
ok('remix sets remixed_from_id on doc', communityRouteSrc.includes('remixed_from_id: row.id'));
ok('open returns app.html#file', communityRouteSrc.includes('app.html#file='));

const uiSrc = fs.readFileSync(path.join(root, 'community.html'), 'utf8');
ok('detail Use CTA', uiSrc.includes('id="btn-use"') && uiSrc.includes('Use template'));
ok('detail Remix CTA', uiSrc.includes('id="btn-remix"') && uiSrc.includes('Remix'));
ok('UI materialize redirects open', uiSrc.includes('window.location.href = r.open'));

const clientSrc = fs.readFileSync(path.join(root, 'js/more-api-client.js'), 'utf8');
ok('client community.use', clientSrc.includes('/use'));
ok('client community.remix', clientSrc.includes('/remix'));

const pubSrc = fs.readFileSync(path.join(root, 'js/library-publish.js'), 'utf8');
ok('publish carries remixed_from_id', pubSrc.includes('remixed_from_id'));

const syncSrc = fs.readFileSync(path.join(root, 'js/sync.js'), 'utf8');
ok('Sync room hash preserves file=', syncSrc.includes("if (map.file) parts.push('file='") && syncSrc.includes('races ApiBridge'));
const bridgeSrc = fs.readFileSync(path.join(root, 'js/api-bridge.js'), 'utf8');
ok('ApiBridge captures boot #file= before Sync', bridgeSrc.includes('_bootHashFileId') && bridgeSrc.includes('_clearFileHashKeepRoom'));

console.log('\n4) live DB + Use/Remix E2E');
(/** Initialize the test community module in its private scope. Accesses database state and accesses filesystem data. */ async function () {
  require('dotenv').config({ path: path.join(root, '.env') });
  if (!process.env.DATABASE_URL) {
    console.log('  SKIP live DB (no DATABASE_URL)');
    console.log('\n' + passed + ' passed');
    return;
  }

  // Auth bypass would collapse A/B into one user — force real JWT sessions for this test.
  process.env.more_AUTH_DISABLED = '0';

  const express = require('express');
  const db = require(path.join(root, 'src/lib/db'));
  const { writeCanvas, readCanvas, deleteCanvas } = require(path.join(root, 'src/lib/canvas'));
  const { sign } = require(path.join(root, 'src/lib/jwt'));

  await db.init();
  const tables = await db.all(
    `SELECT table_name FROM information_schema.tables
     WHERE table_schema = 'public'
       AND table_name IN ('creations','creation_likes','creation_saves','creation_comments','user_follows','creation_uses','creation_views')`
  );
  const names = new Set((tables || []).map(/** Select t.table name. */ t => t.table_name));
  ok('creations table live', names.has('creations'));
  ok('creation_likes live', names.has('creation_likes'));
  ok('user_follows live', names.has('user_follows'));
  ok('creation_views live', names.has('creation_views'));
  ok('creation_uses live', names.has('creation_uses'));

  const stamp = Date.now().toString(36);
  const userA = {
    id: uuidv4(),
    email: `lib-a-${stamp}@test.local`,
    username: `liba_${stamp}`.slice(0, 24),
    name: 'Lib Author',
  };
  const userB = {
    id: uuidv4(),
    email: `lib-b-${stamp}@test.local`,
    username: `libb_${stamp}`.slice(0, 24),
    name: 'Lib Remixer',
  };
  const ts = new Date().toISOString().replace('T', ' ').replace('Z', '');
  const createdFileIds = [];
  const creationIds = [];

  /** Compute issue token. Returns token. Accesses database state. */
  async function issueToken(userId) {
    const { token, jti, expiresAt } = sign(userId);
    await db.run(
      `INSERT INTO sessions (id, user_id, jwt_jti, expires_at, created_at) VALUES (?,?,?,?,?)`,
      [uuidv4(), userId, jti, expiresAt, ts]
    );
    return token;
  }

  /** Clean up the supplied value. Accesses database state. */
  async function cleanup() {
    for (const cid of creationIds) {
      try { storage.deleteSnapshot(cid); } catch (_) {}
      try { await db.run(`DELETE FROM creation_uses WHERE creation_id = ?`, [cid]); } catch (_) {}
      try { await db.run(`DELETE FROM creation_views WHERE creation_id = ?`, [cid]); } catch (_) {}
      try { await db.run(`DELETE FROM creation_likes WHERE creation_id = ?`, [cid]); } catch (_) {}
      try { await db.run(`DELETE FROM creation_saves WHERE creation_id = ?`, [cid]); } catch (_) {}
      try { await db.run(`DELETE FROM creation_comments WHERE creation_id = ?`, [cid]); } catch (_) {}
      try { await db.run(`DELETE FROM creations WHERE id = ?`, [cid]); } catch (_) {}
    }
    for (const fid of createdFileIds) {
      try { await deleteCanvas(fid); } catch (_) {}
      try { await db.run(`DELETE FROM files WHERE id = ?`, [fid]); } catch (_) {}
    }
    for (const u of [userA, userB]) {
      try { await db.run(`DELETE FROM user_follows WHERE follower_id = ? OR following_id = ?`, [u.id, u.id]); } catch (_) {}
      try { await db.run(`DELETE FROM sessions WHERE user_id = ?`, [u.id]); } catch (_) {}
      try { await db.run(`DELETE FROM users WHERE id = ?`, [u.id]); } catch (_) {}
    }
  }

  try {
    for (const u of [userA, userB]) {
      await db.run(
        `INSERT INTO users (id, email, name, username, email_verified, plan, created_at, updated_at)
         VALUES (?,?,?,?,1,'pro',?,?)`,
        [u.id, u.email, u.name, u.username, ts, ts]
      );
    }

    const sourceFileId = uuidv4();
    createdFileIds.push(sourceFileId);
    await db.run(
      `INSERT INTO files (id, owner_id, name, kind, created_at, updated_at) VALUES (?,?,?,?,?,?)`,
      [sourceFileId, userA.id, 'IA Step5 Source', 'design', ts, ts]
    );
    const marker = 'step5-marker-' + stamp;
    await writeCanvas(sourceFileId, {
      version: 3,
      pages: [{ id: 'p1', name: 'Page 1' }],
      elements: { e1: { id: 'e1', type: 'text', content: marker } },
      layerOrder: ['e1'],
      fileName: 'IA Step5 Source',
    });

    const app = express();
    app.use(express.json({ limit: '5mb' }));
    app.use('/community', communityRoutes);
    // Admin content router is mounted bare here — the /admin security chain is
    // exercised separately; this covers the Library moderation handlers.
    app.use('/admin/content', require(path.join(root, 'src/routes/adminContent')));
    const server = await new Promise(/** Connect completion and rejection for the test community promise. */ (resolve) => {
      const s = app.listen(0, '127.0.0.1', /** Complete app.listen; resolve the supplied value. */ () => resolve(s));
    });
    const baseUrl = `http://127.0.0.1:${server.address().port}`;

    const tokenA = await issueToken(userA.id);
    const tokenB = await issueToken(userB.id);

    const pub = await request(baseUrl, 'POST', '/community/creations', {
      token: tokenA,
      body: {
        title: 'Step5 Template ' + stamp,
        description: 'Use/Remix E2E',
        category: 'Website',
        tags: ['e2e'],
        is_showcase: true,
        is_template: true,
        is_remixable: true,
        visibility: 'public',
        source_type: 'design_file',
        source_id: sourceFileId,
        snapshot: await readCanvas(sourceFileId),
      },
    });
    ok('publish 201', pub.status === 201);
    ok('publish returns creation id', !!(pub.data.creation && pub.data.creation.id));
    const creationId = pub.data.creation.id;
    creationIds.push(creationId);
    ok('published as template', !!pub.data.creation.is_template);
    ok('published remixable', !!pub.data.creation.is_remixable);

    const used = await request(baseUrl, 'POST', `/community/creations/${creationId}/use`, {
      token: tokenB,
      body: { name: 'Used from Library' },
    });
    ok('use 201', used.status === 201);
    ok('use returns file id', !!(used.data.file && used.data.file.id));
    ok('use open is app.html#file', used.data.open === `app.html#file=${used.data.file.id}`);
    createdFileIds.push(used.data.file.id);

    const usedCanvas = await readCanvas(used.data.file.id);
    ok('use canvas has marker', !!(usedCanvas && usedCanvas.elements && usedCanvas.elements.e1
      && usedCanvas.elements.e1.content === marker));

    const afterUse = await db.get(`SELECT uses_count, remixes_count FROM creations WHERE id = ?`, [creationId]);
    ok('uses_count bumped', Number(afterUse.uses_count) === 1);

    const remixed = await request(baseUrl, 'POST', `/community/creations/${creationId}/remix`, {
      token: tokenB,
      body: { name: 'Remix from Library' },
    });
    ok('remix 201', remixed.status === 201);
    ok('remix open is app.html#file', remixed.data.open === `app.html#file=${remixed.data.file.id}`);
    createdFileIds.push(remixed.data.file.id);

    const remixCanvas = await readCanvas(remixed.data.file.id);
    ok(
      'remix attribution on canvas',
      !!(remixCanvas && remixCanvas.community && remixCanvas.community.remixed_from_id === creationId)
    );

    const afterRemix = await db.get(`SELECT uses_count, remixes_count FROM creations WHERE id = ?`, [creationId]);
    ok('remixes_count bumped', Number(afterRemix.remixes_count) === 1);

    const useRow = await db.get(
      `SELECT action FROM creation_uses WHERE creation_id = ? AND user_id = ? AND action = 'use'`,
      [creationId, userB.id]
    );
    ok('creation_uses row for use', !!(useRow && useRow.action === 'use'));

    // Showcase-only cannot be Used
    const showcaseOnlyId = uuidv4();
    creationIds.push(showcaseOnlyId);
    const snapPath = storage.writeSnapshot(showcaseOnlyId, { version: 3, elements: {}, layerOrder: [] });
    await db.run(
      `INSERT INTO creations (
        id, author_id, source_type, source_id, snapshot_path,
        title, description, cover_url, category, tags,
        is_showcase, is_template, is_remixable, is_asset, is_portfolio,
        visibility, status, remixed_from_id,
        likes_count, saves_count, comments_count, views_count, uses_count, remixes_count,
        created_at, updated_at, published_at
      ) VALUES (?,?,?,?,?,?,?,?,?,?,1,0,0,0,0,'public','published',NULL,0,0,0,0,0,0,?,?,?)`,
      [
        showcaseOnlyId, userA.id, 'design_file', sourceFileId, snapPath,
        'Showcase only', '', '', 'Other', '[]',
        ts, ts, ts,
      ]
    );
    const rejectUse = await request(baseUrl, 'POST', `/community/creations/${showcaseOnlyId}/use`, {
      token: tokenB,
      body: {},
    });
    ok('non-template use rejected', rejectUse.status === 400);

    console.log('\n5) social + My Library manage');
    const like = await request(baseUrl, 'POST', `/community/creations/${creationId}/like`, {
      token: tokenB,
      body: {},
    });
    ok('like toggles on', like.status === 200 && like.data.liked === true);

    const save = await request(baseUrl, 'POST', `/community/creations/${creationId}/save`, {
      token: tokenB,
      body: {},
    });
    ok('save toggles on', save.status === 200 && save.data.saved === true);

    const comment = await request(baseUrl, 'POST', `/community/creations/${creationId}/comments`, {
      token: tokenB,
      body: { body: 'Great template!' },
    });
    ok('comment posted', comment.status === 201 || comment.status === 200);
    ok('comment has body', !!(comment.data.comment && comment.data.comment.body === 'Great template!'));
    const commentId = comment.data.comment && comment.data.comment.id;

    const follow = await request(baseUrl, 'POST', `/community/users/${encodeURIComponent(userA.username)}/follow`, {
      token: tokenB,
      body: {},
    });
    ok('follow author', follow.status === 200 && follow.data.following === true);

    const followingFeed = await request(baseUrl, 'GET', '/community/feed?following=1', { token: tokenB });
    ok(
      'following feed includes creation',
      followingFeed.status === 200 &&
        (followingFeed.data.creations || []).some(/** Match c.id to creation id. */ (c) => c.id === creationId)
    );

    const savedFeed = await request(baseUrl, 'GET', '/community/feed?saved=1', { token: tokenB });
    ok(
      'saved feed includes creation',
      savedFeed.status === 200 &&
        (savedFeed.data.creations || []).some(/** Match c.id to creation id. */ (c) => c.id === creationId)
    );

    const profile = await request(baseUrl, 'GET', `/community/users/${encodeURIComponent(userA.username)}`, {
      token: tokenB,
    });
    ok('profile loads', profile.status === 200 && profile.data.user.username === userA.username);
    ok('profile shows follower', Number(profile.data.user.followers_count) >= 1);
    ok('profile is_following', profile.data.user.is_following === true);

    const detail1 = await request(baseUrl, 'GET', `/community/creations/${creationId}`, { token: tokenB });
    ok('detail view increments', detail1.status === 200 && Number(detail1.data.creation.views_count) >= 1);
    const viewsAfterFirst = Number(detail1.data.creation.views_count);
    const detail2 = await request(baseUrl, 'GET', `/community/creations/${creationId}`, { token: tokenB });
    ok(
      'detail view once per day',
      detail2.status === 200 && Number(detail2.data.creation.views_count) === viewsAfterFirst
    );

    const patched = await request(baseUrl, 'PATCH', `/community/creations/${creationId}`, {
      token: tokenA,
      body: {
        title: 'Step5 Renamed ' + stamp,
        description: 'Updated meta',
        is_showcase: true,
        is_template: true,
        is_remixable: true,
        is_portfolio: true,
      },
    });
    ok('owner can edit meta', patched.status === 200 && patched.data.creation.title.indexOf('Renamed') >= 0);
    ok('portfolio flag set', !!patched.data.creation.is_portfolio);

    await writeCanvas(sourceFileId, {
      version: 3,
      pages: [{ id: 'p1', name: 'Page 1' }],
      elements: { e1: { id: 'e1', type: 'text', content: marker + '-updated' } },
      layerOrder: ['e1'],
      fileName: 'IA Step5 Source',
    });
    const refreshed = await request(baseUrl, 'PATCH', `/community/creations/${creationId}`, {
      token: tokenA,
      body: { update_snapshot: true },
    });
    ok('update_snapshot 200', refreshed.status === 200);
    const snapAfter = storage.readSnapshot(refreshed.data.creation.id) ||
      storage.readSnapshot((await db.get(`SELECT snapshot_path FROM creations WHERE id = ?`, [creationId])).snapshot_path);
    ok(
      'snapshot refreshed from source',
      !!(snapAfter && snapAfter.elements && snapAfter.elements.e1
        && String(snapAfter.elements.e1.content).includes('-updated'))
    );

    const meList = await request(baseUrl, 'GET', '/community/me', { token: tokenA });
    ok(
      'me includes creation',
      meList.status === 200 && (meList.data.creations || []).some(/** Match c.id to creation id. */ (c) => c.id === creationId)
    );

    const uiSrc2 = fs.readFileSync(path.join(root, 'community.html'), 'utf8');
    ok('UI has My Library manage', uiSrc2.includes('Update published') && uiSrc2.includes('Unpublish'));
    ok('UI has feed like/save', uiSrc2.includes('data-act="like"') && uiSrc2.includes('data-act="save"'));
    ok('UI has #me route', uiSrc2.includes("h === 'me'"));
    ok('UI creators strip', uiSrc2.includes('c-creators') && uiSrc2.includes('/community/creators'));
    ok('UI portfolio filter', uiSrc2.includes('p-filter-portfolio') && uiSrc2.includes('portfolio=1'));
    const profileSrc = fs.readFileSync(path.join(root, 'profile.html'), 'utf8');
    ok('profile has username field', profileSrc.includes('field-username'));

    console.log('\n6) discovery + Studio→Readly');
    ok('meta exposes 7d window', constants.TRENDING_WINDOW_DAYS === 7);
    ok('meta public trending_window_days', constants.publicMeta().trending_window_days === 7);

    // Quiet newer creation vs engaged older — trending should prefer engaged
    const quietId = uuidv4();
    creationIds.push(quietId);
    const quietSnap = storage.writeSnapshot(quietId, { version: 3, elements: {}, layerOrder: [] });
    const futureTs = new Date(Date.now() + 120 * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z');
    await db.run(
      `INSERT INTO creations (
        id, author_id, source_type, source_id, snapshot_path,
        title, description, cover_url, category, tags,
        is_showcase, is_template, is_remixable, is_asset, is_portfolio,
        visibility, status, remixed_from_id,
        likes_count, saves_count, comments_count, views_count, uses_count, remixes_count,
        created_at, updated_at, published_at
      ) VALUES (?,?,?,?,?,?,?,?,?,?,1,0,0,0,0,'public','published',NULL,0,0,0,0,0,0,?,?,?)`,
      [
        quietId, userA.id, 'design_file', sourceFileId, quietSnap,
        'Quiet Newer ' + stamp, '', '', 'Other', '[]',
        futureTs, futureTs, futureTs,
      ]
    );

    const recentFeed = await request(baseUrl, 'GET', '/community/feed?sort=recent&limit=10', { token: tokenB });
    const trendFeed = await request(baseUrl, 'GET', '/community/feed?sort=trending&limit=10', { token: tokenB });
    ok('recent feed 200', recentFeed.status === 200);
    ok('trending feed 200', trendFeed.status === 200);
    ok(
      'trending meta has window',
      trendFeed.data.meta && trendFeed.data.meta.trending_window_days === 7
    );
    const recentIds = (recentFeed.data.creations || []).map(/** Select c.id. */ (c) => c.id);
    const trendIds = (trendFeed.data.creations || []).map(/** Select c.id. */ (c) => c.id);
    const recentQuietIdx = recentIds.indexOf(quietId);
    const recentEngagedIdx = recentIds.indexOf(creationId);
    const trendQuietIdx = trendIds.indexOf(quietId);
    const trendEngagedIdx = trendIds.indexOf(creationId);
    ok('both creations in recent feed', recentQuietIdx >= 0 && recentEngagedIdx >= 0);
    ok(
      'recent prefers quieter newer when both present',
      recentQuietIdx < recentEngagedIdx
    );
    ok(
      'trending prefers engaged over quiet',
      trendEngagedIdx >= 0 && (trendQuietIdx < 0 || trendEngagedIdx < trendQuietIdx)
    );
    ok(
      'trending order differs from recent',
      recentQuietIdx !== trendQuietIdx || recentEngagedIdx !== trendEngagedIdx
    );

    const creators = await request(baseUrl, 'GET', '/community/creators?limit=8', { token: tokenB });
    ok('creators 200', creators.status === 200);
    ok(
      'creators includes author A',
      (creators.data.creators || []).some(/** Match c.username to user a.username. */ (c) => c.username === userA.username)
    );

    const portfolio = await request(
      baseUrl,
      'GET',
      `/community/users/${encodeURIComponent(userA.username)}?portfolio=1`,
      { token: tokenB }
    );
    ok('portfolio filter 200', portfolio.status === 200);
    ok(
      'portfolio only portfolio pieces',
      (portfolio.data.creations || []).length >= 1 &&
        (portfolio.data.creations || []).every(/** Select c.is portfolio. */ (c) => c.is_portfolio)
    );

    // Studio source_type Use opens studio.html
    const megFileId = uuidv4();
    createdFileIds.push(megFileId);
    await db.run(
      `INSERT INTO files (id, owner_id, name, kind, created_at, updated_at) VALUES (?,?,?,?,?,?)`,
      [megFileId, userA.id, 'Meg Source', 'studio', ts, ts]
    );
    const megId = uuidv4();
    creationIds.push(megId);
    const megSnap = storage.writeSnapshot(megId, {
      product: 'studio',
      version: 3,
      pages: [{ id: 'p1', name: 'Cover', blocks: [] }],
      issue: { publication: 'E2E Mag' },
    });
    await db.run(
      `INSERT INTO creations (
        id, author_id, source_type, source_id, snapshot_path,
        title, description, cover_url, category, tags,
        is_showcase, is_template, is_remixable, is_asset, is_portfolio,
        visibility, status, remixed_from_id,
        likes_count, saves_count, comments_count, views_count, uses_count, remixes_count,
        created_at, updated_at, published_at
      ) VALUES (?,?,?,?,?,?,?,?,?,?,1,1,0,0,0,'public','published',NULL,0,0,0,0,0,0,?,?,?)`,
      [
        megId, userA.id, 'studio', megFileId, megSnap,
        'Meg Template ' + stamp, '', '', 'Magazine', '[]',
        ts, ts, ts,
      ]
    );
    const megUse = await request(baseUrl, 'POST', `/community/creations/${megId}/use`, {
      token: tokenB,
      body: {},
    });
    ok('studio use 201', megUse.status === 201);
    ok(
      'studio use opens studio.html',
      megUse.data.open === `studio.html#file=${megUse.data.file.id}`
    );
    if (megUse.data.file && megUse.data.file.id) createdFileIds.push(megUse.data.file.id);

    const studioHtml = fs.readFileSync(path.join(root, 'studio.html'), 'utf8');
    ok('Studio offers general design export', studioHtml.includes('id="btn-export"'));
    ok('Studio does not expose edition publishing', !studioHtml.includes('Publish to Readly'));

    console.log('\n7) hardening — rate limits, admin remove, payload');
    ok('rate limit actions cover writes',
      ['publish', 'comment', 'reaction', 'follow', 'materialize'].every(/** Check membership in rate limit.actions. */ a => rateLimit.ACTIONS.includes(a)));
    ok('publish route rate-limited', communityRouteSrc.includes("rateLimit.limit('publish')"));
    ok('comment route rate-limited', communityRouteSrc.includes("rateLimit.limit('comment')"));
    ok('follow route rate-limited', communityRouteSrc.includes("rateLimit.limit('follow')"));
    ok('use/remix rate-limited', communityRouteSrc.includes("rateLimit.limit('materialize')"));

    // Live 429: shrink the comment window, then overshoot it
    process.env.COMMUNITY_RATE_COMMENT_MAX = '2';
    await rateLimit.reset('comment');
    const burst = [];
    for (let i = 0; i < 3; i++) {
      burst.push(await request(baseUrl, 'POST', `/community/creations/${creationId}/comments`, {
        token: tokenB,
        body: { body: 'burst ' + i },
      }));
    }
    ok('first two comments accepted', burst[0].status === 201 && burst[1].status === 201);
    ok('third comment rate-limited 429', burst[2].status === 429);
    ok('429 carries RATE_LIMITED code', burst[2].data.code === 'RATE_LIMITED');
    ok('429 carries retry_after_seconds', Number(burst[2].data.retry_after_seconds) > 0);
    delete process.env.COMMUNITY_RATE_COMMENT_MAX;
    await rateLimit.reset();

    // Feed payload stays small — snapshot path never leaves the API
    const payloadFeed = await request(baseUrl, 'GET', '/community/feed?limit=10', { token: tokenB });
    ok('feed 200', payloadFeed.status === 200);
    ok(
      'feed omits snapshot_path',
      (payloadFeed.data.creations || []).every(/** Match c.snapshot path to undefined. */ c => c.snapshot_path === undefined)
    );
    ok(
      'feed payload has no snapshot blob',
      !JSON.stringify(payloadFeed.data).includes('snapshot_path')
    );
    const feedEntry = (payloadFeed.data.creations || []).find(/** Match c.id to creation id. */ c => c.id === creationId);
    ok('batched viewer flags preserved liked', !!(feedEntry && feedEntry.liked));
    ok('batched viewer flags preserved saved', !!(feedEntry && feedEntry.saved));
    ok('batched viewer flags preserved following', !!(feedEntry && feedEntry.following_author));

    // Admin soft-remove + restore
    const adminList = await request(baseUrl, 'GET', '/admin/content/creations?status=published');
    ok('admin creations list 200', adminList.status === 200);
    ok(
      'admin list includes creation',
      (adminList.data.creations || []).some(/** Match c.id to creation id. */ c => c.id === creationId)
    );

    const adminRemove = await request(baseUrl, 'PATCH', `/admin/content/creations/${creationId}`, {
      body: { status: 'removed' },
    });
    ok('admin soft-remove 200', adminRemove.status === 200);
    ok('admin soft-remove marks removed', adminRemove.data.creation.removed === true);
    const removedFeed = await request(baseUrl, 'GET', '/community/feed?limit=20', { token: tokenB });
    ok(
      'removed creation drops out of feed',
      !(removedFeed.data.creations || []).some(/** Match c.id to creation id. */ c => c.id === creationId)
    );

    const adminRestore = await request(baseUrl, 'PATCH', `/admin/content/creations/${creationId}`, {
      body: { status: 'published' },
    });
    ok('admin restore 200', adminRestore.status === 200);
    ok('admin restore clears removed', adminRestore.data.creation.removed === false);
    ok('admin rejects bad status',
      (await request(baseUrl, 'PATCH', `/admin/content/creations/${creationId}`, {
        body: { status: 'nonsense' },
      })).status === 400);

    // Admin comment hide
    const beforeHide = await request(baseUrl, 'GET', `/community/creations/${creationId}/comments`, { token: tokenB });
    const hadComment = (beforeHide.data.comments || []).some(/** Match c.id to comment id. */ c => c.id === commentId);
    ok('comment visible before hide', hadComment);
    const hide = await request(baseUrl, 'PATCH', `/admin/content/creations/comments/${commentId}`, {
      body: { hidden: true },
    });
    ok('admin hide comment 200', hide.status === 200 && hide.data.hidden === true);
    const afterHide = await request(baseUrl, 'GET', `/community/creations/${creationId}/comments`, { token: tokenB });
    ok(
      'hidden comment excluded',
      !(afterHide.data.comments || []).some(/** Match c.id to comment id. */ c => c.id === commentId)
    );

    const adminUiSrc = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
    ok('admin UI has Library tab', adminUiSrc.includes("switchContentTab('library'"));
    ok('admin UI loads creations', adminUiSrc.includes('/admin/content/creations'));

    const unpub = await request(baseUrl, 'DELETE', `/community/creations/${creationId}`, { token: tokenA });
    ok('unpublish ok', unpub.status === 200 && unpub.data.ok === true);
    const gone = await request(baseUrl, 'GET', `/community/creations/${creationId}`, { token: tokenB });
    ok('unpublished hidden from others', gone.status === 404);

    await new Promise(/** Connect completion and rejection for the test community promise. */ (resolve) => server.close(resolve));
  } finally {
    await cleanup();
  }

  console.log('\n' + passed + ' passed');
  process.exit(0);
})().catch(/** Handle a rejected test community operation; run process.exit. */ err => {
  console.error(err);
  process.exit(1);
});
