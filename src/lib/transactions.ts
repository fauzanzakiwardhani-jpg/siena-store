import { randomInt } from 'crypto';
import type { Prisma } from '@prisma/client';
import { prisma } from './prisma';
import { wibDate } from './format';

type Tx = Prisma.TransactionClient;

/** Kembalikan stok semua item pada sebuah transaksi. */
export async function restoreStock(tx: Tx, transactionId: number): Promise<void> {
  const items = await tx.transactionItem.findMany({ where: { transactionId } });
  for (const it of items) {
    await tx.product.update({ where: { id: it.productId }, data: { stock: { increment: it.quantity } } });
  }
}

/**
 * Ubah transaksi yang belum dibayar (`pending` / `waiting_shipping`) dan lewat `expiredAt`
 * menjadi `expired`, lalu kembalikan stok. `waiting_verification` tidak disentuh karena
 * pembeli sudah mengaku transfer.
 * Idempotent: update memakai kondisi status + expiredAt sehingga stok tidak pernah dikembalikan dua kali.
 */
export async function releaseExpiredTransactions(): Promise<number> {
  const now = new Date();
  const overdue: Prisma.TransactionWhereInput = {
    status: { in: ['pending', 'waiting_shipping'] },
    expiredAt: { lt: now },
  };
  const expired = await prisma.transaction.findMany({
    where: overdue,
    select: { id: true },
  });
  let released = 0;
  for (const { id } of expired) {
    await prisma.$transaction(async (tx) => {
      const res = await tx.transaction.updateMany({
        where: { id, ...overdue },
        data: { status: 'expired' },
      });
      if (res.count === 0) return;
      await restoreStock(tx, id);
      released += 1;
    });
  }
  return released;
}

/** Kode unik 001–999 yang tidak dipakai transaksi pending / waiting_verification lain. */
export async function pickUniqueCode(tx: Tx): Promise<number | null> {
  const active = await tx.transaction.findMany({
    where: { status: { in: ['pending', 'waiting_verification'] } },
    select: { uniqueCode: true },
  });
  const used = new Set(active.map((a) => a.uniqueCode));
  const free: number[] = [];
  for (let c = 1; c <= 999; c++) if (!used.has(c)) free.push(c);
  if (free.length === 0) return null;
  return free[randomInt(free.length)];
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // tanpa I, O, 0, 1

/** Format INV-YYYYMMDD-XXXX. XXXX acak agar nomor invoice tidak bisa ditebak berurutan. */
export async function generateInvoiceNumber(tx: Tx): Promise<string> {
  const date = wibDate().replace(/-/g, '');
  for (let i = 0; i < 20; i++) {
    let suffix = '';
    for (let j = 0; j < 4; j++) suffix += ALPHABET[randomInt(ALPHABET.length)];
    const invoiceNumber = `INV-${date}-${suffix}`;
    const exists = await tx.transaction.findUnique({ where: { invoiceNumber }, select: { id: true } });
    if (!exists) return invoiceNumber;
  }
  throw new Error('Gagal membuat nomor invoice unik');
}
