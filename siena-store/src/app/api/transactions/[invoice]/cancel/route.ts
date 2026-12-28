import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { HttpError, handleError, jsonError } from '@/lib/http';
import { clientIp, rateLimit } from '@/lib/rateLimit';
import { cleanText, normalizeWhatsapp } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request, { params }: { params: { invoice: string } }) {
  try {
    if (!rateLimit(`cancel:${clientIp(req)}`, 10, 10 * 60 * 1000)) {
      return jsonError('Terlalu banyak percobaan. Coba lagi beberapa menit lagi.', 429);
    }

    const invoiceNumber = cleanText(params.invoice, 40);
    if (!invoiceNumber) return jsonError('Nomor invoice tidak valid.', 400);

    let body: any;
    try {
      body = await req.json();
    } catch {
      return jsonError('Format permintaan tidak valid.', 400);
    }

    const whatsappInput = normalizeWhatsapp(cleanText(body?.whatsapp, 20));
    if (!whatsappInput) {
      return jsonError('Masukkan nomor WhatsApp yang digunakan saat memesan.', 400);
    }

    await prisma.$transaction(async (tx) => {
      const trx = await tx.transaction.findUnique({
        where: { invoiceNumber },
        include: { items: true },
      });

      if (!trx) throw new HttpError(404, 'Pesanan tidak ditemukan.');
      if (trx.customerWhatsapp !== whatsappInput) {
        throw new HttpError(403, 'Nomor WhatsApp tidak sesuai dengan data pesanan ini.');
      }
      if (trx.status !== 'pending') {
        throw new HttpError(409, 'Pesanan tidak dapat dibatalkan karena statusnya sudah berubah.');
      }

      // 1. Ubah status transaksi menjadi expired (dibatalkan)
      await tx.transaction.update({
        where: { id: trx.id },
        data: {
          status: 'expired',
          rejectionReason: 'Dibatalkan oleh pembeli',
        },
      });

      // 2. Kembalikan stok masing-masing produk secara atomik
      for (const item of trx.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}
