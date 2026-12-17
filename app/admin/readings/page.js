import { redirect } from 'next/navigation';
import { getCurrent } from '@/lib/auth';
import { one, q } from '@/lib/db';
import { dayFor, validDate } from '@/lib/liturgy/today';
import { readingsFor } from '@/lib/liturgy/readings';
import LitBand from '@/components/LitBand';
import ReadingsEditor from '@/components/admin/ReadingsEditor';

export const dynamic = 'force-dynamic';

export default async function AdminReadings({ searchParams }) {
  const ctx = await getCurrent();
  if (!['admin', 'priest'].includes(ctx.role) && !ctx.user.is_super_admin) redirect(ctx.role === 'finance' ? '/admin/giving' : ctx.role === 'catechist' ? '/admin/chat' : ctx.role === 'shop' ? '/admin/shop' : '/app');
  const date = validDate(searchParams.date);
  const day = dayFor(date);
  const [ov, list] = await Promise.all([
    one('SELECT note, items FROM readings_overrides WHERE parish_id = $1 AND day = $2', [ctx.parish.id, date]),
    q(`SELECT to_char(day, 'YYYY-MM-DD') AS day FROM readings_overrides WHERE parish_id = $1 AND day >= now()::date - 30 ORDER BY day`, [ctx.parish.id]),
  ]);
  const def = readingsFor(day);
  const items = ov?.items || (def.sets.at(-1)?.items || []).map((i) => ({ label: i.label, ref: i.ref, text: '' }));
  return (
    <div>
      <h1>Readings of the day</h1>
      <p className="muted small">The app shows the lectionary readings automatically. Use this page for a day that needs different readings, for example a Nigerian proper feast, or to paste the text of the translation your parish is licensed to use.</p>
      <form style={{ marginBottom: 12 }}><input type="date" name="date" defaultValue={date} /> <button className="btn sm" style={{ marginTop: 6 }}>Open date</button></form>
      <LitBand day={day} />
      {def.note && !ov && <p className="small muted">{def.note}</p>}
      <ReadingsEditor key={date} date={date} initial={{ note: ov?.note || '', items }} custom={Boolean(ov)} />
      {list.length > 0 && <p className="small muted">Days with parish readings: {list.map((x) => x.day).join(', ')}</p>}
    </div>
  );
}
