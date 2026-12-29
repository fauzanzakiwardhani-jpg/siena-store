import { NextResponse } from 'next/server';
import { handleError, jsonError } from '@/lib/http';
import { releaseExpiredTransactions } from '@/lib/transactions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Dipanggil penjadwal (Vercel Cron / cron-job.org) agar pesanan batal walau tidak ada pengunjung.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return jsonError('Unauthorized', 401);
  }
  try {
    return NextResponse.json({ released: await releaseExpiredTransactions() });
  } catch (e) {
    return handleError(e);
  }
}
