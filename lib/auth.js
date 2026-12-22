import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { COOKIE, signSession, verifySession } from './session';
import { one } from './db';

export const STAFF_ROLES = ['admin', 'priest', 'finance', 'catechist', 'shop'];
export const ROLE_LABELS = { member: 'Parishioner', catechist: 'Catechist', shop: 'Shop / Repository', finance: 'Finance / Treasurer', priest: 'Priest', admin: 'Parish Admin' };

/** Current user, their active parish and role there — always read fresh from the database. */
export async function getCurrent() {
  const s = await verifySession(cookies().get(COOKIE)?.value);
  if (!s?.uid) return null;
  const user = await one('SELECT id, name, email, phone, is_super_admin, session_version, must_change_password, deleted_at FROM users WHERE id = $1', [s.uid]);
  // A token from before a password change / "sign out everywhere" / account deletion is no longer valid.
  if (!user || user.deleted_at || (s.sv || 1) !== user.session_version) {
    const { redirect } = await import('next/navigation');
    redirect('/login?expired=1');
  }
  delete user.deleted_at;
  let parish = null, role = null, status = null;
  if (s.pid) {
    const row = await one(
      `SELECT p.*, m.role, m.status FROM parishes p
       JOIN memberships m ON m.parish_id = p.id AND m.user_id = $1
       WHERE p.id = $2`,
      [user.id, s.pid]
    );
    if (row) {
      ({ role, status, ...parish } = row);
    } else if (user.is_super_admin) {
      // Platform owner can manage any parish without being a member.
      parish = await one('SELECT * FROM parishes WHERE id = $1', [s.pid]);
      if (parish) { role = 'admin'; status = 'active'; }
    }
  }
  // Pending or blocked members must not get any parish page: pages render alongside the layout,
  // so the check has to happen here, before any page data is produced. (API routes check status themselves.)
  if (parish && status !== 'active' && !user.is_super_admin) {
    const { headers } = await import('next/headers');
    const path = headers().get('x-pathname') || '';
    if (path.startsWith('/app') || path.startsWith('/admin')) {
      const { redirect } = await import('next/navigation');
      redirect('/pending');
    }
  }
  // Never let the encrypted Paystack secret travel to pages or the browser.
  if (parish) { parish.paystack_enabled = Boolean(parish.paystack_secret_enc); delete parish.paystack_secret_enc; }
  return { user, parish, role, status };
}

export async function setSessionCookie(res, payload) {
  if (payload.uid && payload.sv === undefined) payload.sv = (await one('SELECT session_version FROM users WHERE id = $1', [payload.uid]))?.session_version || 1;
  res.cookies.set(COOKIE, await signSession(payload), {
    httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 60,
    secure: process.env.NODE_ENV === 'production' && process.env.INSECURE_COOKIES !== '1',
  });
  return res;
}

export function jsonError(message, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/** For API routes: returns ctx or a NextResponse error. */
export async function requireMember({ roles } = {}) {
  const ctx = await getCurrent();
  if (!ctx) return { error: jsonError('Please sign in.', 401) };
  if (!ctx.parish || ctx.status !== 'active') return { error: jsonError('You are not an active member of a parish.', 403) };
  if (roles && !roles.includes(ctx.role) && !ctx.user.is_super_admin) return { error: jsonError('You do not have permission for this.', 403) };
  return { ctx };
}

export async function requireSuper() {
  const ctx = await getCurrent();
  if (!ctx?.user?.is_super_admin) return { error: jsonError('Platform owner only.', 403) };
  return { ctx };
}

/** For pages: layouts render in parallel with pages, so each protected page must check access itself. */
export async function requireSuperPage() {
  const ctx = await getCurrent();
  if (!ctx?.user?.is_super_admin) {
    const { redirect } = await import('next/navigation');
    redirect('/app');
  }
  return ctx;
}
