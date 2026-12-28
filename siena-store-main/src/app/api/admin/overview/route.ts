import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/adminAuth';
import { handleError } from '@/lib/http';
import { PERIOD_OPTIONS } from '@/lib/constants';
import { releaseExpiredTransactions } from '@/lib/transactions';
import { buildOverview } from '@/lib/analytics';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    await releaseExpiredTransactions();
    const raw = Number(new URL(req.url).searchParams.get('days'));
    const days = PERIOD_OPTIONS.some((p) => p.days === raw) ? raw : 7;
    return NextResponse.json(await buildOverview(days));
  } catch (e) {
    return handleError(e);
  }
}
