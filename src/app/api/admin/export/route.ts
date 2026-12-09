import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/adminAuth';
import { handleError, jsonError } from '@/lib/http';
import { formatDateTime, startOfDayWib } from '@/lib/format';
import { METHOD_LABEL, type PaymentMethod } from '@/lib/constants';
import { withItems } from '@/lib/mappers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Cegah CSV/Formula injection di Excel
function cell(v: string | number | null | undefined): string {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET(req: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const url = new URL(req.url);
    const from = url.searchParams.get('from') ?? '';
    const to = url.searchParams.get('to') ?? '';
    const re = /^\d{4}-\d{2}-\d{2}$/;
    if (!re.test(from) || !re.test(to)) return jsonError('Parameter from & to wajib format YYYY-MM-DD.');
    const start = startOfDayWib(from);
    const end = new Date(startOfDayWib(to).getTime() + 24 * 60 * 60 * 1000);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) return jsonError('Rentang tanggal tidak valid.');

    const rows = await prisma.transaction.findMany({
      where: { status: 'paid', createdAt: { gte: start, lt: end } },
      include: withItems,
      orderBy: { createdAt: 'asc' },
    });

    const header = ['Invoice', 'Tanggal (WIB)', 'Nama Pembeli', 'Email', 'WhatsApp', 'Produk', 'Subtotal', 'Kode Unik', 'Total', 'Metode', 'Nama Pengirim'];
    const lines = [header.map(cell).join(',')];
    for (const t of rows) {
      lines.push(
        [
          t.invoiceNumber,
          formatDateTime(t.createdAt),
          t.customerName,
          t.customerEmail,
          t.customerWhatsapp,
          t.items.map((i) => `${i.product.name} x${i.quantity}`).join('; '),
          t.subtotal,
          t.uniqueCode,
          t.totalAmount,
          METHOD_LABEL[t.paymentMethod as PaymentMethod] ?? t.paymentMethod,
          t.senderName,
        ]
          .map(cell)
          .join(',')
      );
    }
    const total = rows.reduce((a, t) => a + t.totalAmount, 0);
    lines.push(['', '', '', '', '', 'TOTAL', '', '', total, '', ''].map(cell).join(','));

    return new Response('\uFEFF' + lines.join('\r\n'), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="siena-transaksi-lunas_${from}_${to}.csv"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (e) {
    return handleError(e);
  }
}
