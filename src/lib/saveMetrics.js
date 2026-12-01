/**
 * Lightweight save instrumentation (Phase B + F percentiles).
 * In-memory ring buffer + structured console logs — per-instance only.
 */

'use strict';

const MAX = 500;
const _ring = [];

/** Compute percentile. Returns idx from sorted. */
function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[idx];
}

/** Record save. Returns row. */
function recordSave(entry) {
  const row = {
    at: new Date().toISOString(),
    fileId: entry.fileId || null,
    bytes: entry.bytes || 0,
    ms: entry.ms || 0,
    revision: entry.revision != null ? entry.revision : null,
    idempotent: !!entry.idempotent,
    conflict: !!entry.conflict,
    clientId: entry.clientId || null,
  };
  _ring.push(row);
  if (_ring.length > MAX) _ring.shift();

  if (process.env.SAVE_METRICS_LOG !== '0') {
    console.log(
      `[save-metrics] file=${row.fileId} bytes=${row.bytes} ms=${row.ms}` +
      ` rev=${row.revision}${row.idempotent ? ' idempotent' : ''}${row.conflict ? ' conflict' : ''}`
    );
  }
  return row;
}

/** Compute recent. Returns the result of _ring.slice. */
function recent(limit = 20) {
  const n = Math.max(1, Math.min(MAX, Number(limit) || 20));
  return _ring.slice(-n);
}

/** Compute summary. Returns an object containing count, avgMs, avgBytes, conflicts, idempotent, p50Ms. */
function summary() {
  const n = _ring.length;
  if (!n) {
    return {
      count: 0,
      avgMs: 0,
      avgBytes: 0,
      conflicts: 0,
      idempotent: 0,
      p50Ms: 0,
      p95Ms: 0,
      p99Ms: 0,
    };
  }
  let ms = 0;
  let bytes = 0;
  let conflicts = 0;
  let idempotent = 0;
  const msList = [];
  for (const r of _ring) {
    ms += r.ms;
    bytes += r.bytes;
    msList.push(r.ms);
    if (r.conflict) conflicts++;
    if (r.idempotent) idempotent++;
  }
  msList.sort(/** Compare a with b. */ (a, b) => a - b);
  return {
    count: n,
    avgMs: Math.round(ms / n),
    avgBytes: Math.round(bytes / n),
    conflicts,
    idempotent,
    p50Ms: percentile(msList, 50),
    p95Ms: percentile(msList, 95),
    p99Ms: percentile(msList, 99),
  };
}

module.exports = { recordSave, recent, summary, percentile };
