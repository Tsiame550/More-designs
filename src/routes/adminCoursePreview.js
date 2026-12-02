const express = require('express');
const db = require('../lib/db');

const router = express.Router();

// Mounted behind the admin security chain. API keys cannot change a human's preview state.
router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (req.sessionKind !== 'admin' || !['owner', 'admin'].includes(req.user?.role)
      || req.isImpersonating || req.authBypass) {
    return res.status(403).json({ error: 'Sign in to the admin console to change course preview.' });
  }
  next();
});

router.get('/', (req, res) => res.json({ enabled: req.user.course_preview === true }));

router.patch('/', async (req, res, next) => {
  const enabled = req.body?.enabled;
  if (typeof enabled !== 'boolean') return res.status(400).json({ error: 'Choose whether to enable preview.' });
  try {
    const saved = await db.get(
      "UPDATE users SET course_preview = ? WHERE id = ? AND role IN ('owner', 'admin') RETURNING course_preview",
      [enabled, req.user.id]);
    if (!saved) return res.status(403).json({ error: 'Admin access required.' });
    return res.json({ enabled: saved.course_preview });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
