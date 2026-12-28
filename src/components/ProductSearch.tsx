'use client';

import { useState } from 'react';
import { Search, X } from 'lucide-react';
import type { CatalogProduct } from '@/lib/types';
import ProductGrid from './ProductGrid';

export default function ProductSearch({ products }: { products: CatalogProduct[] }) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const found = q ? products.filter((p) => `${p.name} ${p.description}`.toLowerCase().includes(q)) : products;

  // Posisi kilau kaca mengikuti kursor / jari
  function glow(e: React.PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--x', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--y', `${e.clientY - r.top}px`);
  }

  return (
    <>
      <div className="liquid-wrap">
        <i className="bubble bubble-a" aria-hidden />
        <i className="bubble bubble-b" aria-hidden />
        <i className="bubble bubble-c" aria-hidden />
        <div className="liquid-bar" role="search" onPointerMove={glow} onPointerDown={glow}>
          <Search size={18} aria-hidden />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari aroma atau nama parfum" aria-label="Cari produk" />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="Hapus pencarian" className="liquid-clear"><X size={16} aria-hidden /></button>
          )}
        </div>
      </div>
      <p className="sr-only" role="status">{q ? `${found.length} produk ditemukan` : ''}</p>
      {found.length ? <ProductGrid products={found} /> : <p className="py-16 text-center">Tidak ada parfum yang cocok. Coba kata lain.</p>}
    </>
  );
}
