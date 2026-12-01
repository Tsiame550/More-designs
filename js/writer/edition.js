/**
 * writer/edition.js — Cover, article, and back matter as linked pages
 * sharing one master (header, footer, page numbers). Editorial wedge
 * with Studio. Scope stays honest: about 500 blocks.
 */
const WriterEdition = (/** Initialize the edition module in its private scope. */ () => {
  'use strict';

  const MAX_BLOCKS = 500;
  const ROLES = [
    { id: 'cover', name: 'Cover' },
    { id: 'article', name: 'Article' },
    { id: 'back', name: 'Back matter' },
  ];

  /** Compute uid. */
  function uid(prefix) {
    if (typeof WriterModel !== 'undefined' && WriterModel.uid) return WriterModel.uid(prefix);
    return (prefix || 'ed') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  /** Ensure doc. Returns edition from doc. */
  function ensure(doc) {
    if (!doc || typeof doc !== 'object') return null;
    if (!doc.edition || typeof doc.edition !== 'object') {
      doc.edition = { enabled: false, masterSectionId: '', parts: [] };
    }
    if (!Array.isArray(doc.edition.parts)) doc.edition.parts = [];
    if (typeof WriterSections !== 'undefined' && WriterSections.ensureSections) {
      WriterSections.ensureSections(doc);
    }
    if (!doc.edition.masterSectionId && doc.sections && doc.sections[0]) {
      doc.edition.masterSectionId = doc.sections[0].id;
    }
    return doc.edition;
  }

  /** Compute master. */
  function master(doc) {
    ensure(doc);
    const id = doc.edition.masterSectionId;
    const sections = doc.sections || [];
    return sections.find(/** Reuse s and match s.id to id. */ function (s) { return s && s.id === id; }) || sections[0] || null;
  }

  /**
   * One shared master: the first section's header, footer, and page numbers
   * are copied onto every other section so every sheet carries the same chrome.
   */
  function applyMaster(doc, opts) {
    opts = opts || {};
    const ed = ensure(doc);
    const src = master(doc);
    if (!src) return false;
    ed.enabled = true;
    if (!src.header) src.header = { enabled: false, content: [] };
    if (!src.footer) src.footer = { enabled: false, content: [], pageNumbers: false };
    if (opts.header !== false) src.header.enabled = true;
    if (opts.footer !== false) src.footer.enabled = true;
    if (opts.pageNumbers !== false) src.footer.pageNumbers = true;
    if (opts.headerText != null && typeof WriterModel !== 'undefined' && WriterModel.setChromeText) {
      WriterModel.setChromeText(doc, 'header', opts.headerText);
    }
    (doc.sections || []).forEach(/** Update sec.header, sec.footer, sec.differentFirstPage from the current entry. */ function (sec) {
      if (!sec || sec.id === src.id) return;
      sec.header = JSON.parse(JSON.stringify(src.header));
      sec.footer = JSON.parse(JSON.stringify(src.footer));
      sec.differentFirstPage = src.differentFirstPage;
    });
    return true;
  }

  /** Compute role of heading. */
  function roleOfHeading(text, index, last) {
    const t = String(text || '').toLowerCase();
    if (/^(cover|masthead|front)$/.test(t) || /cover|masthead/.test(t)) return 'cover';
    if (/colophon|back matter|^index$|credits|end matter/.test(t)) return 'back';
    if (index === 0) return 'cover';
    if (last && index === last) return 'back';
    return 'article';
  }

  /** Infer cover / article / back from Heading 1s (or the whole doc as one article). */
  function seedFromHeadings(doc) {
    const ed = ensure(doc);
    const heads = (doc.content || []).filter(/** Complete filter; run String. */ function (b) {
      return b && b.type === 'heading' && (b.level || 1) === 1 && String(b.text || '').trim();
    });
    if (!heads.length) {
      ed.parts = [{
        id: uid('part'),
        role: 'article',
        title: (doc.meta && doc.meta.title) || 'Article',
        startBlockId: (doc.content && doc.content[0] && doc.content[0].id) || '',
      }];
      return ed.parts;
    }
    const last = heads.length - 1;
    ed.parts = heads.map(/** Build a result with id, role, title, startBlockId. */ function (h, i) {
      return {
        id: uid('part'),
        role: roleOfHeading(h.text, i, last),
        title: h.text || '',
        startBlockId: h.id,
      };
    });
    if (ed.parts[0] && ed.parts[0].role !== 'cover' && heads.length === 1) {
      ed.parts[0].role = 'article';
    }
    return ed.parts;
  }

  /** Add part. Returns an object containing ok, part, heading. */
  function addPart(doc, role, title) {
    const ed = ensure(doc);
    if (atCap(doc)) return { ok: false, error: 'This edition is at the 500-block scope' };
    const M = typeof WriterModel !== 'undefined' ? WriterModel : null;
    if (!M) return { ok: false, error: 'Model unavailable' };
    const heading = M.headingBlock(1, title || (role === 'cover' ? 'Cover' : role === 'back' ? 'Back matter' : 'Article'));
    const brk = M.pageBreakBlock();
    const last = (doc.content || [])[(doc.content || []).length - 1];
    if (last && last.id) {
      M.insertAfter(doc, last.id, brk);
      M.insertAfter(doc, brk.id, heading);
    } else {
      doc.content.push(brk, heading);
    }
    const part = { id: uid('part'), role: role || 'article', title: heading.text, startBlockId: heading.id };
    ed.parts.push(part);
    ed.enabled = true;
    return { ok: true, part: part, heading: heading };
  }

  /** Compute at cap. */
  function atCap(doc) {
    return ((doc && doc.content) || []).length >= MAX_BLOCKS;
  }

  /** Compute remaining. Returns the result of Math.max. */
  function remaining(doc) {
    return Math.max(0, MAX_BLOCKS - ((doc && doc.content) || []).length);
  }

  /** Compute plain body. Returns an object containing title, deck, body. */
  function plainBody(doc) {
    const title = (doc && doc.meta && doc.meta.title) || '';
    const paras = ((doc && doc.content) || []).filter(/** Reuse b and check b.type against paragraph or check b.type against listItem and trim the supplied value. */ function (b) {
      return b && (b.type === 'paragraph' || b.type === 'listItem') && String(b.text || '').trim();
    });
    const heads = ((doc && doc.content) || []).filter(/** Reuse b and check b.type against heading and trim the supplied value. */ function (b) {
      return b && b.type === 'heading' && String(b.text || '').trim();
    });
    const firstHead = heads[0] ? heads[0].text : title;
    let deck = '';
    let start = 0;
    if (paras[0] && paras[0].text !== firstHead) {
      deck = paras[0].text;
      start = 1;
    }
    const body = paras.slice(start).map(/** Choose the value for the matching condition. */ function (p) {
      return p.type === 'listItem' ? ((p.ordered ? '1. ' : '• ') + p.text) : p.text;
    }).join('\n\n');
    return { title: firstHead || title, deck: deck, body: body };
  }

  /**
   * Payload the newsroom uses to refresh the placed spread.
   * Same article id, same page — never a second copy.
   */
  function articlePayload(doc, opts) {
    opts = opts || {};
    const copy = plainBody(doc);
    const charts = ((doc && doc.content) || []).filter(/** Reuse b and check b.type against chart. */ function (b) { return b && b.type === 'chart'; }).map(/** Build a result with id, tableId, title, labels, values, svg. */ function (c) {
      const series = (typeof WriterChart !== 'undefined' && WriterChart.seriesOf)
        ? WriterChart.seriesOf(c, doc)
        : { labels: c.labels || [], series: [{ values: c.values || [] }] };
      const svg = (typeof WriterChart !== 'undefined' && WriterChart.toSvg) ? WriterChart.toSvg(c, doc) : '';
      return {
        id: c.id,
        tableId: c.tableId || '',
        title: c.title || '',
        labels: series.labels || [],
        values: (series.series && series.series[0] && series.series[0].values) || c.values || [],
        svg: svg,
      };
    });
    return {
      articleId: opts.articleId || '',
      megFileId: opts.megFileId || '',
      writerFileId: opts.writerFileId || '',
      title: copy.title,
      deck: copy.deck,
      body: copy.body,
      charts: charts,
      status: opts.status || 'copyedit',
      at: new Date().toISOString(),
    };
  }

  return {
    MAX_BLOCKS, ROLES, ensure, master, applyMaster, seedFromHeadings, addPart,
    atCap, remaining, plainBody, articlePayload,
  };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterEdition = WriterEdition;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterEdition;
