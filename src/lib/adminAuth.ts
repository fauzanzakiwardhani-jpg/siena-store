import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';
import { createHash, timingSafeEqual } from 'crypto';
import { SESSION_COOKIE, SESSION_TTL_SECONDS } from './constants';
import { verifySessionToken } from './session';

/** Validasi ulang sesi di sisi server (lapisan kedua setelah middleware). */
export async function getAdminSession(): Promise<{ email: string } | null> {
  const token = cookies().get(SESSION_COOKIE)?.value;
  const session = await verifySessionToken(token);
  if (!session) return null;
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!adminEmail || session.email.toLowerCase() !== adminEmail) return null;
  return session;
}

/** Dipakai di awal setiap handler /api/admin/*. Return Response 401 bila tidak sah, null bila lolos. */
export async function requireAdminApi(): Promise<NextResponse | null> {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return null;
}

/** Dipakai di server component halaman admin. */
export async function requireAdminPage(): Promise<{ email: string }> {
  const session = await getAdminSession();
  if (!session) redirect('/admin/login');
  return session;
}

function sha(s: string) {
  return createHash('sha256').update(s).digest();
}

export function checkAdminCredentials(email: string, password: string): boolean {
  const e = process.env.ADMIN_EMAIL ?? '';
  const p = process.env.ADMIN_PASSWORD ?? '';
  if (!e || !p) return false;
  const okEmail = timingSafeEqual(sha(email.trim().toLowerCase()), sha(e.trim().toLowerCase()));
  const okPass = timingSafeEqual(sha(password), sha(p));
  return okEmail && okPass;
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: SESSION_TTL_SECONDS,
};
