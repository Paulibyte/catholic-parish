// Parish prayer management. Parish copies override shared prayers with the same key.
import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { jsonError, requireMember } from '@/lib/auth';
import { CATEGORIES } from '@/lib/content/prayers.js';

export const dynamic = 'force-dynamic';
const CATS = new Set([...CATEGORIES.map((c) => c.key), 'parish']);
const TYPES = new Set(['text', 'heading', 'rubric', 'vr', 'q', 'ref', 'interlude']);

function clean(b) {
  const key = String(b.key || '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
  if (!key) throw new Error('A short key is required (e.g. parish-anthem).');
  if (!String(b.title || '').trim()) throw new Error('Title is required.');
  if (!Array.isArray(b.body) || !b.body.length) throw new Error('Add at least one block of text.');
  const tidy = (list) => (list || []).filter((x) => TYPES.has(x?.t)).map((x) => {
    const o = { t: x.t };
    for (const f of ['v', 'r', 'a', 'key']) if (x[f]) o[f] = String(x[f]).slice(0, 5000);
    if (x.repeat > 1) o.repeat = Math.min(50, Number(x.repeat));
    return o;
  }).filter((x) => x.v || x.key || x.t === 'interlude');
  const body = tidy(b.body);
  const bodyLa = tidy(b.body_la);
  return {
    key, title: String(b.title).trim().slice(0, 150), category: CATS.has(b.category) ? b.category : 'parish',
    summary: String(b.summary || '').trim().slice(0, 300) || null, body, body_la: bodyLa.length ? bodyLa : null,
    audio_path: b.audio_path || null, sort_order: Number(b.sort_order) || 100, is_active: b.is_active !== false,
  };
}

export async function POST(req) {
  const { ctx, error } = await requireMember({ roles: ['admin', 'priest'] });
  if (error) return error;
  let p;
  try { p = clean(await req.json()); } catch (e) { return jsonError(e.message); }
  const row = await one(
    `INSERT INTO prayers (parish_id, key, title, category, summary, body, audio_path, sort_order, is_active, body_la)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     ON CONFLICT ((COALESCE(parish_id, 0)), key) DO UPDATE SET title=$3, category=$4, summary=$5, body=$6,
       audio_path=$7, sort_order=$8, is_active=$9, body_la=$10, updated_at=now()
     RETURNING *`,
    [ctx.parish.id, p.key, p.title, p.category, p.summary, JSON.stringify(p.body), p.audio_path, p.sort_order, p.is_active, p.body_la ? JSON.stringify(p.body_la) : null]
  );
  return NextResponse.json(row);
}

// Removing the parish copy restores the shared version (if one exists).
export async function DELETE(req) {
  const { ctx, error } = await requireMember({ roles: ['admin', 'priest'] });
  if (error) return error;
  const key = new URL(req.url).searchParams.get('key');
  const row = await one('DELETE FROM prayers WHERE parish_id = $1 AND key = $2 RETURNING id', [ctx.parish.id, key]);
  if (!row) return jsonError('No parish copy to remove.', 404);
  return NextResponse.json({ ok: true });
}
