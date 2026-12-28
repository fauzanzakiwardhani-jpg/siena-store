'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { formatRupiah } from '@/lib/format';
import { INDONESIA_PROVINCES, isJavaProvince } from '@/lib/constants';
import { useCart } from '@/context/CartContext';

const METHODS = [
  { v: 'qris', t: 'QRIS Pribadi', d: 'Scan dengan aplikasi bank / e-wallet apa pun' },
  { v: 'bank_transfer', t: 'Transfer Bank', d: 'Transfer ke rekening toko' },
] as const;

export default function CheckoutClient() {
  const router = useRouter();
  const { items, ready, subtotal, totalItems, clearCart } = useCart();
  const [form, setForm] = useState({
    customerName: '',
    customerEmail: '',
    customerWhatsapp: '',
    province: 'Jawa Barat',
    city: '',
    shippingAddress: '',
  });
  const [method, setMethod] = useState<'qris' | 'bank_transfer'>('qris');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const submitted = useRef(false);

  const outsideJava = form.province && !isJavaProvince(form.province);

  useEffect(() => {
    if (ready && items.length === 0 && !submitted.current) router.replace('/cart');
  }, [ready, items.length, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (items.length === 0) return setError('Keranjang masih kosong.');
    setLoading(true);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          paymentMethod: method,
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Checkout gagal. Silakan coba lagi.');
      submitted.current = true;
      clearCart();
      window.location.assign(`/payment/${data.invoiceNumber}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout gagal.');
      setLoading(false);
    }
  }

  if (!ready || items.length === 0) {
    return <div className="py-32 text-center text-mute" aria-busy="true">Memuat…</div>;
  }

  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-8 sm:px-8">
      <Link href="/" className="mb-10 inline-flex min-h-11 items-center text-sm text-mute hover:text-ink" data-testid="back-home-button">← Kembali ke Beranda</Link>
      <h1 className="text-4xl font-semibold tracking-[-.05em] sm:text-6xl">Ready when <em className="font-normal text-[#b9825d]">you are.</em></h1>

      <form onSubmit={submit} noValidate className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section className="card space-y-5 p-6">
            <h2 className="text-lg font-semibold tracking-tight">Data pembeli</h2>
            <div>
              <label className="label" htmlFor="name">Nama Lengkap</label>
              <input id="name" data-testid="checkout-name-input" className="input" autoComplete="name" required maxLength={80} value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })} placeholder="Nama Anda" />
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="email">Email</label>
                <input id="email" data-testid="checkout-email-input" type="email" className="input" autoComplete="email" required maxLength={120} value={form.customerEmail}
                  onChange={(e) => setForm({ ...form, customerEmail: e.target.value })} placeholder="nama@email.com" />
                <p className="mt-1.5 text-xs text-mute">Untuk e-receipt.</p>
              </div>
              <div>
                <label className="label" htmlFor="wa">No. WhatsApp</label>
                <input id="wa" data-testid="checkout-whatsapp-input" type="tel" inputMode="tel" className="input" autoComplete="tel" required maxLength={20} value={form.customerWhatsapp}
                  onChange={(e) => setForm({ ...form, customerWhatsapp: e.target.value })} placeholder="081234567890" />
                <p className="mt-1.5 text-xs text-mute">Untuk tagihan, ongkir & resi pengiriman.</p>
              </div>
            </div>
          </section>

          <section className="card space-y-5 p-6">
            <h2 className="text-lg font-semibold tracking-tight">Alamat pengiriman</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="province">Provinsi</label>
                <select
                  id="province"
                  className="input"
                  value={form.province}
                  onChange={(e) => setForm({ ...form, province: e.target.value })}
                >
                  {INDONESIA_PROVINCES.map((prov) => (
                    <option key={prov} value={prov}>{prov}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="city">Kota / Kabupaten</label>
                <input
                  id="city"
                  className="input"
                  required
                  maxLength={80}
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="Contoh: Kab. Bekasi / Kota Makassar"
                />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="address">Alamat Lengkap (Jalan, No. Rumah, Kecamatan, Kode Pos)</label>
              <textarea
                id="address"
                rows={3}
                className="input"
                required
                maxLength={300}
                value={form.shippingAddress}
                onChange={(e) => setForm({ ...form, shippingAddress: e.target.value })}
                placeholder="Jl. Melati No. 12, Kec. Tambun Selatan, 17510"
              />
            </div>

            {outsideJava ? (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <b>Pengiriman Luar Pulau Jawa:</b> Ongkos kirim akan dihitung oleh admin berdasarkan alamat Anda. Total tagihan resmi akan dikirim melalui WhatsApp & halaman invoice sesaat setelah pesanan dibuat.
              </div>
            ) : (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                <b>Pengiriman Pulau Jawa:</b> Gratis ongkir — Anda dapat langsung melakukan pembayaran setelah pesanan dibuat.
              </div>
            )}
          </section>

          <fieldset className="card p-6">
            <legend className="sr-only">Metode pembayaran</legend>
            <h2 className="mb-4 text-lg font-semibold tracking-tight" aria-hidden>Metode pembayaran</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {METHODS.map((m) => (
                <label key={m.v}
                  className={`pressable cursor-pointer rounded-2xl border p-4 transition ${method === m.v ? 'border-ink bg-ink text-white' : 'border-black/10 hover:bg-black/[.03]'}`}>
                  <input type="radio" name="method" value={m.v} checked={method === m.v} onChange={() => setMethod(m.v)} className="sr-only" />
                  <span className="block font-semibold">{m.t}</span>
                  <span className={`mt-0.5 block text-sm ${method === m.v ? 'text-white/75' : 'text-mute'}`}>{m.d}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <Link href="/cart" className="inline-block text-sm text-mute hover:text-ink">← Kembali ke Keranjang</Link>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <section className="card p-6" aria-label="Ringkasan pesanan">
            <h2 className="text-lg font-semibold tracking-tight">Ringkasan Pesanan</h2>
            <ul className="mt-4 divide-y divide-black/[.06]">
              {items.map((i) => (
                <li key={i.productId} className="flex gap-3 py-4 first:pt-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={i.imageUrl} alt="" className="h-16 w-16 flex-none rounded-xl object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{i.name}</p>
                    <p className="text-xs text-mute tabular-nums">{i.quantity} × {formatRupiah(i.price)}</p>
                  </div>
                  <p className="text-sm font-semibold tabular-nums">{formatRupiah(i.price * i.quantity)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-2 space-y-2 border-t border-black/10 pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-mute">Total barang</dt><dd className="tabular-nums">{totalItems} pcs</dd></div>
              <div className="flex justify-between">
                <dt className="text-mute">Ongkos kirim</dt>
                <dd className="tabular-nums">{outsideJava ? 'Dihitung admin' : 'Gratis (Pulau Jawa)'}</dd>
              </div>
              <div className="flex justify-between border-t border-black/10 pt-3 text-base font-semibold">
                <dt>Total sementara</dt><dd className="tabular-nums">{formatRupiah(subtotal)}</dd>
              </div>
              <p className="text-xs text-mute">+ 3 digit kode unik ditambahkan setelah pesanan dibuat.</p>
            </dl>

            {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

            <button className="btn pressable mt-5 w-full" disabled={loading} data-testid="checkout-submit-button">
              {loading ? 'Memproses…' : outsideJava ? 'Buat Pesanan & Minta Hitung Ongkir' : 'Buat Pesanan & Lanjut Bayar'}
            </button>
          </section>
        </aside>
      </form>
    </div>
  );
}
