/**
 * research.js — Writer Phase 5.
 * Thin Crossref / OpenAlex / DOI proxy. Verify on the server. Never invent citations.
 */

const express = require('express');
const { requireAuth, blockImpersonateWrites } = require('../middleware/auth');
const WriterResearch = require('../../js/writer/research.js');

const router = express.Router();
router.use(requireAuth);
router.use(blockImpersonateWrites);

const MAILTO = process.env.RESEARCH_MAILTO || 'hello@more.app';
const UA = 'moreWriter/1.0 (mailto:' + MAILTO + ')';

/** Read json. Returns an object containing ok, status, data. Performs a network request. */
async function getJson(url) {
  const upstream = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': UA,
    },
  });
  const data = await upstream.json().catch(/** Handle a rejected get json operation. */ () => ({}));
  return { ok: upstream.ok, status: upstream.status, data };
}

router.get('/search', /** Handle GET /search requests. Writes the HTTP response. */ async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.status(400).json({ error: 'q is required' });
  if (q.length > 400) return res.status(400).json({ error: 'Query is too long' });

  try {
    const query = encodeURIComponent(q);
    const [crossref, openalex] = await Promise.all([
      getJson('https://api.crossref.org/works?query=' + query + '&rows=8'),
      getJson('https://api.openalex.org/works?search=' + query + '&per_page=8&mailto=' + encodeURIComponent(MAILTO)),
    ]);

    const results = [];
    const items = (crossref.ok && crossref.data && crossref.data.message && crossref.data.message.items) || [];
    items.forEach(/** Apply WriterResearch.fromCrossrefWork to this entry. */ function (work) {
      const c = WriterResearch.fromCrossrefWork(work);
      if (c && c.doi && c.title) results.push(c);
    });
    const oitems = (openalex.ok && openalex.data && openalex.data.results) || [];
    oitems.forEach(/** Apply WriterResearch.fromOpenAlexWork to this entry. */ function (work) {
      const c = WriterResearch.fromOpenAlexWork(work);
      if (c && c.doi && c.title) results.push(c);
    });

    res.json({
      results: WriterResearch.dedupeCandidates(results),
      verified: false,
      note: 'These are search hits only. Verify a DOI before inserting a citation.',
    });
  } catch (err) {
    console.error('[research/search]', err.message);
    res.status(502).json({ error: 'Catalog search failed' });
  }
});

router.get('/verify', /** Handle GET /verify requests. Writes the HTTP response. */ async (req, res) => {
  const doi = WriterResearch.normalizeDoi(req.query.doi);
  const quote = String(req.query.quote || '');
  if (!doi) return res.status(400).json({ error: 'doi is required' });

  try {
    let source = null;
    const cr = await getJson('https://api.crossref.org/works/' + encodeURIComponent(doi));
    if (cr.ok && cr.data && cr.data.message) {
      source = WriterResearch.fromCrossrefWork(cr.data.message);
    }
    if (!source || !source.title) {
      const oa = await getJson(
        'https://api.openalex.org/works/https://doi.org/' + encodeURIComponent(doi) + '?mailto=' + encodeURIComponent(MAILTO)
      );
      if (oa.ok && oa.data) source = WriterResearch.fromOpenAlexWork(oa.data);
    }
    if (!source || !source.doi || !source.title) {
      return res.status(404).json({
        ok: false,
        verified: false,
        error: 'DOI did not resolve in Crossref or OpenAlex.',
      });
    }
    source = WriterResearch.markVerified(source);
    const quoteResult = quote ? WriterResearch.quoteCheck(quote, source.abstract) : { checked: false, matched: false, reason: 'DOI verified. No quote was sent to check.' };
    res.json({
      ok: true,
      verified: true,
      source: source,
      quoteCheck: quoteResult,
    });
  } catch (err) {
    console.error('[research/verify]', err.message);
    res.status(502).json({ error: 'DOI verify failed' });
  }
});

module.exports = router;
