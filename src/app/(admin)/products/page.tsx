import type { Metadata } from 'next';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireAdminPage } from '@/lib/adminAuth';
import ProductsManager from '@/components/ProductsManager';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Manajemen Produk' };

export default async function AdminProductsPage() {
  await requireAdminPage();

  const products = await prisma.product.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      description: true,
      price: true,
      stock: true,
      imageUrl: true,
    },
  });

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-5 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Manajemen Produk</h1>
          <p className="text-sm text-mute">Tambah, ubah harga/stok, dan kelola katalog produk toko.</p>
        </div>
        <div className="flex gap-2 text-sm">
          <Link
            href="/admin/dashboard"
            className="rounded-lg border border-neutral-300 px-3 py-1.5 hover:bg-neutral-100"
          >
            Dashboard Transaksi
          </Link>
          <Link
            href="/admin/settings"
            className="rounded-lg border border-neutral-300 px-3 py-1.5 hover:bg-neutral-100"
          >
            Pengaturan Pembayaran
          </Link>
        </div>
      </div>

      <ProductsManager initialProducts={products} />
    </main>
  );
}
