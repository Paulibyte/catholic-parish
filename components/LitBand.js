import Link from 'next/link';
import { COLOR_HEX, COLOR_LABEL, RANK_LABEL, dayColor } from '@/lib/liturgy/today';

export default function LitBand({ day, href, sub }) {
  const c = dayColor(day);
  const rank = RANK_LABEL(day.celebration);
  const body = (
    <>
      <span className="sw" style={{ background: COLOR_HEX[c] }} title={COLOR_LABEL[c]} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="t">{day.celebration.name}{day.celebration.transferred ? ' (transferred)' : ''}</div>
        <div className="s">{[rank, day.season, `${COLOR_LABEL[c]}`, sub].filter(Boolean).join(' · ')}</div>
        {day.others.length > 0 && <div className="s">{day.others.map((o) => `${o.as[0].toUpperCase()}${o.as.slice(1)}: ${o.name}`).join(' · ')}</div>}
      </div>
      {href && <span className="chev">&rsaquo;</span>}
    </>
  );
  return href ? <Link href={href} className="litband">{body}</Link> : <div className="litband">{body}</div>;
}
