'use client';
import { useMemo, useState } from 'react';

// Tiny formatter for the guide text: **bold**, [link](/path), "- " bullets, "1. " steps, blank line = paragraph.
function inline(text) {
  const out = []; const re = /\*\*(.+?)\*\*|\[(.+?)\]\((\/[^)\s]*)\)/g; let last = 0, m, i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(m[1] ? <b key={i++}>{m[1]}</b> : <a key={i++} href={m[3]}>{m[2]}</a>);
    last = re.lastIndex;
  }
  out.push(text.slice(last));
  return out;
}
function Body({ text }) {
  const blocks = []; let list = null;
  for (const line of text.split('\n')) {
    const b = line.match(/^- (.*)/), n = line.match(/^\d+\. (.*)/);
    if (b || n) {
      const kind = b ? 'ul' : 'ol';
      if (!list || list.kind !== kind) { list = { kind, items: [] }; blocks.push(list); }
      list.items.push((b || n)[1]);
    } else { list = null; if (line.trim()) blocks.push({ kind: 'p', text: line }); }
  }
  return blocks.map((b, i) => b.kind === 'p' ? <p key={i}>{inline(b.text)}</p>
    : b.kind === 'ul' ? <ul key={i}>{b.items.map((t, j) => <li key={j}>{inline(t)}</li>)}</ul>
    : <ol key={i}>{b.items.map((t, j) => <li key={j}>{inline(t)}</li>)}</ol>);
}

export default function HelpGuide({ guides, sections, tabs, initial }) {
  const [tab, setTab] = useState(initial || tabs[0]);
  const [term, setTerm] = useState('');
  const t = term.trim().toLowerCase();
  const shown = useMemo(() => sections
    .filter((s) => (t ? tabs.includes(s.guide) : s.guide === tab))
    .map((s) => ({ ...s, items: t ? s.items.filter((x) => `${x.q} ${x.a}`.toLowerCase().includes(t)) : s.items }))
    .filter((s) => s.items.length), [sections, tab, t, tabs]);

  return (
    <div className="help">
      <input className="no-print" type="search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search the guide, e.g. tithe, password, Rosary" aria-label="Search the guide" />
      {!t && tabs.length > 1 && <div className="tabs no-print" style={{ margin: '10px 0' }}>{tabs.map((k) => <button key={k} className={`chip ${k === tab ? 'on' : ''}`} onClick={() => setTab(k)}>{guides[k].icon} {guides[k].title}</button>)}</div>}
      {!t && <p className="small muted">{guides[tab].intro}</p>}
      {shown.map((s) => (
        <section key={`${s.guide}-${s.title}`}>
          <div className="section-label">{t && tabs.length > 1 ? `${guides[s.guide].title} \u00B7 ` : ''}{s.title}</div>
          <div className="help-list">
            {s.items.map((x) => (
              <details key={x.q} open={Boolean(t)}>
                <summary>{x.q}</summary>
                <div className="help-a"><Body text={x.a} /></div>
              </details>
            ))}
          </div>
        </section>
      ))}
      {t && !shown.length && <p className="muted">Nothing found for &ldquo;{term}&rdquo;. Try another word, or ask the parish office.</p>}
      <p className="no-print" style={{ marginTop: 16 }}><button className="btn ghost sm" onClick={() => { document.querySelectorAll('.help details').forEach((d) => { d.open = true; }); setTimeout(() => window.print(), 50); }}>Print this guide</button></p>
    </div>
  );
}
