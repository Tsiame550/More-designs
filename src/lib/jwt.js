/**
 * jwt.js — more Backend
 * Sign and verify JWTs. JTI (JWT ID) enables server-side revocation.
 */

const jwt  = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const SECRET = /** Read and validate the configured signing secret at use time; reject missing or short configuration rather than silently signing weak tokens. */ () => {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) {
    throw new Error(
      '[FATAL] JWT_SECRET is not set or is too short (minimum 32 characters). ' +
      'Generate one with: node -e "console.log(require(\'crypto\').randomBytes(64).toString(\'hex\'))"'
    );
  }
  return s;
};
const EXPIRES = /** Read the configured token lifetime, defaulting to 30 days. */ () => process.env.JWT_EXPIRES_IN || '30d';

/**
 * Create a JWT for a user with a fresh revocable session identifier and return the token, JTI and decoded
 * expiration time.
 *
 * @param {string} userId Subject identifying the signed-in user.
 * @returns {Object} Token, revocable session identifier and expiration metadata.
 */
function sign(userId, { audience } = {}) {
  const jti = uuidv4();
  const token = jwt.sign({ sub: userId, jti }, SECRET(), { expiresIn: EXPIRES(), ...(audience && { audience }) });
  // Parse expiry from the signed token so we don't duplicate the logic
  const decoded = jwt.decode(token);
  const expiresAt = new Date(decoded.exp * 1000).toISOString().replace('T', ' ').replace('Z', '');
  return { token, jti, expiresAt };
}

/**
 * Verify a JWT with the configured signing secret; propagate invalid, tampered or expired token errors to
 * the authentication layer.
 *
 * @param {string} token Encoded bearer JWT.
 * @returns {Object} Verified payload.
 * @throws {Error} If signature, expiration or configuration validation fails.
 */
function verify(token) {
  return jwt.verify(token, SECRET()); // throws on invalid/expired
}

module.exports = { sign, verify };