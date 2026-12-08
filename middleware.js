import { NextResponse } from 'next/server';
import { COOKIE, verifySession } from './lib/session';

export async function middleware(req) {
  const s = await verifySession(req.cookies.get(COOKIE)?.value);
  if (!s?.uid) {
    const url = new URL('/login', req.url);
    url.searchParams.set('next', req.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ['/app/:path*', '/admin/:path*', '/super/:path*'] };
