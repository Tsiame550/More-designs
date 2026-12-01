/**
 * writerDocument.js — Canonical Writer envelope (Phase 0).
 * Flow document, not a canvas. Pagination is derived later from `content`.
 */
'use strict';

const { normalizeEnvelope } = require('./spine');

const PRODUCT = 'writer';
const SCHEMA_VERSION = 1;

const DEFAULT_STYLES = [
  { id: 'normal', name: 'Normal', kind: 'paragraph', fontFamily: 'Calibri, sans-serif', fontSize: 11, lineHeight: 1.55, spaceAfter: 8 },
  { id: 'h1', name: 'Heading 1', kind: 'heading', level: 1, fontFamily: 'Calibri, sans-serif', fontSize: 26, fontWeight: 700, lineHeight: 1.2, spaceAfter: 8 },
  { id: 'h2', name: 'Heading 2', kind: 'heading', level: 2, fontFamily: 'Calibri, sans-serif', fontSize: 16, fontWeight: 600, lineHeight: 1.3, spaceAfter: 8 },
  { id: 'h3', name: 'Heading 3', kind: 'heading', level: 3, fontFamily: 'Calibri, sans-serif', fontSize: 13, fontWeight: 600, lineHeight: 1.35, spaceAfter: 8 },
];

/** Compute new id. */
function newId(prefix) {
  return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

/** Compute empty writer document. Returns doc. */
function emptyWriterDocument(opts) {
  opts = opts || {};
  const paraId = opts.paragraphId || newId('blk');
  const sectionId = opts.sectionId || newId('sec');
  const doc = normalizeEnvelope({
    schemaVersion: SCHEMA_VERSION,
    product: PRODUCT,
    pageSetup: {
      size: 'letter',
      width: 816,
      height: 1056,
      orientation: 'portrait',
      margins: { top: 96, right: 96, bottom: 96, left: 96 },
      columns: 1,
    },
    styles: JSON.parse(JSON.stringify(DEFAULT_STYLES)),
    lists: [],
    content: [
      { id: paraId, type: 'paragraph', styleId: 'normal', text: '', marks: [] },
    ],
    sections: [
      {
        id: sectionId,
        header: { enabled: true, content: [] },
        footer: { enabled: true, content: [], pageNumbers: true },
      },
    ],
    objects: [],
    citations: { style: 'apa', sources: [] },
    fields: [],
    meta: { title: opts.title || 'Untitled document', locale: 'en' },
  }, PRODUCT);
  return doc;
}

/** Validate writer document. Writes the HTTP response. */
function validateWriterDocument(data, res) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    if (res) res.status(400).json({ error: 'data must be a JSON object' });
    return false;
  }
  if (data.product !== PRODUCT) {
    if (res) res.status(400).json({ error: 'data.product must be "writer"' });
    return false;
  }
  if (!Array.isArray(data.content)) {
    if (res) res.status(400).json({ error: 'data.content must be an array' });
    return false;
  }
  if (!Array.isArray(data.styles)) {
    if (res) res.status(400).json({ error: 'data.styles must be an array' });
    return false;
  }
  if (!data.pageSetup || typeof data.pageSetup !== 'object') {
    if (res) res.status(400).json({ error: 'data.pageSetup is required' });
    return false;
  }
  for (let i = 0; i < data.content.length; i++) {
    const block = data.content[i];
    if (!block || typeof block !== 'object' || typeof block.id !== 'string' || !block.id) {
      if (res) res.status(400).json({ error: 'Each content block must have a string id' });
      return false;
    }
    if (typeof block.type !== 'string' || !block.type) {
      if (res) res.status(400).json({ error: 'Each content block must have a string type' });
      return false;
    }
  }
  return true;
}

module.exports = {
  PRODUCT,
  SCHEMA_VERSION,
  DEFAULT_STYLES,
  emptyWriterDocument,
  validateWriterDocument,
};
