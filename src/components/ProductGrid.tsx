'use client';

import Link from 'next/link';
import { formatRupiah } from '@/lib/format';
import { splitDescription, type CatalogProduct } from '@/lib/types';
import { maxQty, useCart } from '@/context/CartContext';
import { useToast } from './Toast';

const formatSold = (n: number) => new Intl.NumberFormat('id-ID').format(n);

function ProductCard({ p, index }: { p: CatalogProduct; index: number }) {
  const { items, addToCart } = useCart();
  const { show } = useToast();
  const inCart = items.find((i) => i.productId === p.id)?.quantity ?? 0;
  const soldOut = p.stock <= 0;
  const atMax = !soldOut && inCart >= maxQty(p.stock);
  const { tagline } = splitDescription(p.description);

  function add() {
    const r = addToCart(p, 1);
    if (r === 'added') show('Produk ditambahkan ke keranjang', { label: 'Lihat Keranjang', href: '/cart' });
    else if (r === 'max') show('Jumlah di keranjang sudah maksimum');
    else show('Maaf, stok produk habis');
  }

  return (
    <article className="rise group card flex flex-col overflow-hidden" style={{ animationDelay: `${index * 60}ms` }} data-testid={`product-card-${p.id}`}>
      <Link href={`/product/${p.id}`} className="block overflow-hidden" aria-label={`Lihat ${p.name}`} data-testid={`product-image-link-${p.id}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img decoding="async" src={p.imageUrl} alt={p.name} loading="lazy"
          className={`aspect-[4/5] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] ${soldOut ? 'opacity-50 grayscale' : ''}`} />
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-[15px] font-semibold leading-tight tracking-[-.01em] sm:text-base">
          <Link href={`/product/${p.id}`} className="hover:underline">{p.name}</Link>
        </h3>
        {tagline && <p className="mt-1 line-clamp-2 text-xs text-mute sm:text-sm">{tagline}</p>}
        <div className="mt-3 text-base font-semibold tabular-nums tracking-tight">{formatRupiah(p.price)}</div>
        <p className={`mt-0.5 text-xs ${soldOut ? 'text-red-600' : p.stock <= 5 ? 'text-amber-700' : 'text-mute'}`}>
          {soldOut ? 'Stok habis' : `Sisa stok: ${p.stock}`}
        </p>
        {(p.sold ?? 0) > 0 && (
          <p className="mt-0.5 text-xs text-mute" data-testid={`sold-${p.id}`}>
            Terjual {formatSold(p.sold!)}
          </p>
        )}
        <button type="button" onClick={add} disabled={soldOut || atMax} data-testid={`add-to-cart-${p.id}`}
          className="btn pressable mt-4 w-full !px-3 !py-2.5 text-sm">
          {soldOut ? 'Stok habis' : atMax ? 'Maksimum di keranjang' : '+ Tambah ke Keranjang'}
        </button>
      </div>
    </article>
  );
}

export default function ProductGrid({ products, excludeId }: { products: CatalogProduct[]; excludeId?: number }) {
  const list = products.filter((p) => p.id !== excludeId);
  if (list.length === 0) return <p className="py-16 text-center text-mute">Belum ada produk.</p>;
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
      {list.map((p, i) => <ProductCard key={p.id} p={p} index={i} />)}
    </div>
  );
}
