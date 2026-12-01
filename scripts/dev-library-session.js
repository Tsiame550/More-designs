/**
 * dev-library-session.js — local dev helper.
 * Prints a browser snippet that signs you in as an existing user so you can
 * review the Library UI against real data. Local use only.
 *
 * Usage: node scripts/dev-library-session.js
 */
'use strict';

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const db = require('../src/lib/db');
const { sign } = require('../src/lib/jwt');

(/** Initialize the dev library session module in its private scope. Accesses database state. */ async () => {
  await db.init();

  const authors = await db.all(
    `SELECT u.id, u.email, u.username, COUNT(c.id)::int AS published
     FROM users u
     LEFT JOIN creations c ON c.author_id = u.id AND c.status = 'published'
     GROUP BY u.id, u.email, u.username
     ORDER BY published DESC, u.created_at ASC
     LIMIT 5`
  );

  const total = await db.get(`SELECT COUNT(*)::int AS n FROM creations WHERE status = 'published'`);
  console.log('published creations in DB:', total.n);
  console.table(authors);

  const user = authors[0];
  if (!user) {
    console.log('No users found.');
    process.exit(0);
  }

  const { token, jti, expiresAt } = sign(user.id);
  await db.run(
    `INSERT INTO sessions (id, user_id, jwt_jti, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [require('crypto').randomUUID(), user.id, jti, expiresAt, new Date().toISOString()]
  );

  console.log('\nSigned in as:', user.email, '(@' + (user.username || 'no-username') + ')');
  console.log('\nRun this in the browser console on http://localhost:3001 :\n');
  console.log(`localStorage.setItem('more_api_token', ${JSON.stringify(token)}); location.href='/community.html';`);
  process.exit(0);
})().catch(/** Handle a rejected dev library session operation; run process.exit. */ (err) => {
  console.error(err);
  process.exit(1);
});
