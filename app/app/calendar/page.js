import Link from 'next/link';
import { monthDays, todayISO, COLOR_HEX, dayColor } from '@/lib/liturgy/today';

export const dynamic = 'force-dynamic';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function Calendar({ searchParams }) {
  const today = todayISO();
  const [y, m] = (/^\d{4}-\d{2}$/.test(searchParams.m || '') ? searchParams.m : today.slice(0, 7)).split('-').map(Number);
  const days = monthDays(y, m);
  const lead = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const prev = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
  const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
  return (
    <div className="page">
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
        <Link className="btn ghost sm" href={`/app/calendar?m=${prev}`}>&lsaquo;</Link>
        <h1 style={{ flex: 1, textAlign: 'center', margin: 0 }}>{MONTHS[m - 1]} {y}</h1>
        <Link className="btn ghost sm" href={`/app/calendar?m=${next}`}>&rsaquo;</Link>
      </div>
      <div className="cal">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <div key={i} className="h">{d}</div>)}
        {Array.from({ length: lead }, (_, i) => <div key={`b${i}`} />)}
        {days.map((d) => (
          <Link key={d.date} href={`/app/today?date=${d.date}`} className={`${d.date === today ? 'today' : ''} ${d.celebration.rank <= 8 ? 'solemn' : ''}`}>
            <span className="n"><span className="dot" style={{ background: COLOR_HEX[dayColor(d)] }} />{Number(d.date.slice(8))}</span>
            <span className="c">{d.celebration.type === 'weekday' && d.others.length ? d.others[0].name.replace(/^Saints? /, 'St ') : d.celebration.type === 'weekday' ? '' : d.celebration.name.replace(/^Saints? /, 'St ')}</span>
          </Link>
        ))}
      </div>
      <p className="small muted" style={{ marginTop: 12 }}>Calendar for Nigeria: Epiphany and Corpus Christi on Sunday, Ascension on Thursday, with the Nigerian proper feasts. Bold days are solemnities and feasts.</p>
    </div>
  );
}
