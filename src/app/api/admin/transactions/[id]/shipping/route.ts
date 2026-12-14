import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/adminAuth';
import { HttpError, handleError, jsonError } from '@/lib/http';
import { cleanText } from '@/lib/validation';
import { PAYMENT_WINDOW_MINUTES } from '@/lib/constants';
import { toNotifyTx, toTxRow, withItems } from '@/lib/mappers';
import { notifyCheckoutCreated } from '@/lib/notificationService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const id = Number(params.id);
    if (!Number.isInteger(id)) return jsonError('ID transaksi tidak valid.');

    let body: any;
    try {
      body = await req.json();
    } catch {
      return jsonError('Format permintaan tidak valid.');
    }

    const shippingCost = Number(body?.shippingCost);
    const shippingNote = cleanText(body?.shippingNote, 200);

    if (!Number.isInteger(shippingCost) || shippingCost < 0 || shippingCost > 5_000_000) {
      return jsonError('Nominal ongkos kirim tidak valid.');
    }

    await prisma.$transaction(async (tx) => {
      const existing = await tx.transaction.findUnique({ where: { id } });
      if (!existing) throw new HttpError(404, 'Transaksi tidak ditemukan.');
      if (existing.status !== 'waiting_shipping' && existing.status !== 'pending') {
        throw new HttpError(409, 'Ongkos kirim hanya bisa diatur sebelum pembeli mengunggah bukti bayar.');
      }

      const newTotal = existing.subtotal + shippingCost + existing.uniqueCode;

      await tx.transaction.update({
        where: { id },
        data: {
          shippingCost,
          shippingNote: shippingNote || null,
          totalAmount: newTotal,
          status: 'pending',
          expiredAt: new Date(Date.now() + PAYMENT_WINDOW_MINUTES * 60 * 1000),
        },
      });
    });

    const fresh = await prisma.transaction.findUnique({ where: { id }, include: withItems });
    if (!fresh) return jsonError('Transaksi tidak ditemukan.', 404);

    // Kirim notifikasi tagihan baru (sudah termasuk ongkir) ke WA & email pembeli
    await notifyCheckoutCreated(toNotifyTx(fresh)).catch((e) => console.error('[notif] shipping:', e));

    return NextResponse.json({ item: toTxRow(fresh) });
  } catch (e) {
    return handleError(e);
  }
}
