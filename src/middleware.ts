import { NextRequest, NextResponse } from 'next/server';
import { verifySessionToken } from '@/lib/session';
import { SESSION_COOKIE } from '@/lib/constants';

// Lapisan 1: seluruh /admin/* dan /api/admin/* wajib punya sesi valid.
// (Lapisan 2: setiap handler API admin memanggil requireAdminApi() lagi.)
const PUBLIC_ADMIN_PATHS = ['/admin/login', '/api/admin/login'];

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const session = await verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value);

  if (PUBLIC_ADMIN_PATHS.includes(pathname)) {
    // Sudah login → tidak perlu melihat halaman login lagi
    if (session && pathname === '/admin/login') {
      return NextResponse.redirect(new URL('/admin/dashboard', req.url));
    }
    return NextResponse.next();
  }

  if (session) return NextResponse.next();

  if (pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const url = new URL('/admin/login', req.url);
  url.searchParams.set('next', pathname + search);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
};
