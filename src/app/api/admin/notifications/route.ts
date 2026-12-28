import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/adminAuth';
import { handleError } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Pesanan terbaru untuk lonceng notifikasi admin + jumlah pesanan yang butuh tindakan. */
export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const [rows, action] = await Promise.all([
      prisma.transaction.findMany({
        orderBy: { updatedAt: 'desc' },
        take: 30,
        select: { id: true, invoiceNumber: true, customerName: true, totalAmount: true, status: true, createdAt: true, city: true },
      }),
      prisma.transaction.count({ where: { status: { in: ['waiting_shipping', 'waiting_verification'] } } }),
    ]);
    return NextResponse.json({
      actionCount: action,
      items: rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
    });
  } catch (e) {
    return handleError(e);
  }
}
