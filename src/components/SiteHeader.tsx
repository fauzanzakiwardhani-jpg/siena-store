'use client';

import Link from 'next/link';
import { MotionConfig, motion } from 'framer-motion';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useCart } from '@/context/CartContext';

export default function SiteHeader() {
  const { totalItems, ready } = useCart();
  const [pop, setPop] = useState(0);
  const prev = useRef(0);
  const path = usePathname();
  const [section, setSection] = useState('');
  const [hover, setHover] = useState<string | null>(null);

  // Bubble mengikuti bagian beranda yang sedang dilihat
  useEffect(() => {
    if (path !== '/') return;
    const onScroll = () => {
      const passed = (id: string) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < window.innerHeight * 0.4;
      setSection(passed('koleksi') ? '/#koleksi' : '');
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [path]);

  // Geser jari di menu: bubble ikut, lepas untuk membuka
  const start = useRef<Element | null>(null);
  const linkAt = (e: React.PointerEvent) => {
    const a = document.elementFromPoint(e.clientX, e.clientY)?.closest('a') ?? null;
    return a && e.currentTarget.contains(a) ? a : null;
  };
  const drag = {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType === 'mouse') return;
      start.current = linkAt(e);
      setHover(start.current?.getAttribute('href') ?? null);
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (e.pointerType === 'mouse' || !start.current) return;
      const a = linkAt(e);
      if (a) setHover(a.getAttribute('href'));
    },
    onPointerUp: (e: React.PointerEvent) => {
      if (e.pointerType === 'mouse' || !start.current) return;
      const a = linkAt(e);
      if (a && a !== start.current) a.click();
      start.current = null;
      setHover(null);
    },
    onPointerCancel: () => { start.current = null; setHover(null); },
  };

  const active = hover ?? (path === '/cart' || path === '/orders' ? path : path === '/' ? section : '');

  useEffect(() => {
    if (ready && totalItems > prev.current) setPop((n) => n + 1);
    prev.current = totalItems;
  }, [totalItems, ready]);

  return (
    <header className="material sticky top-0 z-30 border-b border-black/[.08]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-y-2 py-2.5 md:flex-nowrap px-5 sm:px-8">
        <Link href="/" className="pressable flex items-center gap-2.5 text-[13px] font-semibold tracking-[.14em]" aria-label="SÍENA Perfume — kembali ke beranda">
          <i className="logo-mask h-7 w-[18px]" aria-hidden />
          SÍENA
        </Link>
        <MotionConfig reducedMotion="user">
          <nav className="liquid-nav order-last w-full text-[11px] uppercase tracking-[.14em] md:order-none md:w-auto" aria-label="Navigasi utama" {...drag} onPointerLeave={() => setHover(null)}>
            {[['/#koleksi', 'Collection', 'collection'], ['/cart', 'Cart', 'cart'], ['/orders', 'Pesanan', 'orders']].map(([href, text, id]) => (
              <Link key={href} href={href} draggable={false} data-testid={`nav-${id}-link`} onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(href)}>
                {active === href && <motion.span layoutId="nav-bubble" layoutDependency={active} className="liquid-bubble" transition={{ type: 'spring', stiffness: 380, damping: 26 }} aria-hidden />}
                <span>{text}</span>
              </Link>
            ))}
          </nav>
        </MotionConfig>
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
