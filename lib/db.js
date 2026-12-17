import pg from 'pg';

const g = globalThis;
if (!g.__parishPool) {
  g.__parishPool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
}
export const pool = g.__parishPool;

export async function q(text, params = []) {
  const res = await pool.query(text, params);
  return res.rows;
}
export async function one(text, params = []) {
  const rows = await q(text, params);
  return rows[0] || null;
}

/** Run fn(client) inside a transaction; client.q / client.one mirror the helpers above. */
export async function tx(fn) {
  const c = await pool.connect();
  const api = { q: async (t, p = []) => (await c.query(t, p)).rows, one: async (t, p = []) => (await c.query(t, p)).rows[0] || null };
  try { await c.query('BEGIN'); const r = await fn(api); await c.query('COMMIT'); return r; }
  catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; }
  finally { c.release(); }
}
