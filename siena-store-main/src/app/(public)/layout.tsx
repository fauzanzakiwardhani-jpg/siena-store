import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { releaseExpiredTransactions } from '@/lib/transactions';
import { CartProvider } from '@/context/CartContext';
import ToastProvider from '@/components/Toast';
import SiteHeader from '@/components/SiteHeader';
import PublicFooter from '@/components/PublicFooter';
import MotionProvider from '@/components/MotionProvider';

export const dynamic = 'force-dynamic';

// Layout pelanggan: sengaja TIDAK memuat tautan/tombol apa pun menuju halaman admin.
export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  await releaseExpiredTransactions(); // stok yang tampil harus akurat
  const products = await prisma.product.findMany({ orderBy: { id: 'asc' } });

  return (
    <MotionProvider><CartProvider
      catalog={products.map((p) => ({
        id: p.id, name: p.name, description: p.description, price: p.price, stock: p.stock, imageUrl: p.imageUrl,
      }))}
    >
      <ToastProvider>
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <PublicFooter />
      </div>
      </ToastProvider>
    </CartProvider></MotionProvider>
  );
}
