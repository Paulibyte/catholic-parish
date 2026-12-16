import { requireSuperPage } from '@/lib/auth';
import { getSetting } from '@/lib/settings';
import { fileUrl } from '@/lib/storage';
import AppUpload from '@/components/admin/AppUpload';

export const dynamic = 'force-dynamic';

export default async function SuperApp() {
  await requireSuperPage();
  const app = await getSetting('app');
  return <AppUpload app={{ ...app, url: fileUrl(app.apk_path) }} />;
}
