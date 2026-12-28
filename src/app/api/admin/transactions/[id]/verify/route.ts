import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/adminAuth';
import { HttpError, handleError, jsonError } from '@/lib/http';
import { cleanText } from '@/lib/validation';
import { restoreStock } from '@/lib/transactions';
import { toNotifyTx, toTxRow, withItems } from '@/lib/mappers';
import { notifyStatusChanged } from '@/lib/notificationService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const id = Number(params.id);
    if (!Number.isInteger(id)) return jsonError('ID tidak valid.');

    let body: any;
    try {
      body = await req.json();
    } catch {
      return jsonError('Format permintaan tidak valid.');
    }
    const action = body?.action;
    if (action !== 'paid' && action !== 'rejected') return jsonError('Aksi tidak valid.');
    const reason = cleanText(body?.reason, 200);
    if (action === 'rejected' && reason.length < 3) return jsonError('Alasan penolakan wajib diisi.');

    await prisma.$transaction(async (tx) => {
      const current = await tx.transaction.findUnique({ where: { id }, include: { items: true } });
      const allowed = action === 'paid' ? ['pending', 'waiting_verification', 'expired'] : ['waiting_verification'];
      if (!current || !allowed.includes(current.status)) throw new HttpError(409, 'Status transaksi sudah berubah.');
      // Update bersyarat: gagal jika status berubah di antara baca dan tulis
      const upd = await tx.transaction.updateMany({
        where: { id, status: current.status },
        data: action === 'paid' ? { status: 'paid', paidAt: new Date(), rejectionReason: null } : { status: 'rejected', rejectionReason: reason },
      });
      if (upd.count === 0) throw new HttpError(409, 'Status transaksi sudah berubah.');
      // Sudah hangus = stok telah dikembalikan, jadi potong lagi
      if (current.status === 'expired') {
        for (const it of current.items) {
          const dec = await tx.product.updateMany({ where: { id: it.productId, stock: { gte: it.quantity } }, data: { stock: { decrement: it.quantity } } });
          if (dec.count === 0) throw new HttpError(409, 'Stok sudah tidak cukup. Hubungi pembeli untuk pengembalian dana.');
        }
      }
      if (action === 'rejected') await restoreStock(tx, id);
    });

    const fresh = await prisma.transaction.findUnique({ where: { id }, include: withItems });
    if (!fresh) return jsonError('Transaksi tidak ditemukan.', 404);

    await notifyStatusChanged(toNotifyTx(fresh), action).catch((e) => console.error('[notif] status:', e));
    return NextResponse.json({ item: toTxRow(fresh) });
  } catch (e) {
    return handleError(e);
  }
}
