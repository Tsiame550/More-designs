const { normalizeStoredDesign } = require('./legacyStudioMigration');
/**
 * Unwrap Studio pages from a stored file payload.
 * Existing multi-page designs may be wrapped in a Flowmap shell
 * (`product: 'flowmap'` + nested `canvas`). Shared exports use the inner document.
 */

function unwrapStudioDoc(data) {
  data = normalizeStoredDesign(data);
  if (!data || typeof data !== 'object') return null;
  if (data.product === 'studio' && Array.isArray(data.pages)) return data;
  if (data.canvas && data.canvas.product === 'studio' && Array.isArray(data.canvas.pages)) {
    return data.canvas;
  }
  return null;
}

/** Check whether studio doc. */
function isStudioDoc(data) {
  return !!unwrapStudioDoc(data);
}

module.exports = { unwrapStudioDoc, isStudioDoc };
