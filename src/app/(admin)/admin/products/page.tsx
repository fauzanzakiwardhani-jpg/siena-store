import type { Metadata } from 'next';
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
      images: true,
      scentVibe: true,
      topNotes: true,
      middleNotes: true,
      baseNotes: true,
      performance: true,
      closing: true,
    },
  });

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-5 py-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Manajemen Produk</h1>
        <p className="mt-1 text-sm text-mute">Tambah, ubah harga/stok, dan kelola katalog produk toko.</p>
      </div>

      <ProductsManager initialProducts={products} />
    </main>
  );
}
