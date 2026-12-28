import { prisma } from './prisma';

/** Jumlah unit terjual per produk (hanya pesanan berstatus Lunas). */
export async function getSoldMap(): Promise<Map<number, number>> {
  const rows = await prisma.transactionItem.groupBy({
    by: ['productId'],
    where: { transaction: { status: 'paid' } },
    _sum: { quantity: true },
  });
  return new Map(rows.map((r) => [r.productId, r._sum.quantity ?? 0]));
}
