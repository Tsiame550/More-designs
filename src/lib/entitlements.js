/**
 * entitlements.js — Reader access grants (paid editions, purchase tokens)
 */

'use strict';

const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const db = require('./db');

const GRANT_COOKIE = 'meg_reader_grant';

/** Read the current time for entitlements. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

/** Hash token. Returns the result of crypto.createHash.update.digest. */
function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

/** Generate grant token. Returns a string representation. */
function generateGrantToken() {
  return crypto.randomBytes(24).toString('base64url');
}

/** Create grant for edition. Returns an object containing id, grant_token, edition_id. Accesses database state. */
async function createGrantForEdition({ editionId, stripeSessionId, purchaserEmail }) {
  const existing = stripeSessionId
    ? await db.get(`SELECT * FROM publication_reader_grants WHERE stripe_session_id = ?`, [stripeSessionId])
    : null;
  if (existing) {
    return { id: existing.id, grant_token: existing.grant_token, edition_id: existing.edition_id };
  }

  const id = uuidv4();
  const grantToken = generateGrantToken();
  const ts = now();
  await db.run(
    `INSERT INTO publication_reader_grants (id, edition_id, grant_token, grant_token_hash, stripe_session_id, purchaser_email, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, editionId, grantToken, hashToken(grantToken), stripeSessionId || null, purchaserEmail || null, ts]
  );
  return { id, grant_token: grantToken, edition_id: editionId };
}

/** Find grant by token. Returns the result of db.get. Accesses database state. */
async function findGrantByToken(token, editionId) {
  if (!token) return null;
  return db.get(
    `SELECT * FROM publication_reader_grants WHERE edition_id = ? AND grant_token_hash = ?`,
    [editionId, hashToken(token)]
  );
}

/** Read grant from request. */
function getGrantFromRequest(req) {
  const q = req.query && (req.query.grant || req.query.access_grant);
  if (q) return String(q);
  const hdr = req.headers && (req.headers['x-reader-grant'] || req.headers['x-access-grant']);
  if (hdr) return String(hdr);
  const cookie = req.headers && req.headers.cookie;
  if (!cookie) return '';
  const parts = cookie.split(';');
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i].trim();
    if (p.indexOf(GRANT_COOKIE + '=') === 0) {
      return decodeURIComponent(p.slice(GRANT_COOKIE.length + 1));
    }
  }
  return '';
}

/** Check whether edition grant. */
async function hasEditionGrant(editionId, req) {
  const token = getGrantFromRequest(req);
  if (!token) return false;
  const row = await findGrantByToken(token, editionId);
  return !!row;
}

/** Verify stripe session and grant. Returns the result of createGrantForEdition. Performs a network request and writes the HTTP response. */
async function verifyStripeSessionAndGrant(sessionId) {
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey || !sessionId) throw new Error('Payment verification unavailable');

  const res = await fetch('https://api.stripe.com/v1/checkout/sessions/' + encodeURIComponent(sessionId), {
    headers: { Authorization: 'Bearer ' + stripeKey },
  });
  const session = await res.json().catch(/** Handle a rejected verify stripe session and grant operation. */ () => ({}));
  if (!res.ok) throw new Error(session?.error?.message || 'Invalid checkout session');
  if (session.payment_status !== 'paid') throw new Error('Payment not completed');

  const editionId = session.metadata && session.metadata.edition_id;
  if (!editionId) throw new Error('Edition not linked to payment');

  return createGrantForEdition({
    editionId,
    stripeSessionId: session.id,
    purchaserEmail: session.customer_details?.email || session.customer_email || null,
  });
}

module.exports = {
  GRANT_COOKIE,
  createGrantForEdition,
  findGrantByToken,
  getGrantFromRequest,
  hasEditionGrant,
  verifyStripeSessionAndGrant,
  generateGrantToken,
};
