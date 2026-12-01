'use strict';

const transientStatuses = new Set([502, 503, 504]);
const maxAttempts = 3, maxDelayMs = 30000;

function retryDelay(response, data, attempt, now = Date.now(), random = Math.random) {
  const header = response.headers?.get('retry-after');
  let requested = 0;
  if (typeof header === 'string' && header.trim()) {
    const value = header.trim();
    const milliseconds = /^\d+(?:\.\d+)?$/.test(value) ? Number(value) * 1000 : Date.parse(value) - now;
    if (Number.isFinite(milliseconds)) requested = Math.max(0, milliseconds);
  }
  const error = Array.isArray(data) ? data[0]?.error : data?.error;
  for (const detail of Array.isArray(error?.details) ? error.details : []) {
    if (detail?.['@type'] !== 'type.googleapis.com/google.rpc.RetryInfo') continue;
    const match = typeof detail.retryDelay === 'string' && detail.retryDelay.match(/^(\d+(?:\.\d+)?)s$/);
    const milliseconds = match ? Number(match[1]) * 1000 : NaN;
    if (Number.isFinite(milliseconds)) requested = Math.max(requested, milliseconds);
  }
  const delayMs = Math.ceil(Math.max(requested, 1000 * 2 ** attempt + random() * 250));
  return { retryable: transientStatuses.has(response.status), delayMs, retryAfterSeconds: requested ? Math.ceil(requested / 1000) : undefined };
}

module.exports = { retryDelay, maxAttempts, maxDelayMs };
