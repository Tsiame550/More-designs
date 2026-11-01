/**
 * jwt.js — more Backend
 * Sign and verify JWTs. JTI (JWT ID) enables server-side revocation.
 */

const jwt  = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const SECRET = () => {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) {
    throw new Error(
      '[FATAL] JWT_SECRET is not set or is too short (minimum 32 characters). ' +
      'Generate one with: node -e "console.log(require(\'crypto\').randomBytes(64).toString(\'hex\'))"'
    );
  }
  return s;
};
const EXPIRES = () => process.env.JWT_EXPIRES_IN || '30d';

function sign(userId) {
  const jti = uuidv4();
  const token = jwt.sign({ sub: userId, jti }, SECRET(), { expiresIn: EXPIRES() });
  // Parse expiry from the signed token so we don't duplicate the logic
  const decoded = jwt.decode(token);
  const expiresAt = new Date(decoded.exp * 1000).toISOString().replace('T', ' ').replace('Z', '');
  return { token, jti, expiresAt };
}

function verify(token) {
  return jwt.verify(token, SECRET()); // throws on invalid/expired
}

module.exports = { sign, verify };