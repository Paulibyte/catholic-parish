// CSV of received payments (opens in Excel).
import { q } from '@/lib/db';
import { requireMember } from '@/lib/auth';
import { FINANCE_ROLES, METHOD_LABEL } from '@/lib/giving';

export const dynamic = 'force-dynamic';
const cell = (v) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

export async function GET(req) {
  const { ctx, error } = await requireMember({ roles: FINANCE_ROLES });
  if (error) return error;
  const sp = new URL(req.url).searchParams;
  const from = /^\d{4}-\d{2}-\d{2}$/.test(sp.get('from') || '') ? sp.get('from') : '2000-01-01';
  const to = /^\d{4}-\d{2}-\d{2}$/.test(sp.get('to') || '') ? sp.get('to') : '2999-12-31';
  const rows = await q(
    `SELECT g.receipt_no, to_char(g.paid_at AT TIME ZONE 'Africa/Lagos', 'YYYY-MM-DD HH24:MI') AS paid, g.donor_name, g.donor_phone, g.fund_name, g.period,
            g.amount_kobo, g.method, g.reference, g.note, r.name AS recorded_by, c.name AS confirmed_by
     FROM gifts g LEFT JOIN users r ON r.id = g.recorded_by LEFT JOIN users c ON c.id = g.confirmed_by
     WHERE g.parish_id = $1 AND g.status = 'paid' AND (g.paid_at AT TIME ZONE 'Africa/Lagos')::date BETWEEN $2 AND $3
     ORDER BY g.paid_at`, [ctx.parish.id, from, to]);
  const head = ['Receipt', 'Date', 'Name', 'Phone', 'Fund', 'For period', 'Amount (NGN)', 'Method', 'Reference', 'Note', 'Recorded by', 'Confirmed by'];
  const lines = [head.join(','), ...rows.map((r) => [r.receipt_no, r.paid, r.donor_name, r.donor_phone, r.fund_name, r.period, (Number(r.amount_kobo) / 100).toFixed(2), METHOD_LABEL[r.method], r.reference, r.note, r.recorded_by, r.confirmed_by].map(cell).join(','))];
  return new Response('﻿' + lines.join('\r\n'), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="giving-${from}-to-${to}.csv"` } });
}
