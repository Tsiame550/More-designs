/**
 * documentSchema.js — Canonical more document shape validation.
 *
 * A page may be backed by:
 *   • elements/layerOrder (canvas snapshot)
 *   • rawPageHtml (HTML passthrough for preview + re-import)
 *   • html inside a moreTemplate bundle page
 */

'use strict';

const LAYOUT_PROPS = new Set([
  'x', 'y', 'width', 'height', 'fontSize', 'fill', 'textColor', 'visible', 'opacity',
  'text', 'fontWeight', 'borderRadius', 'autoLayout',
]);

/** Check whether non empty string. */
function isNonEmptyString(v) {
  return typeof v === 'string' && v.trim().length > 0;
}

/** Compute page has canvas content. */
function pageHasCanvasContent(page) {
  if (!page || typeof page !== 'object') return false;
  // An empty canvas is still a page. Only a record with no canvas fields at all is invalid.
  const hasNodes = Array.isArray(page.nodes);
  const hasElements = !!page.elements && typeof page.elements === 'object' && !Array.isArray(page.elements);
  const hasLayerOrder = Array.isArray(page.layerOrder);
  return hasNodes || hasElements || hasLayerOrder;
}

/** Compute page has html passthrough. */
function pageHasHtmlPassthrough(page) {
  if (!page || typeof page !== 'object') return false;
  return isNonEmptyString(page.rawPageHtml) || isNonEmptyString(page.html);
}

/** Compute page has content. */
function pageHasContent(page) {
  return pageHasCanvasContent(page) || pageHasHtmlPassthrough(page);
}

/** Check whether template bundle. */
function isTemplateBundle(data) {
  if (!data || typeof data !== 'object') return false;
  if (!(data.moreTemplate >= 2) && data.saviorTemplate >= 2) data.moreTemplate = data.saviorTemplate;
  return !!(data.moreTemplate >= 2 && Array.isArray(data.pages) && data.pages.length);
}

/** Check whether pending html import. Returns the result of isNonEmptyString. */
function isPendingHtmlImport(data) {
  return isNonEmptyString(data?.morePendingTemplateHtml);
}

/** Validate page. Writes the HTTP response. */
function validatePage(page, res) {
  if (!page || typeof page !== 'object') {
    if (res) res.status(400).json({ error: 'Each page must be an object' });
    return false;
  }
  if (typeof page.id !== 'string' || !page.id) {
    if (res) res.status(400).json({ error: 'Each page must have a string id' });
    return false;
  }
  if (!pageHasContent(page)) {
    if (res) res.status(400).json({
      error: 'Each page must have elements, nodes, rawPageHtml, or bundle html',
    });
    return false;
  }
  return true;
}

/** Validate design-tool canvas payload (PUT /files/:id). */
function validateDesignDocument(data, res) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    if (res) res.status(400).json({ error: 'data must be a JSON object' });
    return false;
  }

  if (isTemplateBundle(data)) return true;
  if (isPendingHtmlImport(data)) return true;

  if (!Array.isArray(data.pages)) {
    if (res) res.status(400).json({ error: 'data.pages must be an array' });
    return false;
  }
  if (data.pages.length === 0) {
    if (res) res.status(400).json({ error: 'data.pages must contain at least one page' });
    return false;
  }

  for (const page of data.pages) {
    if (!validatePage(page, res)) return false;
  }
  return true;
}

module.exports = {
  LAYOUT_PROPS,
  isNonEmptyString,
  pageHasCanvasContent,
  pageHasHtmlPassthrough,
  pageHasContent,
  isTemplateBundle,
  isPendingHtmlImport,
  validatePage,
  validateDesignDocument,
};
