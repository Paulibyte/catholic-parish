'use client';
import { usePathname, useRouter } from 'next/navigation';

export default function TranslationSwitch({ value }) {
  const router = useRouter(); const path = usePathname();
  async function change(t) {
    fetch('/api/me/prefs', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bible_translation: t }) }).catch(() => {});
    router.push(`${path}?t=${t}`);
  }
  return (
    <div className="chips">
      {[['web', 'World English'], ['dra', 'Douay-Rheims']].map(([k, l]) => <button key={k} className={`chip ${value === k ? 'on' : ''}`} onClick={() => change(k)}>{l}</button>)}
    </div>
  );
}
