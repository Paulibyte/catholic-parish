import Link from 'next/link';
import { MYSTERIES, MYSTERY_ORDER } from '@/lib/content/prayers.js';
import { todaysMysteryKey } from '@/lib/liturgy';

const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function RosaryHome() {
  const today = todaysMysteryKey();
  return (
    <div className="page">
      <h1>The Holy Rosary</h1>
      <p className="muted">Choose the mysteries to pray. Tap play to pray along with the voice, or tap the beads to keep count yourself.</p>
      <div className="list">
        {MYSTERY_ORDER.map((k) => (
          <Link key={k} href={`/app/rosary/${k}`}>
            <div className="grow">
              <b>{MYSTERIES[k].label}</b> {k === today && <span className="badge">Today</span>}
              <div className="muted small">{MYSTERIES[k].days.map((d) => DAY[d]).join(' & ')} &middot; 5 decades</div>
            </div>
            <span className="chev">&rsaquo;</span>
          </Link>
        ))}
      </div>
      <div className="list">
        <Link href="/app/rosary/complete"><div className="grow"><b>Complete Rosary</b><div className="muted small">All four mysteries &middot; 20 decades</div></div><span className="chev">&rsaquo;</span></Link>
        <Link href="/app/prayers/how-to-pray-rosary"><div className="grow">How to pray the Rosary</div><span className="chev">&rsaquo;</span></Link>
      </div>
    </div>
  );
}
