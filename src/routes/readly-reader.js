/**
 * routes/readly-reader.js — Readly reader API (feed, library, search, AI)
 *
 * GET  /reader/feed
 * GET  /reader/search
 * GET  /reader/brief
 * GET  /reader/recommendations
 * GET  /reader/continue
 * PUT  /reader/progress
 * GET  /reader/history
 * GET  /reader/saves
 * POST /reader/saves/toggle
 * GET  /reader/follows
 * POST /reader/follows/toggle
 * GET  /reader/interests
 * PUT  /reader/interests
 * GET  /reader/searches/recent
 * POST /reader/searches
 * GET  /reader/prefs
 * PUT  /reader/prefs
 * POST /reader/ai/summary
 * POST /reader/ai/ask
 */

'use strict';

const express = require('express');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const reader = require('../lib/readlyReader');
const cloudflareAi = require('../lib/cloudflareAi');

const router = express.Router();

/** Compute ai ready. Returns the result of cloudflareAi.configured. */
function aiReady() {
  return cloudflareAi.configured();
}

/** Compute call ai. Returns text from out. */
async function callAi(system, userMessage, maxTokens) {
  const out = await cloudflareAi.complete({
    system: system,
    messages: [{ role: 'user', content: userMessage }],
    max_tokens: maxTokens || 800,
  });
  return out.text;
}

router.get('/feed', optionalAuth, /** Handle GET /feed requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const feed = await reader.getFeed(req.user?.id || null);
    res.json(feed);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/brief', optionalAuth, /** Handle GET /brief requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const feed = await reader.getFeed(req.user?.id || null);
    res.json({ items: feed.brief, date: new Date().toISOString().slice(0, 10) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/recommendations', requireAuth, /** Handle GET /recommendations requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const items = await reader.getRecommendations(req.user.id);
    res.json({ recommendations: items });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/search', optionalAuth, /** Handle GET /search requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const opts = {
      query: req.query.q || req.query.query || '',
      period: req.query.period || '',
      sort: req.query.sort || 'new',
      limit: req.query.limit,
    };
    const type = req.query.type || 'editions';
    if (type === 'publications') {
      const publications = await reader.searchPublications(opts);
      return res.json({ publications, editions: [] });
    }
    const editions = await reader.searchEditions(opts);
    const publications = await reader.searchPublications(opts);
    if (req.user && opts.query) await reader.addRecentSearch(req.user.id, opts.query);
    res.json({ editions, publications, query: opts.query });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/continue', requireAuth, /** Handle GET /continue requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const items = await reader.getContinueReading(req.user.id, parseInt(req.query.limit, 10) || 20);
    res.json({ continue_reading: items });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/progress', requireAuth, /** Handle PUT /progress requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const body = req.body || {};
    const pub = body.publication_slug || body.pub;
    const edition = body.edition_slug || body.edition;
    if (!pub || !edition) return res.status(400).json({ error: 'publication_slug and edition_slug required' });
    const item = await reader.upsertProgress(req.user.id, pub, edition, body);
    res.json({ progress: item });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/history', requireAuth, /** Handle GET /history requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const history = await reader.getHistory(req.user.id, parseInt(req.query.limit, 10) || 50);
    res.json({ history });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/saves', requireAuth, /** Handle GET /saves requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const saves = await reader.getSaves(req.user.id);
    res.json({ saves });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/saves/toggle', requireAuth, /** Handle POST /saves/toggle requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const body = req.body || {};
    const pub = body.publication_slug || body.pub;
    const edition = body.edition_slug || body.edition;
    if (!pub || !edition) return res.status(400).json({ error: 'publication_slug and edition_slug required' });
    const result = await reader.toggleSave(req.user.id, pub, edition);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/follows', requireAuth, /** Handle GET /follows requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const follows = await reader.getFollows(req.user.id);
    res.json({ follows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/follows/toggle', requireAuth, /** Handle POST /follows/toggle requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const slug = (req.body && req.body.publication_slug) || req.body?.slug;
    if (!slug) return res.status(400).json({ error: 'publication_slug required' });
    const result = await reader.toggleFollow(req.user.id, slug);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/interests', requireAuth, /** Handle GET /interests requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const topics = await reader.getInterests(req.user.id);
    res.json({ topics });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/interests', requireAuth, /** Handle PUT /interests requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const topics = await reader.setInterests(req.user.id, req.body?.topics || []);
    res.json({ topics });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/searches/recent', requireAuth, /** Handle GET /searches/recent requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const searches = await reader.getRecentSearches(req.user.id);
    res.json({ searches });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/searches', requireAuth, /** Handle POST /searches requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const searches = await reader.addRecentSearch(req.user.id, req.body?.query || '');
    res.json({ searches });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/prefs', requireAuth, /** Handle GET /prefs requests. Writes the HTTP response. */ async (req, res) => {
  try {
    res.json({ prefs: await reader.getReaderPrefs(req.user.id) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/prefs', requireAuth, /** Handle PUT /prefs requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const prefs = await reader.setReaderPrefs(req.user.id, req.body || {});
    res.json({ prefs });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/topics', /** Handle GET /topics requests. Writes the HTTP response. */ (_req, res) => {
  res.json({ topics: reader.TOPIC_LABELS });
});

router.post('/migrate', requireAuth, /** Handle POST /migrate requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const result = await reader.importLocalData(req.user.id, req.body || {});
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/taste', requireAuth, /** Handle GET /taste requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const profile = await reader.getTasteProfile(req.user.id);
    res.json({ taste: profile });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/favorites', requireAuth, /** Handle GET /favorites requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const pubs = await reader.getCatalogPublications();
    const result = await reader.getFavoriteReads(req.user.id, pubs, parseInt(req.query.limit, 10) || 8);
    res.json({ favorites: result.items, taste: result.taste });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/ai/summary', requireAuth, /** Handle POST /ai/summary requests. Writes the HTTP response. */ async (req, res) => {
  if (!aiReady()) return res.status(503).json({ error: cloudflareAi.missingConfigError() });
  try {
    const pub = req.body?.publication_slug;
    const edition = req.body?.edition_slug;
    if (!pub || !edition) return res.status(400).json({ error: 'publication_slug and edition_slug required' });
    const data = await reader.getEditionPlainText(pub, edition);
    if (!data || !data.text) return res.status(404).json({ error: 'No readable text in this edition' });
    const summary = await callAi(
      'You summarize magazine and newspaper editions for busy readers. Write 3-5 bullet points, under 120 words total. Be factual.',
      'Summarize this edition:\n\n' + data.text.slice(0, 10000),
      500
    );
    res.json({ summary, edition: data.edition });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

router.post('/ai/ask', requireAuth, /** Handle POST /ai/ask requests. Writes the HTTP response. */ async (req, res) => {
  if (!aiReady()) return res.status(503).json({ error: cloudflareAi.missingConfigError() });
  try {
    const pub = req.body?.publication_slug;
    const edition = req.body?.edition_slug;
    const question = String(req.body?.question || '').trim();
    if (!pub || !edition || !question) {
      return res.status(400).json({ error: 'publication_slug, edition_slug, and question required' });
    }
    const data = await reader.getEditionPlainText(pub, edition);
    if (!data || !data.text) return res.status(404).json({ error: 'No readable text in this edition' });
    const answer = await callAi(
      'You help readers understand magazine and newspaper content. Answer clearly and concisely using only the provided text.',
      'Edition text:\n' + data.text.slice(0, 10000) + '\n\nQuestion: ' + question,
      900
    );
    res.json({ answer, edition: data.edition });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

module.exports = router;
