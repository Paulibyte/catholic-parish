import { getCurrent } from '@/lib/auth';
import PasswordForm from '@/components/PasswordForm';

export const dynamic = 'force-dynamic';
export default async function Password() {
  const { user } = await getCurrent();
  return (
    <div className="page">
      <h1>{user.must_change_password ? 'Choose a new password' : 'Change password'}</h1>
      {user.must_change_password && <p className="muted small" style={{ marginTop: -6 }}>You signed in with a temporary password from the parish office. Please choose your own password to continue.</p>}
      <PasswordForm forced={user.must_change_password} />
    </div>
  );
}
