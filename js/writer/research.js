/**
 * writer/research.js — Citations from Crossref / OpenAlex. Never invent sources.
 */
const WriterResearch = (/** Initialize the research module in its private scope. */ () => {
  'use strict';

  /** Normalize doi. Returns the result of d.replace.toLowerCase. */
  function normalizeDoi(s) {
    let d = String(s || '').trim();
    d = d.replace(/^https?:\/\/(dx\.)?doi\.org\//i, '');
    d = d.replace(/^doi:\s*/i, '');
    return d.replace(/\s+/g, '').toLowerCase();
  }

  /** Compute source id from doi. Returns the value selected by the condition. */
  function sourceIdFromDoi(doi) {
    const d = normalizeDoi(doi);
    return d ? ('src-' + d.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')) : '';
  }

  /** Compute year from parts. Returns the value selected by the condition. */
  function yearFromParts(parts) {
    if (!parts || !parts.length) return null;
    const y = Number(parts[0]);
    return y > 1000 && y < 3000 ? y : null;
  }

  /** Compute authors from crossref. Returns a derived array. */
  function authorsFromCrossref(list) {
    return (list || []).map(/** Build a result with family, given. */ function (a) {
      return {
        family: String(a.family || a.name || '').trim(),
        given: String(a.given || '').trim(),
      };
    }).filter(/** Select a.family. */ function (a) { return a.family; });
  }

  /** Compute authors from open alex. Returns a derived array. */
  function authorsFromOpenAlex(authorships) {
    return (authorships || []).map(/** Build a result with family, given. */ function (a) {
      const name = (a.author && a.author.display_name) || '';
      const parts = String(name).trim().split(/\s+/);
      const family = parts.length ? parts[parts.length - 1] : '';
      const given = parts.slice(0, -1).join(' ');
      return { family: family, given: given };
    }).filter(/** Select a.family. */ function (a) { return a.family; });
  }

  /** Compute first string. Returns the result of String.trim. */
  function firstString(v) {
    if (Array.isArray(v)) return String(v[0] || '').trim();
    return String(v || '').trim();
  }

  /** Compute strip abstract. Returns the result of String.replace.replace.replace.replace.trim. */
  function stripAbstract(s) {
    return String(s || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /** Compute reconstruct open alex abstract. Returns the result of slots.filter.join. */
  function reconstructOpenAlexAbstract(inverted) {
    if (!inverted || typeof inverted !== 'object') return '';
    const slots = [];
    Object.keys(inverted).forEach(/** Apply forEach to this entry. */ function (word) {
      (inverted[word] || []).forEach(/** Update slots.i from the current entry. */ function (i) {
        slots[i] = word;
      });
    });
    return slots.filter(Boolean).join(' ');
  }

  /** Compute candidate. Returns an object containing id, doi, title, authors, year, container. */
  function candidate(fields) {
    const doi = normalizeDoi(fields.doi);
    return {
      id: fields.id || sourceIdFromDoi(doi) || ('src-' + Date.now().toString(36)),
      doi: doi,
      title: String(fields.title || '').trim(),
      authors: Array.isArray(fields.authors) ? fields.authors : [],
      year: fields.year == null ? null : Number(fields.year) || null,
      container: String(fields.container || '').trim(),
      url: String(fields.url || (doi ? ('https://doi.org/' + doi) : '')).trim(),
      abstract: stripAbstract(fields.abstract || ''),
      provider: fields.provider || 'crossref',
      verified: false,
      verifiedAt: null,
    };
  }

  /** Convert from crossref work. Returns the result of candidate. */
  function fromCrossrefWork(work) {
    if (!work || typeof work !== 'object') return null;
    const doi = work.DOI || work.doi;
    const issued = work.issued && work.issued['date-parts'] && work.issued['date-parts'][0];
    const created = work.created && work.created['date-parts'] && work.created['date-parts'][0];
    return candidate({
      doi: doi,
      title: firstString(work.title),
      authors: authorsFromCrossref(work.author),
      year: yearFromParts(issued) || yearFromParts(created),
      container: firstString(work['container-title']),
      url: work.URL || (doi ? ('https://doi.org/' + doi) : ''),
      abstract: work.abstract || '',
      provider: 'crossref',
    });
  }

  /** Convert from open alex work. Returns the result of candidate. */
  function fromOpenAlexWork(work) {
    if (!work || typeof work !== 'object') return null;
    const doi = work.doi || '';
    const loc = work.primary_location && work.primary_location.source;
    return candidate({
      doi: doi,
      title: work.display_name || work.title || '',
      authors: authorsFromOpenAlex(work.authorships),
      year: work.publication_year || null,
      container: (loc && loc.display_name) || '',
      url: doi ? ('https://doi.org/' + normalizeDoi(doi)) : (work.id || ''),
      abstract: reconstructOpenAlexAbstract(work.abstract_inverted_index),
      provider: 'openalex',
    });
  }

  /** Compute initials. Returns the result of String.split.filter.map.join. */
  function initials(given) {
    return String(given || '').split(/[\s-]+/).filter(Boolean).map(/** Complete String.split.filter.map; run p.charAt.toUpperCase and p.charAt. */ function (p) {
      return p.charAt(0).toUpperCase() + '.';
    }).join(' ');
  }

  /** Compute apa authors in text. */
  function apaAuthorsInText(authors) {
    if (!authors || !authors.length) return '';
    if (authors.length === 1) return authors[0].family;
    if (authors.length === 2) return authors[0].family + ' & ' + authors[1].family;
    return authors[0].family + ' et al.';
  }

  /** Compute apa authors ref. */
  function apaAuthorsRef(authors) {
    if (!authors || !authors.length) return '';
    const bits = authors.map(/** Complete authors.map; run initials. */ function (a) {
      const ini = initials(a.given);
      return a.family + (ini ? (', ' + ini) : '');
    });
    if (bits.length === 1) return bits[0];
    if (bits.length === 2) return bits[0] + ', & ' + bits[1];
    return bits.slice(0, -1).join(', ') + ', & ' + bits[bits.length - 1];
  }

  /** Compute harvard authors in text. */
  function harvardAuthorsInText(authors) {
    if (!authors || !authors.length) return '';
    if (authors.length === 1) return authors[0].family;
    if (authors.length === 2) return authors[0].family + ' and ' + authors[1].family;
    return authors[0].family + ' et al.';
  }

  /** Compute harvard authors ref. */
  function harvardAuthorsRef(authors) {
    if (!authors || !authors.length) return '';
    const bits = authors.map(/** Complete authors.map; run initials. */ function (a) {
      const ini = initials(a.given);
      return a.family + (ini ? (', ' + ini) : '');
    });
    if (bits.length === 1) return bits[0];
    if (bits.length === 2) return bits[0] + ' and ' + bits[1];
    return bits.slice(0, -1).join(', ') + ' and ' + bits[bits.length - 1];
  }

  /** Compute mla authors in text. */
  function mlaAuthorsInText(authors) {
    if (!authors || !authors.length) return '';
    if (authors.length === 1) return authors[0].family;
    if (authors.length === 2) return authors[0].family + ' and ' + authors[1].family;
    return authors[0].family + ' et al.';
  }

  /** Compute mla authors ref. */
  function mlaAuthorsRef(authors) {
    if (!authors || !authors.length) return '';
    /** Compute one. */
    function one(a, inverted) {
      const given = String(a.given || '').trim();
      if (inverted) return a.family + (given ? (', ' + given) : '');
      return (given ? (given + ' ') : '') + a.family;
    }
    if (authors.length === 1) return one(authors[0], true);
    if (authors.length === 2) return one(authors[0], true) + ', and ' + one(authors[1], false);
    return one(authors[0], true) + ', et al.';
  }

  /** Format apa in text. */
  function formatApaInText(source) {
    source = source || {};
    const who = apaAuthorsInText(source.authors);
    const year = source.year || 'n.d.';
    if (who) return '(' + who + ', ' + year + ')';
    const title = String(source.title || 'Untitled').slice(0, 40);
    return '(' + title + ', ' + year + ')';
  }

  /** Format apa reference. Returns the result of replace.trim. */
  function formatApaReference(source) {
    source = source || {};
    const who = apaAuthorsRef(source.authors);
    const year = source.year ? String(source.year) : 'n.d.';
    const title = source.title || 'Untitled';
    const cont = source.container ? source.container + '. ' : '';
    const doi = source.doi ? ('https://doi.org/' + source.doi) : (source.url || '');
    const head = who ? (who + ' (' + year + '). ') : ('(' + year + '). ');
    return (head + title + '. ' + cont + doi).replace(/\s+/g, ' ').trim();
  }

  /** Format harvard in text. */
  function formatHarvardInText(source) {
    source = source || {};
    const who = harvardAuthorsInText(source.authors);
    const year = source.year || 'n.d.';
    if (who) return '(' + who + ', ' + year + ')';
    return '(' + String(source.title || 'Untitled').slice(0, 40) + ', ' + year + ')';
  }

  /** Format harvard reference. Returns the result of replace.trim. */
  function formatHarvardReference(source) {
    source = source || {};
    const who = harvardAuthorsRef(source.authors);
    const year = source.year ? String(source.year) : 'n.d.';
    const title = source.title || 'Untitled';
    const cont = source.container ? source.container + '. ' : '';
    const doi = source.doi ? ('Available at: https://doi.org/' + source.doi) : (source.url ? ('Available at: ' + source.url) : '');
    const head = who ? (who + ' (' + year + ') ') : ('(' + year + ') ');
    return (head + title + '. ' + cont + doi).replace(/\s+/g, ' ').trim();
  }

  /** Format mla in text. */
  function formatMlaInText(source) {
    source = source || {};
    const who = mlaAuthorsInText(source.authors);
    if (who) return '(' + who + ')';
    return '(' + String(source.title || 'Untitled').slice(0, 40) + ')';
  }

  /** Format mla reference. Returns the result of replace.trim. */
  function formatMlaReference(source) {
    source = source || {};
    const who = mlaAuthorsRef(source.authors);
    const title = source.title || 'Untitled';
    const cont = source.container ? ('"' + title + '." ' + source.container + ', ') : ('"' + title + '." ');
    const year = source.year ? (source.year + '. ') : '';
    const doi = source.doi ? ('https://doi.org/' + source.doi) : (source.url || '');
    const head = who ? (who + '. ') : '';
    return (head + cont + year + doi).replace(/\s+/g, ' ').trim();
  }

  const STYLES = ['apa', 'harvard', 'mla'];

  /** Normalize style. Returns the value selected by the condition. */
  function normalizeStyle(style) {
    const s = String(style || 'apa').toLowerCase();
    return STYLES.indexOf(s) >= 0 ? s : 'apa';
  }

  /** Read style. Returns the result of normalizeStyle. */
  function getStyle(doc) {
    return normalizeStyle(doc && doc.citations && doc.citations.style);
  }

  /** Set style. Returns style from doc.citations. */
  function setStyle(doc, style) {
    if (!doc.citations) doc.citations = { style: 'apa', sources: [] };
    doc.citations.style = normalizeStyle(style);
    return doc.citations.style;
  }

  /** Format in text. Returns the result of formatApaInText. */
  function formatInText(source, style) {
    style = normalizeStyle(style);
    if (style === 'harvard') return formatHarvardInText(source);
    if (style === 'mla') return formatMlaInText(source);
    return formatApaInText(source);
  }

  /** Format reference. Returns the result of formatApaReference. */
  function formatReference(source, style) {
    style = normalizeStyle(style);
    if (style === 'harvard') return formatHarvardReference(source);
    if (style === 'mla') return formatMlaReference(source);
    return formatApaReference(source);
  }

  /** Compute bibliography heading. Returns the value selected by the condition. */
  function bibliographyHeading(style) {
    return normalizeStyle(style) === 'mla' ? 'Works Cited' : 'References';
  }

  /** Compute fold. Returns the result of String.toLowerCase.replace.replace.trim. */
  function fold(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  /** Compute quote check. Returns an object containing checked, matched, reason. */
  function quoteCheck(quote, abstract) {
    const q = fold(quote);
    const a = fold(abstract);
    if (!q || q.length < 12) {
      return { checked: false, matched: false, reason: 'Select at least a short phrase to check a quote.' };
    }
    if (!a) {
      return { checked: true, matched: false, reason: 'DOI verified. Quote not found; no abstract on record.' };
    }
    if (a.indexOf(q) >= 0) {
      return { checked: true, matched: true, reason: 'DOI verified. Quote appears in the abstract.' };
    }
    return { checked: true, matched: false, reason: 'DOI verified. Quote not found in abstract. Citation only, not a quote match.' };
  }

  /** Check whether insert. */
  function canInsert(source) {
    return !!(source && source.verified && source.doi && source.title);
  }

  /** Mark verified. Returns a merged object. */
  function markVerified(source) {
    if (!source || !source.doi || !source.title) {
      return Object.assign({}, source || {}, { verified: false, verifiedAt: null });
    }
    return Object.assign({}, source, {
      verified: true,
      verifiedAt: new Date().toISOString(),
    });
  }

  /** Compute verified sources. Returns a derived array. */
  function verifiedSources(doc) {
    const list = (doc && doc.citations && doc.citations.sources) || [];
    return list.filter(/** Check whether insert. */ function (s) { return canInsert(s); });
  }

  /** Compute bibliography lines. Returns a derived array. */
  function bibliographyLines(doc) {
    const style = getStyle(doc);
    return verifiedSources(doc).map(/** Format reference. */ function (s) { return formatReference(s, style); });
  }

  /** Compute upsert source. */
  function upsertSource(doc, source) {
    if (!canInsert(source)) return false;
    if (!doc.citations) doc.citations = { style: 'apa', sources: [] };
    if (!doc.citations.style) doc.citations.style = 'apa';
    if (!Array.isArray(doc.citations.sources)) doc.citations.sources = [];
    const id = source.id || sourceIdFromDoi(source.doi);
    source.id = id;
    const i = doc.citations.sources.findIndex(/** Match s.id to id or match normalize doi to source.doi. */ function (s) { return s.id === id || normalizeDoi(s.doi) === source.doi; });
    if (i >= 0) doc.citations.sources[i] = source;
    else doc.citations.sources.push(source);
    return true;
  }

  /** Remove source. */
  function removeSource(doc, sourceId) {
    if (!doc.citations || !Array.isArray(doc.citations.sources)) return;
    doc.citations.sources = doc.citations.sources.filter(/** Exclude matching s.id and source id. */ function (s) { return s.id !== sourceId; });
  }

  /** Compute source by id. */
  function sourceById(doc, id) {
    const list = (doc && doc.citations && doc.citations.sources) || [];
    return list.find(/** Match s.id to id. */ function (s) { return s.id === id; }) || null;
  }

  /** Compute dedupe candidates. Returns out. */
  function dedupeCandidates(list) {
    const seen = {};
    const out = [];
    (list || []).forEach(/** Update seen from the current entry. */ function (item) {
      if (!item || !item.doi) return;
      if (seen[item.doi]) return;
      seen[item.doi] = 1;
      out.push(item);
    });
    return out;
  }

  /** Citation marks in the document → unique verified source ids in use. */
  function citedSourceIds(doc) {
    const ids = {};
    (doc && doc.content || []).forEach(/** Apply forEach to this entry. */ function (b) {
      (b.marks || []).forEach(/** Update ids from the current entry. */ function (m) {
        if (m && m.type === 'citation' && m.sourceId) ids[m.sourceId] = 1;
      });
    });
    return Object.keys(ids);
  }

  /** Compute review counts. Returns an object containing verified, citedInDoc, unusedSources, citationMarks, claims, uncitedClaims. */
  function reviewCounts(doc) {
    const verified = verifiedSources(doc);
    const cited = citedSourceIds(doc);
    const citedSet = {};
    cited.forEach(/** Update citedSet.id from cited. */ function (id) { citedSet[id] = 1; });
    const used = verified.filter(/** Select cited set. */ function (s) { return citedSet[s.id]; }).length;
    const unused = verified.length - used;
    const claims = detectClaims(doc);
    const uncitedClaims = claims.filter(/** Exclude c.has citation. */ function (c) { return !c.hasCitation; }).length;
    return {
      verified: verified.length,
      citedInDoc: used,
      unusedSources: Math.max(0, unused),
      citationMarks: cited.length,
      claims: claims.length,
      uncitedClaims: uncitedClaims,
      style: getStyle(doc),
    };
  }

  const CLAIM_HINT = /\b(study|studies|research|researchers|according to|evidence|significant|significantly|increased|decreased|shows that|found that|proves|prove|suggests that|data indicate|percent|%|million|billion)\b/i;

  /** Split sentences. Returns parts. */
  function splitSentences(text) {
    const s = String(text || '').trim();
    if (!s) return [];
    const parts = [];
    const re = /[^.!?]+[.!?]+|[^.!?]+$/g;
    let m;
    while ((m = re.exec(s))) {
      const raw = m[0];
      const trimmed = raw.replace(/^\s+/, '');
      if (!trimmed) continue;
      const from = m.index + (raw.length - trimmed.length);
      parts.push({ text: trimmed.trim(), from: from, to: from + trimmed.trim().length });
    }
    return parts;
  }

  /** Compute range has citation. Returns the result of some. */
  function rangeHasCitation(marks, from, to) {
    return (marks || []).some(/** Complete some. */ function (m) {
      return m && m.type === 'citation' && m.from < to && m.to > from;
    });
  }

  /**
   * Heuristic claim scan. Does not invent sources — flags sentences that look
   * like claims and notes whether a citation mark already covers them.
   */
  function detectClaims(doc) {
    const out = [];
    (doc && doc.content || []).forEach(/** Apply splitSentences to this entry. */ function (b) {
      if (!b || (b.type !== 'paragraph' && b.type !== 'listItem')) return;
      const text = b.text || '';
      splitSentences(text).forEach(/** Apply test and rangeHasCitation to this entry. */ function (sent) {
        if (sent.text.length < 28) return;
        const looksLikeClaim = CLAIM_HINT.test(sent.text) || /\d/.test(sent.text);
        if (!looksLikeClaim) return;
        out.push({
          blockId: b.id,
          from: sent.from,
          to: sent.to,
          text: sent.text.slice(0, 180),
          hasCitation: rangeHasCitation(b.marks, sent.from, sent.to),
        });
      });
    });
    return out;
  }

  return {
    STYLES, normalizeStyle, getStyle, setStyle,
    normalizeDoi, sourceIdFromDoi, fromCrossrefWork, fromOpenAlexWork,
    formatApaInText, formatApaReference,
    formatHarvardInText, formatHarvardReference,
    formatMlaInText, formatMlaReference,
    formatInText, formatReference, bibliographyHeading,
    quoteCheck, canInsert, markVerified,
    verifiedSources, bibliographyLines, upsertSource, removeSource, sourceById,
    dedupeCandidates, stripAbstract, candidate,
    citedSourceIds, reviewCounts, detectClaims,
  };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterResearch = WriterResearch;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterResearch;
