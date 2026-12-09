import { NextResponse } from 'next/server';
import { checkAdminCredentials, sessionCookieOptions } from '@/lib/adminAuth';
import { createSessionToken } from '@/lib/session';
import { SESSION_COOKIE } from '@/lib/constants';
import { clientIp, rateLimit } from '@/lib/rateLimit';
import { jsonError, handleError } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    if (!rateLimit(`login:${clientIp(req)}`, 8, 15 * 60 * 1000)) {
      return jsonError('Terlalu banyak percobaan login. Coba lagi dalam 15 menit.', 429);
    }
    let body: any;
    try {
      body = await req.json();
    } catch {
      return jsonError('Format permintaan tidak valid.');
    }
    const email = typeof body?.email === 'string' ? body.email : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!checkAdminCredentials(email, password)) {
      return jsonError('Email atau password salah.', 401);
    }
    const token = await createSessionToken(email.trim().toLowerCase());
    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
    return res;
  } catch (e) {
    return handleError(e);
  }
}
