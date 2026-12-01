require('dotenv').config();
const { v4: uuidv4 } = require('uuid');
const db = require('../src/lib/db');

/** Run this module’s main workflow. Accesses database state. */
async function main() {
  await db.init();
  const existing = await db.get(
    `SELECT id FROM advertisements WHERE name = ? AND slot = ?`,
    ['more product tour', 'hero-media']
  );
  const payload = JSON.stringify({
    video_url: '/uploads/advertisements/more-product-tour.mp4',
    autoplay: true,
    loop: true,
    link_url: '',
  });
  const ts = new Date().toISOString().replace('T', ' ').replace('Z', '');
  await db.run(`UPDATE advertisements SET active = 0, updated_at = ? WHERE slot = ? AND name <> ?`, [
    ts,
    'hero-media',
    'more product tour',
  ]);
  if (existing) {
    await db.run(
      `UPDATE advertisements SET type = ?, active = 1, payload = ?, updated_at = ? WHERE id = ?`,
      ['video', payload, ts, existing.id]
    );
    console.log('updated', existing.id);
  } else {
    const id = uuidv4();
    await db.run(
      `INSERT INTO advertisements (id, name, type, slot, active, payload, created_at, updated_at)
       VALUES (?, ?, ?, ?, 1, ?, ?, ?)`,
      [id, 'more product tour', 'video', 'hero-media', payload, ts, ts]
    );
    console.log('created', id);
  }
  process.exit(0);
}

main().catch(/** Handle a rejected seed hero tour ad operation; run process.exit. */ (err) => {
  console.error(err);
  process.exit(1);
});
