// Seeds the shared prayer library, the platform owner account and a demo parish.
// Re-running updates shared prayers to the latest text and leaves everything else alone.
import './env.mjs';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import { PRAYERS } from '../lib/content/prayers.js';

const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();

for (const p of PRAYERS) {
  await db.query(
    `INSERT INTO prayers (parish_id, key, title, category, summary, body, sort_order)
     VALUES (NULL, $1, $2, $3, $4, $5, $6)
     ON CONFLICT ((COALESCE(parish_id, 0)), key)
     DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category, summary = EXCLUDED.summary,
                   body = EXCLUDED.body, sort_order = EXCLUDED.sort_order, updated_at = now()`,
    [p.key, p.title, p.category, p.summary || null, JSON.stringify(p.body), p.sort ?? 100]
  );
}
console.log(`Shared prayer library: ${PRAYERS.length} items.`);

const email = (process.env.SUPER_ADMIN_EMAIL || '').toLowerCase();
if (email && process.env.SUPER_ADMIN_PASSWORD) {
  const hash = await bcrypt.hash(process.env.SUPER_ADMIN_PASSWORD, 10);
  await db.query(
    `INSERT INTO users (name, email, password_hash, is_super_admin) VALUES ('Platform Owner', $1, $2, TRUE)
     ON CONFLICT (email) DO UPDATE SET is_super_admin = TRUE`,
    [email, hash]
  );
  console.log(`Platform owner: ${email}`);
}

const { rows } = await db.query(
  `INSERT INTO parishes (slug, name, diocese, address)
   VALUES ('holy-trinity-awaka', 'Holy Trinity Catholic Parish, Awaka', 'Catholic Archdiocese of Owerri',
           'Awaka, Owerri, Imo State')
   ON CONFLICT (slug) DO NOTHING RETURNING id`
);
if (rows[0]) console.log('Demo parish created: holy-trinity-awaka');
await db.end();
