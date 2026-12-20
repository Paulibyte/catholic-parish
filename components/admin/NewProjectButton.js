'use client';
import { api } from '../api';
export default function NewProjectButton() {
  const go = async () => {
    const title = prompt('Project title (e.g. "New Parish Hall Roof")');
    if (!title) return;
    const r = await api('/api/admin/projects', { body: { title, status: 'draft' } });
    location.href = `/admin/projects/${r.id}`;
  };
  return <button className="btn" onClick={go}>+ New project</button>;
}
