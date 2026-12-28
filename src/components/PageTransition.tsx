'use client';

import { usePathname } from 'next/navigation';

/** Animasi masuk setiap kali halaman berganti. */
export default function PageTransition({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  // Beranda sudah punya animasi Reveal sendiri, jadi tidak perlu stagger.
  return <div key={path} className={`page-enter ${path === '/' ? '' : 'page-stagger'}`}>{children}</div>;
}
