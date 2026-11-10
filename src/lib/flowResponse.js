'use strict';
/** Bounded response reads shared by Flow connectors, including chunked bodies. */
async function readText(response, limit = 16384, message = 'Flow response exceeds size limit') {
  const body = response.body;
  if (Number(response.headers.get('content-length')) > limit) {
    if (body) await body.cancel().catch(() => {});
    throw Error(message);
  }
  if (!body) return '';
  const reader = body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > limit) {
        await reader.cancel().catch(() => {});
        throw Error(message);
      }
      chunks.push(Buffer.from(value));
    }
    return Buffer.concat(chunks, total).toString('utf8');
  } finally { reader.releaseLock(); }
}
module.exports = { readText };
