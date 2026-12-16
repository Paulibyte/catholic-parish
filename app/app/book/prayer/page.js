import { getCurrent } from '@/lib/auth';
import { bookingSettings } from '@/lib/bookings';
import PrayerRequestForm from '@/components/PrayerRequestForm';

export const dynamic = 'force-dynamic';
export default async function Prayer() {
  const { parish } = await getCurrent();
  return (
    <div className="page">
      <h1>Prayer request</h1>
      <p className="muted small" style={{ marginTop: -6 }}>&ldquo;Do not be anxious about anything, but in everything by prayer and petition, with thanksgiving, present your requests to God.&rdquo; Phil 4:6</p>
      {bookingSettings(parish).prayer_on ? <PrayerRequestForm /> : <p className="muted">Prayer requests are closed at the moment.</p>}
    </div>
  );
}
