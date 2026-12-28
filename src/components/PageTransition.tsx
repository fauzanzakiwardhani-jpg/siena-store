'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

/** Halaman lama memudar saat tautan diklik, halaman baru masuk dengan lembut. */
export default function PageTransition({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    setLeaving(false);
    let timer = 0;
    function onClick(e: MouseEvent) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const url = new URL(a.href);
      if (url.origin !== location.origin || url.pathname === location.pathname || url.pathname.startsWith('/api/')) return;
      setLeaving(true);
      // Jaga-jaga kalau navigasi batal: tampilkan lagi
      timer = window.setTimeout(() => setLeaving(false), 4000);
    }
    document.addEventListener('click', onClick, true);
    return () => { document.removeEventListener('click', onClick, true); clearTimeout(timer); };
  }, [path]);

  // Beranda sudah punya animasi Reveal sendiri, jadi tidak perlu stagger.
  return <div key={path} className={`page-enter ${path === '/' ? '' : 'page-stagger'} ${leaving ? 'page-leave' : ''}`}>{children}</div>;
}
