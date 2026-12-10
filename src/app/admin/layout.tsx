import Link from 'next/link';
import { getAdminSession } from '@/lib/adminAuth';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getAdminSession();

  return (
    <div className="min-h-screen bg-neutral-50/50">
      {session && (
        <header className="border-b border-neutral-200 bg-white">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-3">
            <span className="text-sm font-semibold tracking-tight">Siena Store Admin</span>
            <nav className="flex flex-wrap items-center gap-2 text-sm">
              <Link
                href="/admin/dashboard"
                className="rounded-lg px-3 py-1.5 text-neutral-700 hover:bg-neutral-100"
              >
                Dashboard Transaksi
              </Link>
              <Link
                href="/admin/products"
                className="rounded-lg px-3 py-1.5 text-neutral-700 hover:bg-neutral-100"
              >
                Manajemen Produk
              </Link>
              <Link
                href="/admin/settings"
                className="rounded-lg px-3 py-1.5 text-neutral-700 hover:bg-neutral-100"
              >
                Pengaturan Pembayaran
              </Link>
            </nav>
          </div>
        </header>
      )}
      {children}
    </div>
  );
}
