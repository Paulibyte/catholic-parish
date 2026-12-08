import { dioceseProfile, initials } from '@/lib/diocese';

export const dynamic = 'force-dynamic';

export default async function Diocese() {
  const d = await dioceseProfile();
  return (
    <div className="page">
      <div style={{ textAlign: 'center', marginBottom: 16 }}>
        {d.logo_url && <img src={d.logo_url} alt="" style={{ width: 90, height: 90, objectFit: 'contain', marginBottom: 8 }} />}
        <h1>{d.name || 'Our Diocese'}</h1>
        {d.motto && <p><i>{d.motto}</i></p>}
        <p className="muted small">{[d.cathedral, d.address].filter(Boolean).join(' · ')}</p>
        {d.website && <a className="small" href={d.website.startsWith('http') ? d.website : `https://${d.website}`} target="_blank" rel="noopener noreferrer">{d.website}</a>}
      </div>
      {d.about && <div className="card"><p style={{ whiteSpace: 'pre-line', margin: 0 }}>{d.about}</p></div>}
      <div className="section-label">Diocesan leaders</div>
      {d.leaders.map((l) => (
        <div className="card leader-card" key={l.id}>
          {l.photo_url ? <img className="avatar lg" src={l.photo_url} alt={l.name} /> : <div className="avatar lg">{initials(l.name)}</div>}
          <div>
            <div className="badge">{l.title}</div>
            <h2 style={{ marginTop: 6 }}>{l.name}</h2>
            {l.bio && <p className="small" style={{ whiteSpace: 'pre-line' }}>{l.bio}</p>}
          </div>
        </div>
      ))}
      {!d.leaders.length && <p className="muted">Leaders will appear here once added.</p>}
    </div>
  );
}
