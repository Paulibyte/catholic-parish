import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { one, q } from '@/lib/db';
import { jsonError, requireSuper } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// Create a parish and give it an admin (existing user by email, or a new account with a one-time password).
export async function POST(req) {
  const { error } = await requireSuper();
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const name = String(b.name || '').trim();
  const slug = String(b.slug || name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
  const adminEmail = String(b.adminEmail || '').trim().toLowerCase();
  if (!name || !slug) return jsonError('Parish name is required.');
  if (!/^\S+@\S+\.\S+$/.test(adminEmail)) return jsonError('Enter the parish admin’s email.');
  if (await one('SELECT id FROM parishes WHERE slug = $1', [slug])) return jsonError('That web address is taken; choose another short name.');

  const parish = await one('INSERT INTO parishes (slug, name, diocese, address) VALUES ($1,$2,$3,$4) RETURNING *',
    [slug, name, b.diocese || null, b.address || null]);

  let user = await one('SELECT id FROM users WHERE email = $1', [adminEmail]);
  let tempPassword = null;
  if (!user) {
    tempPassword = crypto.randomBytes(5).toString('hex');
    user = await one('INSERT INTO users (name, email, password_hash) VALUES ($1,$2,$3) RETURNING id',
      [b.adminName || 'Parish Admin', adminEmail, await bcrypt.hash(tempPassword, 10)]);
  }
  await q(`INSERT INTO memberships (user_id, parish_id, role) VALUES ($1,$2,'admin')
           ON CONFLICT (user_id, parish_id) DO UPDATE SET role = 'admin', status = 'active'`, [user.id, parish.id]);
  return NextResponse.json({ parish, adminEmail, tempPassword });
}

export async function PATCH(req) {
  const { error } = await requireSuper();
  if (error) return error;
  const { id, active } = await req.json().catch(() => ({}));
  const row = await one('UPDATE parishes SET active = $1 WHERE id = $2 RETURNING id, active', [Boolean(active), id]);
  return row ? NextResponse.json(row) : jsonError('Not found', 404);
}
