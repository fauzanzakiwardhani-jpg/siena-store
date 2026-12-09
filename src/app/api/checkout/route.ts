import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { HttpError, handleError, jsonError } from '@/lib/http';
import { clientIp, rateLimit } from '@/lib/rateLimit';
import { cleanText, isEmail, normalizeWhatsapp } from '@/lib/validation';
import { MAX_QTY_PER_ITEM, PAYMENT_METHODS, PAYMENT_WINDOW_MINUTES, type PaymentMethod } from '@/lib/constants';
import { generateInvoiceNumber, pickUniqueCode, releaseExpiredTransactions } from '@/lib/transactions';
import { toNotifyTx, withItems } from '@/lib/mappers';
import { notifyCheckoutCreated } from '@/lib/notificationService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    if (!rateLimit(`checkout:${clientIp(req)}`, 10, 10 * 60 * 1000)) {
      return jsonError('Terlalu banyak percobaan. Coba lagi beberapa menit lagi.', 429);
    }

    let body: any;
    try {
      body = await req.json();
    } catch {
      return jsonError('Format permintaan tidak valid.');
    }

    const customerName = cleanText(body?.customerName, 80);
    const customerEmail = cleanText(body?.customerEmail, 120).toLowerCase();
    const customerWhatsapp = normalizeWhatsapp(cleanText(body?.customerWhatsapp, 20));
    const paymentMethod = body?.paymentMethod as PaymentMethod;

    if (customerName.length < 2) return jsonError('Nama minimal 2 karakter.');
    if (!isEmail(customerEmail)) return jsonError('Format email tidak valid.');
    if (!customerWhatsapp) return jsonError('Nomor WhatsApp tidak valid (contoh: 081234567890).');
    if (!PAYMENT_METHODS.includes(paymentMethod)) return jsonError('Metode pembayaran tidak valid.');
    if (!Array.isArray(body?.items) || body.items.length === 0 || body.items.length > 20) {
      return jsonError('Keranjang kosong.');
    }

    // Gabungkan item duplikat & validasi — HANYA productId + quantity yang dipercaya dari klien
    const wanted = new Map<number, number>();
    for (const it of body.items) {
      const productId = Number(it?.productId);
      const quantity = Number(it?.quantity);
      if (!Number.isInteger(productId) || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY_PER_ITEM) {
        return jsonError(`Jumlah per produk harus 1–${MAX_QTY_PER_ITEM}.`);
      }
      wanted.set(productId, Math.min((wanted.get(productId) ?? 0) + quantity, MAX_QTY_PER_ITEM));
    }

    // Lepaskan stok dari pesanan kedaluwarsa dulu agar stok akurat
    await releaseExpiredTransactions();

    const created = await prisma.$transaction(
      async (tx) => {
        const ids = Array.from(wanted.keys());
        const products = await tx.product.findMany({ where: { id: { in: ids } } });
        if (products.length !== ids.length) throw new HttpError(400, 'Ada produk yang tidak ditemukan.');

        let subtotal = 0;
        const lines: { productId: number; quantity: number; priceAtPurchase: number }[] = [];
        for (const p of products) {
          const qty = wanted.get(p.id)!;
          // Kurangi stok secara atomik; gagal jika stok tidak cukup
          const dec = await tx.product.updateMany({
            where: { id: p.id, stock: { gte: qty } },
            data: { stock: { decrement: qty } },
          });
          if (dec.count === 0) throw new HttpError(409, `Stok "${p.name}" tidak mencukupi.`);
          subtotal += p.price * qty; // harga SELALU dari database
          lines.push({ productId: p.id, quantity: qty, priceAtPurchase: p.price });
        }

        const uniqueCode = await pickUniqueCode(tx);
        if (uniqueCode === null) throw new HttpError(503, 'Sistem sedang penuh, coba lagi beberapa saat.');
        const invoiceNumber = await generateInvoiceNumber(tx);

        return tx.transaction.create({
          data: {
            invoiceNumber,
            customerName,
            customerEmail,
            customerWhatsapp,
            subtotal,
            uniqueCode,
            totalAmount: subtotal + uniqueCode,
            paymentMethod,
            status: 'pending',
            expiredAt: new Date(Date.now() + PAYMENT_WINDOW_MINUTES * 60 * 1000),
            items: { create: lines },
          },
          include: withItems,
        });
      },
      { timeout: 15000, maxWait: 10000 }
    );

    // Notifikasi tidak boleh menggagalkan checkout
    await notifyCheckoutCreated(toNotifyTx(created)).catch((e) => console.error('[notif] checkout:', e));

    return NextResponse.json({ invoiceNumber: created.invoiceNumber });
  } catch (e) {
    return handleError(e);
  }
}
