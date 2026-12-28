import { prisma } from './prisma';
import { PERIOD_OPTIONS } from './constants';
import { startOfDayWib, wibDate } from './format';

const DAY = 86_400_000;
const WIB_OFFSET = 7 * 3_600_000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const WEEKDAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export interface SeriesPoint { label: string; revenue: number; items: number; orders: number }
export interface RecentTx { id: number; invoiceNumber: string; customerName: string; createdAt: string; totalAmount: number; paymentMethod: string; status: string }
export interface Overview {
  days: number;
  since: string; // YYYY-MM-DD (WIB)
  until: string;
  revenue: number;
  prevRevenue: number;
  orders: number;
  itemsSold: number;
  activeProducts: number;
  unpaidCount: number;
  unpaidAmount: number;
  actionCount: number;
  series: SeriesPoint[];
  periods: { days: number; revenue: number; orders: number }[];
  recent: RecentTx[];
}

/** Tanggal/jam menurut WIB tanpa Intl (geser +7 jam lalu baca sebagai UTC). */
function wib(t: number) {
  const d = new Date(t + WIB_OFFSET);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth(), day: d.getUTCDate(), h: d.getUTCHours(), wd: d.getUTCDay(), key: d.toISOString().slice(0, 10) };
}

interface Bucket { key: string; label: string }

function buildBuckets(days: number, sinceMs: number): { buckets: Bucket[]; keyOf: (t: number) => string } {
  if (days === 1) {
    return {
      buckets: Array.from({ length: 24 }, (_, h) => ({ key: String(h), label: String(h).padStart(2, '0') })),
      keyOf: (t) => String(wib(t).h),
    };
  }
  if (days <= 30) {
    const buckets: Bucket[] = [];
    for (let i = 0; i < days; i++) {
      const w = wib(sinceMs + i * DAY);
      buckets.push({ key: w.key, label: days === 7 ? WEEKDAYS[w.wd] : `${w.day} ${MONTHS[w.m]}` });
    }
    return { buckets, keyOf: (t) => wib(t).key };
  }
  if (days <= 90) {
    // per minggu (7 hari) dihitung dari tanggal awal periode
    const n = Math.ceil(days / 7);
    const buckets: Bucket[] = Array.from({ length: n }, (_, i) => {
      const w = wib(sinceMs + i * 7 * DAY);
      return { key: String(i), label: `${w.day} ${MONTHS[w.m]}` };
    });
    return { buckets, keyOf: (t) => String(Math.min(n - 1, Math.floor((t - sinceMs) / (7 * DAY)))) };
  }
  // per bulan
  const buckets: Bucket[] = [];
  const first = wib(sinceMs);
  let y = first.y, m = first.m;
  const last = wib(Date.now());
  while (y < last.y || (y === last.y && m <= last.m)) {
    buckets.push({ key: `${y}-${m}`, label: MONTHS[m] });
    m += 1; if (m > 11) { m = 0; y += 1; }
  }
  return { buckets, keyOf: (t) => { const w = wib(t); return `${w.y}-${w.m}`; } };
}

export async function buildOverview(days: number): Promise<Overview> {
  const todayStart = startOfDayWib(wibDate());
  const since = new Date(todayStart.getTime() - (days - 1) * DAY);
  const prevSince = new Date(since.getTime() - days * DAY);

  // Pesanan lunas dihitung menurut tanggal bayar (data lama tanpa paidAt → tanggal dibuat)
  const inRange = (from: Date, to?: Date) => ({
    status: 'paid',
    OR: [
      { paidAt: { gte: from, ...(to ? { lt: to } : {}) } },
      { paidAt: null, createdAt: { gte: from, ...(to ? { lt: to } : {}) } },
    ],
  });

  const [paid, prev, periods, unpaid, action, recent, activeProducts] = await Promise.all([
    prisma.transaction.findMany({
      where: inRange(since),
      select: { totalAmount: true, paidAt: true, createdAt: true, items: { select: { quantity: true } } },
    }),
    prisma.transaction.aggregate({ where: inRange(prevSince, since), _sum: { totalAmount: true } }),
    Promise.all(PERIOD_OPTIONS.map(async ({ days: d }) => {
      const from = new Date(todayStart.getTime() - (d - 1) * DAY);
      const a = await prisma.transaction.aggregate({ where: inRange(from), _sum: { totalAmount: true }, _count: true });
      return { days: d, revenue: a._sum.totalAmount ?? 0, orders: a._count };
    })),
    prisma.transaction.aggregate({
      where: { status: { in: ['waiting_shipping', 'pending', 'waiting_verification'] } },
      _sum: { totalAmount: true }, _count: true,
    }),
    prisma.transaction.count({ where: { status: { in: ['waiting_shipping', 'waiting_verification'] } } }),
    prisma.transaction.findMany({ orderBy: { createdAt: 'desc' }, take: 8 }),
    prisma.product.count({ where: { stock: { gt: 0 } } }),
  ]);

  const { buckets, keyOf } = buildBuckets(days, since.getTime());
  const map = new Map(buckets.map((b) => [b.key, { label: b.label, revenue: 0, items: 0, orders: 0 }]));
  let revenue = 0, itemsSold = 0;
  for (const t of paid) {
    const at = (t.paidAt ?? t.createdAt).getTime();
    const qty = t.items.reduce((s, i) => s + i.quantity, 0);
    revenue += t.totalAmount; itemsSold += qty;
    const slot = map.get(keyOf(at));
    if (slot) { slot.revenue += t.totalAmount; slot.items += qty; slot.orders += 1; }
  }

  return {
    days,
    since: wibDate(since),
    until: wibDate(),
    revenue,
    prevRevenue: prev._sum.totalAmount ?? 0,
    orders: paid.length,
    itemsSold,
    activeProducts,
    unpaidCount: unpaid._count,
    unpaidAmount: unpaid._sum.totalAmount ?? 0,
    actionCount: action,
    series: [...map.values()],
    periods,
    recent: recent.map((r) => ({
      id: r.id, invoiceNumber: r.invoiceNumber, customerName: r.customerName, createdAt: r.createdAt.toISOString(),
      totalAmount: r.totalAmount, paymentMethod: r.paymentMethod, status: r.status,
    })),
  };
}
