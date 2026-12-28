import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { HttpError, handleError, jsonError } from '@/lib/http';
import { clientIp, rateLimit } from '@/lib/rateLimit';
import { cleanText, isEmail, normalizeWhatsapp } from '@/lib/validation';
import {
  INDONESIA_PROVINCES,
  MAX_QTY_PER_ITEM,
  PAYMENT_METHODS,
  PAYMENT_WINDOW_MINUTES,
  isJavaProvince,
  type PaymentMethod,
} from '@/lib/constants';
import { generateInvoiceNumber, pickUniqueCode, releaseExpiredTransactions } from '@/lib/transactions';
import { toNotifyTx, withItems } from '@/lib/mappers';
import { notifyAdminNewOrder, notifyCheckoutCreated } from '@/lib/notificationService';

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
    const province = cleanText(body?.province, 60);
    const city = cleanText(body?.city, 80);
    const shippingAddress = cleanText(body?.shippingAddress, 300);
    const paymentMethod = body?.paymentMethod as PaymentMethod;

    if (customerName.length < 2) return jsonError('Nama minimal 2 karakter.');
    if (!isEmail(customerEmail)) return jsonError('Format email tidak valid.');
    if (!customerWhatsapp) return jsonError('Nomor WhatsApp tidak valid (contoh: 081234567890).');
    if (!(INDONESIA_PROVINCES as readonly string[]).includes(province)) {
      return jsonError('Pilih provinsi pengiriman yang valid.');
    }
    if (city.length < 3) return jsonError('Nama kota/kabupaten wajib diisi.');
    if (shippingAddress.length < 10) return jsonError('Alamat lengkap minimal 10 karakter.');
    if (!PAYMENT_METHODS.includes(paymentMethod)) return jsonError('Metode pembayaran tidak valid.');
    if (!Array.isArray(body?.items) || body.items.length === 0 || body.items.length > 20) {
      return jsonError('Keranjang kosong.');
    }

    const wanted = new Map<number, number>();
    for (const it of body.items) {
      const productId = Number(it?.productId);
      const quantity = Number(it?.quantity);
      if (!Number.isInteger(productId) || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY_PER_ITEM) {
        return jsonError(`Jumlah per produk harus 1–${MAX_QTY_PER_ITEM}.`);
      }
      wanted.set(productId, Math.min((wanted.get(productId) ?? 0) + quantity, MAX_QTY_PER_ITEM));
    }

    await releaseExpiredTransactions();

    const javaOrder = isJavaProvince(province);
    const initialStatus = javaOrder ? 'pending' : 'waiting_shipping';
    // Beri jeda 24 jam sebelum expired jika menunggu admin menghitung ongkir luar Jawa
    const expiryMinutes = javaOrder ? PAYMENT_WINDOW_MINUTES : 24 * 60;

    const created = await prisma.$transaction(
      async (tx) => {
        const ids = Array.from(wanted.keys());
        const products = await tx.product.findMany({ where: { id: { in: ids } } });
        if (products.length !== ids.length) throw new HttpError(400, 'Ada produk yang tidak ditemukan.');

        let subtotal = 0;
        const lines: { productId: number; quantity: number; priceAtPurchase: number }[] = [];
        for (const p of products) {
          const qty = wanted.get(p.id)!;
          const dec = await tx.product.updateMany({
            where: { id: p.id, stock: { gte: qty } },
            data: { stock: { decrement: qty } },
          });
          if (dec.count === 0) throw new HttpError(409, `Stok "${p.name}" tidak mencukupi.`);
          subtotal += p.price * qty;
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
            province,
            city,
            shippingAddress,
            subtotal,
            shippingCost: 0,
            shippingNote: javaOrder ? 'Gratis Ongkir Pulau Jawa' : null,
            uniqueCode,
            totalAmount: subtotal + uniqueCode,
            paymentMethod,
            status: initialStatus,
            expiredAt: new Date(Date.now() + expiryMinutes * 60 * 1000),
            items: { create: lines },
          },
          include: withItems,
        });
      },
      { timeout: 15000, maxWait: 10000 }
    );

    const info = toNotifyTx(created);
    await Promise.all([
      notifyCheckoutCreated(info).catch((e) => console.error('[notif] checkout:', e)),
      notifyAdminNewOrder(info).catch((e) => console.error('[notif] admin:', e)),
    ]);

    return NextResponse.json({ invoiceNumber: created.invoiceNumber });
  } catch (e) {
    return handleError(e);
  }
}
