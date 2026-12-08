import { redirect } from 'next/navigation';
import { getCurrent } from '@/lib/auth';
import { fileUrl } from '@/lib/storage';
import { VOICES, ttsEnabled } from '@/lib/voices';
import ParishSettings from '@/components/admin/ParishSettings';

export const dynamic = 'force-dynamic';

export default async function AdminHome() {
  const ctx = await getCurrent();
  if (ctx.role !== 'admin') redirect('/admin/prayers');
  const p = ctx.parish;
  return <ParishSettings parish={{ ...p, logo_url: fileUrl(p.logo_path), hero_url: fileUrl(p.hero_image_path), song_url: fileUrl(p.prayer_song_path) }} voices={VOICES} ttsOn={ttsEnabled()} />;
}
