import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { handleError, jsonError } from '@/lib/http';
import { clientIp, rateLimit } from '@/lib/rateLimit';
import { releaseExpiredTransactions } from '@/lib/transactions';
import { toNotifyTx, withItems } from '@/lib/mappers';
import { notifyProofUploaded } from '@/lib/notificationService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request, { params }: { params: { invoice: string } }) {
  try {
    if (!rateLimit(`confirm:${clientIp(req)}`, 10, 10 * 60 * 1000)) {
      return jsonError('Terlalu banyak percobaan. Coba lagi beberapa menit lagi.', 429);
    }
    const invoice = params.invoice;
    if (!/^INV-\d{8}-[A-Z0-9]{4}$/.test(invoice)) return jsonError('Invoice tidak ditemukan.', 404);

    await releaseExpiredTransactions();

    const trx = await prisma.transaction.findUnique({ where: { invoiceNumber: invoice } });
    if (!trx) return jsonError('Invoice tidak ditemukan.', 404);
    if (trx.status === 'expired') return jsonError('Waktu pembayaran sudah habis. Silakan buat pesanan baru.', 409);
    if (trx.status !== 'pending') return jsonError('Pesanan ini sudah dikonfirmasi atau diproses.', 409);

    if (trx.uniqueCode === 0) return jsonError('Pesanan ini diverifikasi otomatis, tidak perlu bukti.', 409);

    // Update bersyarat → aman jika dua request datang bersamaan
    const upd = await prisma.transaction.updateMany({
      where: { id: trx.id, status: 'pending' },
      data: { status: 'waiting_verification' },
    });
    if (upd.count === 0) return jsonError('Pesanan ini sudah dikonfirmasi atau kedaluwarsa.', 409);

    const fresh = await prisma.transaction.findUnique({ where: { id: trx.id }, include: withItems });
    if (fresh) await notifyProofUploaded(toNotifyTx(fresh)).catch((e) => console.error('[notif] proof:', e));

    return NextResponse.json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}
