/**
 * middleware/admin.js — more Backend
 *
 * Role-based access control middleware.
 * Always chain AFTER requireAuth.
 *
 * Usage:
 *   router.use(requireAuth, requireOwner);
 *   router.post('/thing', requireAuth, requireAdmin, handler);
 */

/**
 * requireOwner — only the platform owner (role = 'owner') can proceed.
 * Use for /admin/* routes.
 */
function requireOwner(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (req.user.role !== 'owner') {
    return res.status(403).json({ error: 'Owner access required' });
  }
  next();
}

/**
 * requireAdmin — owner or admin role can proceed.
 * Use if you ever add staff/admin accounts below owner level.
 */
function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (req.user.role !== 'owner' && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

module.exports = { requireOwner, requireAdmin };