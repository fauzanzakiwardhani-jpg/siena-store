'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';

const LINKS = [
  { href: '/admin/dashboard', label: 'Dashboard Transaksi' },
  { href: '/admin/products', label: 'Manajemen Produk' },
  { href: '/admin/settings', label: 'Pengaturan Pembayaran' },
];

export default function AdminNav({ email }: { email: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  // Tutup menu otomatis saat berpindah halaman
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Tutup menu saat menekan tombol Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  async function logout() {
    setBusy(true);
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
    } finally {
      window.location.assign('/admin/login'); // hard navigation agar layout ter-render ulang
    }
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-black/[.08] bg-white/90 backdrop-blur-xl">
        <div className="mx-auto grid max-w-7xl grid-cols-3 items-center px-5 py-3">
          {/* Kiri: Tombol Navigasi 3 Garis */}
          <div className="flex items-center justify-start">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Buka menu navigasi"
              aria-expanded={open}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-black/5"
            >
              <Menu size={20} strokeWidth={2} />
            </button>
          </div>

          {/* Tengah: Logo SÍENA ADMIN */}
          <div className="flex items-center justify-center">
            <Link
              href="/admin/dashboard"
              className="flex items-center gap-2.5 whitespace-nowrap text-[13px] font-semibold tracking-[.14em]"
            >
              <i className="logo-mask h-6 w-4" aria-hidden /> SÍENA{' '}
              <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] tracking-wider text-white">
                ADMIN
              </span>
            </Link>
          </div>

          {/* Kanan: Tombol Logout */}
          <div className="flex items-center justify-end gap-3">
            <button onClick={logout} disabled={busy} className="btn-ghost !py-2">
              {busy ? 'Keluar…' : 'Logout'}
            </button>
          </div>
        </div>
      </header>

      {/* Panel Drawer Navigasi Samping Kiri */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex bg-black/40 backdrop-blur-[1px]"
          onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Menu Admin"
            className="flex h-full w-72 max-w-[82vw] flex-col justify-between bg-white p-5 shadow-2xl"
          >
            <div>
              <div className="flex items-center justify-between border-b border-black/[.08] pb-4">
                <div className="flex items-center gap-2.5 text-[13px] font-semibold tracking-[.14em]">
                  <i className="logo-mask h-6 w-4" aria-hidden /> SÍENA{' '}
                  <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] tracking-wider text-white">
                    ADMIN
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Tutup menu navigasi"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-mute transition hover:bg-black/5 hover:text-ink"
                >
                  <X size={18} />
                </button>
              </div>

              <nav className="mt-5 flex flex-col gap-1.5 text-sm" aria-label="Navigasi admin">
                {LINKS.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className={`rounded-2xl px-4 py-3 font-medium transition ${
                      pathname === l.href
                        ? 'bg-ink text-white'
                        : 'text-mute hover:bg-black/5 hover:text-ink'
                    }`}
                  >
                    {l.label}
                  </Link>
                ))}
              </nav>
            </div>

            <div className="border-t border-black/[.08] pt-4">
              <p className="text-[11px] uppercase tracking-wider text-mute">Login sebagai</p>
              <p className="mt-0.5 truncate text-xs font-medium text-ink">{email}</p>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
