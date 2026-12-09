'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { maxQty, useCart } from '@/context/CartContext';
import type { CatalogProduct } from '@/lib/types';
import QtyStepper from './QtyStepper';
import { useToast } from './Toast';

export default function AddToCartPanel({ product: p }: { product: CatalogProduct }) {
  const router = useRouter();
  const { items, addToCart, updateQuantity } = useCart();
  const { show } = useToast();
  const q = items.find((i) => i.productId === p.id)?.quantity ?? 0;

  if (p.stock <= 0) return <button className="btn w-full" disabled data-testid={`add-to-cart-${p.id}`}>Stok habis</button>;

  if (q === 0) {
    return (
      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="button" className="btn pressable flex-1" data-testid={`add-to-cart-${p.id}`}
          onClick={() => { addToCart(p, 1); show('Produk ditambahkan ke keranjang', { label: 'Lihat Keranjang', href: '/cart' }); }}>
          + Tambah ke Keranjang
        </button>
        <button type="button" className="btn-ghost pressable flex-1 !py-3 text-[15px]" data-testid={`buy-now-${p.id}`}
          onClick={() => { addToCart(p, 1); router.push('/checkout'); }}>
          Beli Sekarang
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <QtyStepper label={p.name} value={q} max={maxQty(p.stock)} onChange={(v) => updateQuantity(p.id, v)} />
        <span className="text-sm text-mute">di keranjang{q >= maxQty(p.stock) && ' · jumlah maksimum'}</span>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link href="/checkout" className="btn pressable flex-1">Lanjut ke Checkout</Link>
        <Link href="/cart" className="btn-ghost pressable flex-1 !py-3 text-[15px]">Lihat Keranjang</Link>
      </div>
    </div>
  );
}
