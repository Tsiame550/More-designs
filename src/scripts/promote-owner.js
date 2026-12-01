/**
 * promote-owner.js — more Backend
 *
 * Promotes an existing user account to the 'owner' role.
 * The owner role grants access to all /admin/* routes.
 *
 * Usage:
 *   node src/scripts/promote-owner.js your@email.com
 */

require('dotenv').config();
const db = require('./lib/db');

const DB_PATH = process.env.DB_PATH || './more.db';
const email   = process.argv[2]?.toLowerCase().trim();

if (!email) {
  console.error('Usage: node src/scripts/promote-owner.js your@email.com');
  process.exit(1);
}

/** Compute promote. Accesses database state. */
async function promote() {
  await db.init(DB_PATH);

  const user = await db.get(`SELECT * FROM users WHERE email = ?`, [email]);
  if (!user) {
    console.error(`[Promote] No user found with email: ${email}`);
    console.error('  Make sure you have logged in at least once first.');
    process.exit(1);
  }

  await db.run(`UPDATE users SET role = 'owner' WHERE id = ?`, [user.id]);
  const updated = await db.get(`SELECT * FROM users WHERE id = ?`, [user.id]);

  console.log(`\n✅ Promoted ${updated.email} → role: ${updated.role}`);
  console.log('  You can now access /admin and /admin/announcements.\n');
}

promote().catch(/** Handle a rejected promote owner operation; run process.exit. */ err => {
  console.error('[Promote] FAILED:', err.message);
  process.exit(1);
});