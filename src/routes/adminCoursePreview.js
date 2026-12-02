const express = require('express');
const { getSetting, setSetting } = require('../lib/platformSettings');

const router = express.Router();
const setting = 'course_preview_all_students';

async function readPreview(_req, res, next) {
  res.set('Cache-Control', 'no-store');
  try {
    res.json({ enabled: await getSetting(setting, '0') === '1' });
  } catch (error) {
    next(error);
  }
}

// Mounted behind the admin security chain. Only an interactive administrator can change the setting.
router.use((req, res, next) => {
  if (req.sessionKind !== 'admin' || !['owner', 'admin'].includes(req.user?.role)
      || req.isImpersonating || req.authBypass) {
    return res.status(403).json({ error: 'Sign in to the admin console to change course preview.' });
  }
  next();
});

router.get('/', readPreview);

router.patch('/', async (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  const enabled = req.body?.enabled;
  if (typeof enabled !== 'boolean') return res.status(400).json({ error: 'Choose whether to enable preview.' });
  try {
    await setSetting(setting, enabled ? '1' : '0');
    return res.json({ enabled });
  } catch (error) {
    next(error);
  }
});

module.exports = { router, readPreview };
