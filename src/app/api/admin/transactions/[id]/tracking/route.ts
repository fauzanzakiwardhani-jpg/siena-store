import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/adminAuth';
import { HttpError, handleError, jsonError } from '@/lib/http';
import { cleanText } from '@/lib/validation';
import { COURIERS, SHIPPING_STATUSES, type ShippingStatus } from '@/lib/constants';
import { toTxRow, withItems } from '@/lib/mappers';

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

    const courier = cleanText(body?.courier, 60);
    const trackingNumber = cleanText(body?.trackingNumber, 80).toUpperCase();
    const shippingStatus = body?.shippingStatus as ShippingStatus;

    if (!SHIPPING_STATUSES.includes(shippingStatus)) {
      return jsonError('Status pengiriman tidak valid.');
    }
    if (courier && !(COURIERS as readonly string[]).includes(courier)) return jsonError('Ekspedisi harus JNE atau J&T.');
    if ((shippingStatus === 'shipped' || shippingStatus === 'delivered') && (!courier || trackingNumber.length < 4)) {
      return jsonError('Nama kurir dan nomor resi wajib diisi saat status Dikirim / Diterima.');
    }

    await prisma.$transaction(async (tx) => {
      const existing = await tx.transaction.findUnique({ where: { id } });
      if (!existing) throw new HttpError(404, 'Transaksi tidak ditemukan.');
      if (existing.status !== 'paid') {
        throw new HttpError(409, 'Resi pengiriman hanya dapat diatur untuk transaksi berstatus Lunas.');
      }

      await tx.transaction.update({
        where: { id },
        data: {
          courier: courier || null,
          trackingNumber: trackingNumber || null,
          shippingStatus,
        },
      });
    });

    const fresh = await prisma.transaction.findUnique({ where: { id }, include: withItems });
    if (!fresh) return jsonError('Transaksi tidak ditemukan.', 404);

    return NextResponse.json({ item: toTxRow(fresh) });
  } catch (e) {
    return handleError(e);
  }
}
