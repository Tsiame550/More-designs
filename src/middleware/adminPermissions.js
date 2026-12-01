/**
 * adminPermissions.js — Owner vs admin role scopes
 */

'use strict';

const OWNER_ONLY_ACTIONS = new Set([
  'impersonate',
  'gdpr_delete',
  'merge_users',
  'assign_owner_role',
  'manage_api_keys',
  'manage_2fa',
  'revoke_all_sessions',
]);

/** Require owner only. Returns the result of res.status.json. Writes the HTTP response. */
function requireOwnerOnly(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (req.user.role !== 'owner') {
    return res.status(403).json({ error: 'Owner privileges required for this action' });
  }
  next();
}

/** Read admin permissions. Returns an object containing role, isOwner, canImpersonate, canGdprDelete, canMergeUsers, canAssignOwnerRole. */
function getAdminPermissions(role) {
  const isOwner = role === 'owner';
  return {
    role,
    isOwner,
    canImpersonate: isOwner,
    canGdprDelete: isOwner,
    canMergeUsers: isOwner,
    canAssignOwnerRole: isOwner,
    canManageApiKeys: isOwner,
    canManage2fa: isOwner,
    canRevokeAllSessions: isOwner,
    canEmergencyBroadcast: isOwner,
  };
}

/** Attach permissions. */
function attachPermissions(req, _res, next) {
  req.adminPermissions = getAdminPermissions(req.user?.role || 'member');
  next();
}

module.exports = {
  OWNER_ONLY_ACTIONS,
  requireOwnerOnly,
  getAdminPermissions,
  attachPermissions,
};
