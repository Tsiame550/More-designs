require('dotenv').config();
const fs = require('fs');
const path = require('path');
const db = require('../src/lib/db');

/** Run this module’s main workflow. Accesses database state and accesses filesystem data. */
async function main() {
  await db.init();
  const users = (await db.get('SELECT COUNT(*)::int AS n FROM users'))?.n || 0;
  const files = (await db.get('SELECT COUNT(*)::int AS n FROM files'))?.n || 0;
  const countries = (await db.get(
    `SELECT COUNT(DISTINCT location)::int AS n FROM users
     WHERE location IS NOT NULL AND btrim(location) <> ''`
  ))?.n || 0;
  const payload = { users, files, countries, updated_at: new Date().toISOString() };
  const dest = path.join(__dirname, '..', 'uploads', 'public-stats.json');
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, JSON.stringify(payload));
  console.log(JSON.stringify(payload));
  process.exit(0);
}

main().catch(/** Handle a rejected write public stats operation; run process.exit. */ (err) => {
  console.error(err);
  process.exit(1);
});
