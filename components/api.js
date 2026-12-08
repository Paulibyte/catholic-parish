'use client';
export async function api(url, { method = 'POST', body, form } = {}) {
  const res = await fetch(url, form
    ? { method, body: form }
    : { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}
