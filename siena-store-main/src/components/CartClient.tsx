'use client';

import Link from 'next/link';
import { formatRupiah } from '@/lib/format';
import { maxQty, useCart } from '@/context/CartContext';
import QtyStepper from './QtyStepper';

export default function CartClient() {
  const { items, ready, updateQuantity, removeFromCart, totalItems, subtotal } = useCart();

  // Belum selesai membaca localStorage → skeleton, supaya tidak berkedip "keranjang kosong"
  if (!ready) {
    return (
      <div className="mx-auto max-w-5xl px-5 py-10" aria-busy="true">
        <div className="h-9 w-64 animate-pulse rounded-xl bg-black/[.06]" />
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="h-64 animate-pulse rounded-3xl bg-black/[.05]" />
          <div className="h-56 animate-pulse rounded-3xl bg-black/[.05]" />
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto grid max-w-md place-items-center gap-5 px-5 py-24 text-center">
        <Link href="/" className="mb-8 inline-flex min-h-11 items-center text-sm text-mute hover:text-ink" data-testid="back-home-button">← Kembali ke Beranda</Link>
        <svg width="120" height="120" viewBox="0 0 120 120" fill="none" aria-hidden>
          <circle cx="60" cy="60" r="56" fill="#f2f2f4" />
          <path d="M36 44h48l-4 40H40l-4-40Z" stroke="#1d1d1f" strokeWidth="3" strokeLinejoin="round" />
          <path d="M48 44a12 12 0 0 1 24 0" stroke="#1d1d1f" strokeWidth="3" strokeLinecap="round" />
          <circle cx="52" cy="62" r="2.5" fill="#1d1d1f" /><circle cx="68" cy="62" r="2.5" fill="#1d1d1f" />
          <path d="M53 72c3 3 11 3 14 0" stroke="#1d1d1f" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Keranjang belanja Anda masih kosong</h1>
          <p className="mt-2 text-mute">Temukan wangi favorit Anda di koleksi kami.</p>
        </div>
        <Link href="/" className="btn pressable">Mulai Belanja</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-8 sm:px-8">
      <Link href="/" className="mb-10 inline-flex min-h-11 items-center text-sm text-mute hover:text-ink" data-testid="back-home-button">← Kembali ke Beranda</Link>
      <h1 className="text-4xl font-semibold tracking-[-.05em] sm:text-6xl">Your <em className="font-normal text-[#b9825d]">collection.</em></h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        {/* Kiri — daftar produk */}
        <ul className="card divide-y divide-black/[.06]" aria-label="Produk di keranjang">
          {items.map((it) => (
            <li key={it.productId} className="flex gap-4 p-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={it.imageUrl} alt={it.name} className="h-24 w-24 flex-none rounded-2xl object-cover sm:h-28 sm:w-28" />
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link href={`/product/${it.productId}`} className="block font-medium leading-snug hover:underline">{it.name}</Link>
                    <p className="mt-0.5 text-sm text-mute tabular-nums">{formatRupiah(it.price)} / pcs</p>
                  </div>
                  <p className="flex-none text-base font-semibold tabular-nums">{formatRupiah(it.price * it.quantity)}</p>
                </div>
                <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                  <QtyStepper label={it.name} value={it.quantity} max={maxQty(it.stock)} onChange={(v) => updateQuantity(it.productId, v)} />
                  <button type="button" onClick={() => removeFromCart(it.productId)}
                    className="rounded-full px-3 py-2 text-sm text-red-600 transition hover:bg-red-50">Hapus</button>
                </div>
                {it.quantity >= maxQty(it.stock) && <p className="mt-2 text-xs text-amber-700">Jumlah maksimum untuk produk ini.</p>}
              </div>
            </li>
          ))}
        </ul>

        {/* Kanan — ringkasan */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <section className="card p-6" aria-label="Ringkasan belanja">
            <h2 className="text-lg font-semibold tracking-tight">Ringkasan Belanja</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between"><dt className="text-mute">Total barang</dt><dd className="tabular-nums">{totalItems} pcs</dd></div>
              <div className="flex justify-between"><dt className="text-mute">Subtotal</dt><dd className="font-semibold tabular-nums">{formatRupiah(subtotal)}</dd></div>
            </dl>
            <p className="mt-4 rounded-xl bg-black/[.04] px-4 py-3 text-xs leading-relaxed text-mute">
              3 digit kode unik akan ditambahkan pada tahap pembayaran.
            </p>
            <Link href="/checkout" className="btn pressable mt-5 w-full">Lanjut ke Checkout</Link>
            <Link href="/" className="btn-ghost pressable mt-3 w-full !py-3 text-[15px]" data-testid="cart-back-home-link">← Kembali ke Beranda</Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
