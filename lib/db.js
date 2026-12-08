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
