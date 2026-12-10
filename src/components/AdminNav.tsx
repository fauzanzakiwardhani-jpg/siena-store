'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

const LINKS = [
  { href: '/admin/dashboard', label: 'Dashboard Transaksi' },
  { href: '/admin/products', label: 'Manajemen Produk' },
  { href: '/admin/settings', label: 'Pengaturan Pembayaran' },
];

export default function AdminNav({ email }: { email: string }) {
  const pathname = usePathname();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
    } finally {
      window.location.assign('/admin/login'); // hard navigation agar layout ter-render ulang
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-black/[.08] bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3">
        <div className="flex items-center gap-2.5 text-[13px] font-semibold tracking-[.14em]">
          <i className="logo-mask h-6 w-4" aria-hidden /> SÍENA <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] tracking-wider text-white">ADMIN</span>
        </div>
        <nav className="flex flex-1 gap-1 overflow-x-auto text-sm" aria-label="Navigasi admin">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href}
              className={`whitespace-nowrap rounded-full px-4 py-2 transition ${pathname === l.href ? 'bg-ink text-white' : 'text-mute hover:bg-black/5 hover:text-ink'}`}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <span className="hidden text-xs text-mute sm:inline">{email}</span>
          <button onClick={logout} disabled={busy} className="btn-ghost !py-2">{busy ? 'Keluar…' : 'Logout'}</button>
        </div>
      </div>
    </header>
  );
}
