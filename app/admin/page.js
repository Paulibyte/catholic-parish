import { redirect } from 'next/navigation';
import { getCurrent } from '@/lib/auth';
import { fileUrl } from '@/lib/storage';
import { CATALOGUE, MAX_PARISH_VOICES, ttsEnabled, parishVoices } from '@/lib/voices';
import ParishSettings from '@/components/admin/ParishSettings';
import { getSetting } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export default async function AdminHome() {
  const ctx = await getCurrent();
  if (!['admin', 'priest', 'finance'].includes(ctx.role) && !ctx.user.is_super_admin) redirect(ctx.role === 'catechist' ? '/admin/chat' : ctx.role === 'shop' ? '/admin/shop' : '/app');
  if (ctx.role === 'finance') redirect('/admin/giving');
  if (ctx.role !== 'admin') redirect('/admin/reflections');
  const p = ctx.parish;
  const d = await getSetting('songs');
  const hymns = { own: {}, defaults: {} };
  for (const [slot, col] of [['before', 'prayer_song'], ['between', 'prayer_between'], ['after', 'prayer_after']]) {
    hymns.own[slot] = p[`${col}_path`] ? { url: fileUrl(p[`${col}_path`]), title: p[`${col}_title`] || 'Hymn' } : null;
    hymns.defaults[slot] = d[slot] ? { url: fileUrl(d[slot].path), title: d[slot].title } : null;
  }
  return <ParishSettings hymns={hymns} parish={{ ...p, logo_url: fileUrl(p.logo_path), hero_url: fileUrl(p.hero_image_path), song_url: fileUrl(p.prayer_song_path) }} catalogue={CATALOGUE.filter((v) => !v.label.includes('classic'))} chosen={parishVoices(p).voices.map((v) => v.id)} defaultVoice={parishVoices(p).defaultVoice} maxVoices={MAX_PARISH_VOICES} ttsOn={ttsEnabled()} />;
}
