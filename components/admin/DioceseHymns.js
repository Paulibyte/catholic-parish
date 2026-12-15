'use client';
import HymnSlots from './HymnSlots';

async function post(form) {
  const r = await fetch('/api/super/songs', { method: 'POST', body: form });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Failed');
}

export default function DioceseHymns({ slots }) {
  const upload = (slot, file, title) => { const f = new FormData(); f.append('slot', slot); f.append('title', title); if (file) f.append('file', file); return post(f); };
  const remove = (slot) => { const f = new FormData(); f.append('slot', slot); f.append('remove', '1'); return post(f); };
  return (
    <>
      <h1>Hymns</h1>
      <p className="muted small">Default hymns for every parish in the diocese. A parish admin can replace any of them with the parish&rsquo;s own under Admin &rarr; Parish settings. Use recordings you have permission to share.</p>
      <HymnSlots slots={slots} upload={upload} remove={remove} />
    </>
  );
}
