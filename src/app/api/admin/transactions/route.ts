import { NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/adminAuth';
import { handleError } from '@/lib/http';
import { STATUSES, type TxStatus } from '@/lib/constants';
import { releaseExpiredTransactions } from '@/lib/transactions';
import { startOfDayWib, wibDate } from '@/lib/format';
import { toTxRow, withItems } from '@/lib/mappers';
import { cleanText } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    await releaseExpiredTransactions();

    const url = new URL(req.url);
    const statusParam = url.searchParams.get('status') ?? 'all';
    const q = cleanText(url.searchParams.get('q'), 60);

    const where: Prisma.TransactionWhereInput = {};
    if ((STATUSES as readonly string[]).includes(statusParam)) where.status = statusParam as TxStatus;
    if (q) where.OR = [{ invoiceNumber: { contains: q } }, { customerName: { contains: q } }];

    const todayStart = startOfDayWib(wibDate());
    const [rows, paidAgg, waiting, pending, today, cartEventsCount, paidCount] = await Promise.all([
      prisma.transaction.findMany({ where, include: withItems, orderBy: { createdAt: 'desc' }, take: 300 }),
      prisma.transaction.aggregate({ where: { status: 'paid' }, _sum: { totalAmount: true } }),
      prisma.transaction.count({ where: { status: 'waiting_verification' } }),
      prisma.transaction.count({ where: { status: 'pending' } }),
      prisma.transaction.count({ where: { createdAt: { gte: todayStart } } }),
      prisma.cartEvent.count(),
      prisma.transaction.count({ where: { status: 'paid' } }),
    ]);

    return NextResponse.json({
      kpi: {
        revenue: paidAgg._sum.totalAmount ?? 0,
        waitingVerification: waiting,
        pending,
        today,
        cartEvents: cartEventsCount,
        paidOrders: paidCount,
      },
      items: rows.map(toTxRow),
    });
  } catch (e) {
    return handleError(e);
  }
}
