/**
 * safeFetch.js — SSRF-safe HTTP fetch for user-supplied URLs
 */

'use strict';

const dns = require('dns').promises;
const net = require('net');

const BLOCKED_HOSTS = new Set([
  'localhost',
  'metadata.google.internal',
  'metadata',
]);

/** Check whether private ip. */
function isPrivateIp(ip) {
  if (!ip) return true;
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const n = ip.toLowerCase();
    if (n === '::1' || n.startsWith('fe80:') || n.startsWith('fc') || n.startsWith('fd')) return true;
  }
  return false;
}

/** Check safe url. Returns a string representation. */
async function assertSafeUrl(rawUrl) {
  let u;
  try {
    u = new URL(rawUrl);
  } catch (_) {
    throw new Error('Invalid URL');
  }
  if (!['http:', 'https:'].includes(u.protocol)) {
    throw new Error('Only http(s) URLs are allowed');
  }
  const host = (u.hostname || '').toLowerCase();
  if (BLOCKED_HOSTS.has(host) || host.endsWith('.local')) {
    throw new Error('URL host is not allowed');
  }
  if (net.isIP(host) && isPrivateIp(host)) {
    throw new Error('Private network URLs are not allowed');
  }
  const records = await dns.lookup(host, { all: true });
  for (const rec of records) {
    if (isPrivateIp(rec.address)) {
      throw new Error('URL resolves to a private network address');
    }
  }
  return u.toString();
}

/** Compute safe fetch. Returns res. Performs a network request. */
async function safeFetch(rawUrl, opts) {
  const url = await assertSafeUrl(rawUrl);
  const controller = new AbortController();
  const timeout = setTimeout(/** Defer controller.abort until this scheduled callback. */ function () { controller.abort(); }, opts?.timeoutMs || 12000);
  try {
    const res = await fetch(url, {
      method: opts?.method || 'GET',
      headers: opts?.headers || { 'User-Agent': 'StudioWireBot/1.0' },
      signal: controller.signal,
      redirect: 'follow',
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res;
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = { assertSafeUrl, safeFetch, isPrivateIp };
