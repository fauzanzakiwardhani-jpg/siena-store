'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useCart } from '@/context/CartContext';

export default function SiteHeader() {
  const { totalItems, ready } = useCart();
  const [pop, setPop] = useState(0);
  const prev = useRef(0);

  useEffect(() => {
    if (ready && totalItems > prev.current) setPop((n) => n + 1);
    prev.current = totalItems;
  }, [totalItems, ready]);

  return (
    <header className="material sticky top-0 z-30 border-b border-black/[.08]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="pressable flex items-center gap-2.5 text-[13px] font-semibold tracking-[.14em]" aria-label="SÍENA Perfume — kembali ke beranda">
          <i className="logo-mask h-7 w-[18px]" aria-hidden />
          SÍENA
        </Link>
        <nav className="hidden items-center gap-8 text-[11px] uppercase tracking-[.14em] text-mute md:flex" aria-label="Navigasi utama">
          <Link href="/#koleksi" className="hover:text-ink" data-testid="nav-collection-link">Collection</Link>
          <Link href="/#cerita" className="hover:text-ink" data-testid="nav-story-link">The scent</Link>
          <Link href="/cart" className="hover:text-ink" data-testid="nav-cart-link">Cart</Link>
        </nav>
        <Link href="/cart" aria-label={`Keranjang belanja, ${totalItems} item`}
          className="pressable relative grid h-11 w-11 place-items-center rounded-full hover:bg-black/5" data-testid="header-cart-link">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M6 7h12l-1 12H7L6 7Z" /><path d="M9 7a3 3 0 0 1 6 0" />
          </svg>
          {ready && totalItems > 0 && (
            <span key={pop} className="badge-pop absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-red-600 px-1 text-[11px] font-semibold leading-none text-white tabular-nums">
              {totalItems > 99 ? '99+' : totalItems}
            </span>
          )}
        </Link>
      </div>
    </header>
  );
}
