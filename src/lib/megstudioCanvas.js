/**
 * Unwrap Megstudio pages from a stored file payload.
 * Magazines created from the dashboard are often wrapped in a Flowmap shell
 * (`product: 'flowmap'` + nested `canvas`). Publish / export / Readly need the inner doc.
 */

function unwrapMegstudioDoc(data) {
  if (!data || typeof data !== 'object') return null;
  if (data.product === 'megstudio' && Array.isArray(data.pages)) return data;
  if (data.canvas && data.canvas.product === 'megstudio' && Array.isArray(data.canvas.pages)) {
    return data.canvas;
  }
  return null;
}

function isMegstudioDoc(data) {
  return !!unwrapMegstudioDoc(data);
}

module.exports = { unwrapMegstudioDoc, isMegstudioDoc };
