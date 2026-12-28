import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { clientIp, rateLimit } from '@/lib/rateLimit';
import { jsonError } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    if (!rateLimit(`cart-event:${clientIp(req)}`, 60, 5 * 60 * 1000)) {
      return jsonError('Terlalu banyak permintaan.', 429);
    }

    const body = await req.json().catch(() => null);
    const productId = Number(body?.productId);
    const quantity = Math.min(Math.max(Number(body?.quantity) || 1, 1), 10);

    if (!Number.isInteger(productId) || productId <= 0) {
      return jsonError('Product ID tidak valid.');
    }

    await prisma.cartEvent.create({
      data: { productId, quantity },
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
