/**
 * secretBox.js — encrypt/decrypt small secrets (deploy tokens) at rest.
 * Uses AES-256-GCM with a key derived from JWT_SECRET.
 */
'use strict';

const crypto = require('crypto');

/**
 * Derive the credential encryption key from the configured JWT secret and fixed application salt; reject
 * invalid secret configuration.
 */
function _key() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET required for credential encryption');
  }
  return crypto.scryptSync(secret, 'more-deploy-salt', 32);
}

/**
 * Encrypt credential text using AES256 GCM with a fresh nonce. Return base64 containing the nonce,
 * authentication tag and ciphertext.
 *
 * @param {*} plain Credential value converted to UTF8 text.
 * @returns {string} Base64 authenticated encryption envelope.
 */
function encrypt(plain) {
  const key = _key();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, enc]).toString('base64');
}

/**
 * Decode the stored nonce/tag/ciphertext envelope and authenticate/decrypt it to UTF8 text; altered
 * ciphertext or a wrong key causes failure.
 *
 * @param {string} blob Base64 nonce/tag/ciphertext envelope.
 * @returns {string} Authenticated credential text.
 * @throws {Error} If decoding or authentication fails.
 */
function decrypt(blob) {
  const key = _key();
  const buf = Buffer.from(blob, 'base64');
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const data = buf.subarray(28);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}

module.exports = { encrypt, decrypt };
