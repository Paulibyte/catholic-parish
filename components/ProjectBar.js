// Fundraising progress bar (and work done on site, when reported).
const naira = (k) => `\u20A6${(Number(k) / 100).toLocaleString('en-NG', { maximumFractionDigits: 0 })}`;
export default function ProjectBar({ p, big = false }) {
  return (
    <div className={`pbar ${big ? 'big' : ''}`}>
      {p.target ? <>
        <div className="track"><div className="fill" style={{ width: `${Math.max(2, p.pct)}%` }} /></div>
        <div className="nums"><b>{naira(p.raised)}</b> <span className="muted">raised of {naira(p.target)}</span><span className="pct">{p.pct}%</span></div>
      </> : <div className="nums"><b>{naira(p.raised)}</b> <span className="muted">raised so far</span></div>}
      <div className="small muted">{p.givers} giver{p.givers === 1 ? '' : 's'}{p.pledged ? ` \u00B7 ${naira(p.pledged)} pledged` : ''}{p.work !== null ? ` \u00B7 work ${p.work}% done` : ''}</div>
    </div>
  );
}
