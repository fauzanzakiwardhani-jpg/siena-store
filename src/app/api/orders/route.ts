import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { handleError, jsonError } from '@/lib/http';
import { clientIp, rateLimit } from '@/lib/rateLimit';
import { releaseExpiredTransactions } from '@/lib/transactions';
import { normalizeWhatsapp } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const INVOICE = /^INV-\d{8}-[A-Z0-9]{4}$/;

/** { invoices: [] } = daftar pesanan di perangkat ini; { invoice, whatsapp } = cari pesanan. */
export async function POST(req: Request) {
  try {
    if (!rateLimit(`orders:${clientIp(req)}`, 60, 10 * 60 * 1000)) return jsonError('Terlalu banyak percobaan. Coba lagi nanti.', 429);
    const body = await req.json().catch(() => null);
    const search = typeof body?.invoice === 'string';
    const invoices: string[] = (search ? [body.invoice.trim().toUpperCase()] : Array.isArray(body?.invoices) ? body.invoices : [])
      .filter((v: unknown) => typeof v === 'string' && INVOICE.test(v))
      .slice(0, 30);
    const phone = search ? normalizeWhatsapp(String(body?.whatsapp ?? '')) : null;
    if (search && (!invoices.length || !phone)) return jsonError('Isi nomor invoice dan WhatsApp dengan benar.');

    await releaseExpiredTransactions();
    const rows = await prisma.transaction.findMany({
      where: { invoiceNumber: { in: invoices }, ...(phone ? { customerWhatsapp: phone } : {}) },
      include: { items: { include: { product: { select: { name: true } } } } },
      orderBy: { createdAt: 'desc' },
    });
    if (search && !rows.length) return jsonError('Pesanan tidak ditemukan. Cek nomor invoice dan WhatsApp Anda.', 404);

    return NextResponse.json({
      orders: rows.map((t) => ({
        invoice: t.invoiceNumber,
        status: t.status,
        shippingStatus: t.shippingStatus,
        courier: t.courier,
        trackingNumber: t.trackingNumber,
        total: t.totalAmount,
        createdAt: t.createdAt.toISOString(),
        items: t.items.map((i) => `${i.product.name} × ${i.quantity}`),
      })),
    });
  } catch (e) {
    return handleError(e);
  }
}
