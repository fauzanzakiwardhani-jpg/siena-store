'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { formatDateTime, formatRupiah } from '@/lib/format';
import { getMyOrders, rememberOrder } from '@/lib/myOrders';

type Order = {
  invoice: string; status: string; shippingStatus: string; courier: string | null;
  trackingNumber: string | null; total: number; createdAt: string; items: string[];
};

function label(o: Order) {
  if (o.status === 'paid') {
    if (o.shippingStatus === 'delivered') return 'Selesai';
    if (o.shippingStatus === 'shipped') return 'Dikirim';
    if (o.shippingStatus === 'packed') return 'Sedang dikemas';
    return 'Lunas, diproses';
  }
  const map: Record<string, string> = {
    waiting_shipping: 'Menunggu ongkir', pending: 'Belum dibayar', waiting_verification: 'Pembayaran dicek admin',
    rejected: 'Ditolak', expired: 'Batal / kedaluwarsa',
  };
  return map[o.status] ?? o.status;
}

export default function MyOrders() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [invoice, setInvoice] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [error, setError] = useState('');

  const request = useCallback(async (body: object) => {
    const res = await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error ?? 'Gagal memuat pesanan.');
    return data.orders as Order[];
  }, []);

  const load = useCallback(() => {
    request({ invoices: getMyOrders() })
      .then((o) => { setOrders(o); setError(''); })
      .catch((e) => { setOrders((prev) => prev ?? []); setError(e.message); });
  }, [request]);

  useEffect(() => {
    load();
    window.addEventListener('focus', load);
    return () => window.removeEventListener('focus', load);
  }, [load]);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const [found] = await request({ invoice, whatsapp });
      rememberOrder(found.invoice);
      setInvoice('');
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mencari pesanan.');
    }
  }

  return (
    <div className="space-y-4">
      {orders === null && <p className="text-mute">Memuat…</p>}
      {orders?.length === 0 && <p className="card p-6 text-sm text-mute">Belum ada pesanan di perangkat ini.</p>}
      {orders?.map((o) => (
        <Link key={o.invoice} href={`/payment/${o.invoice}`} className="card block p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <b className="text-sm">{o.invoice}</b>
            <span className="rounded-full bg-black/[.06] px-3 py-1 text-xs font-semibold">{label(o)}</span>
          </div>
          <p className="mt-2 text-sm">{o.items.join(', ')}</p>
          <p className="mt-1 text-xs text-mute">{formatDateTime(new Date(o.createdAt))} WIB · {formatRupiah(o.total)}</p>
          {o.trackingNumber && <p className="mt-1 text-xs">Resi {o.courier}: <b>{o.trackingNumber}</b></p>}
          <p className="mt-2 text-xs font-medium underline">Lihat detail</p>
        </Link>
      ))}

      <form onSubmit={search} className="card space-y-3 p-5">
        <h2 className="font-semibold">Cari pesanan lain</h2>
        <input className="input" required aria-label="Nomor invoice" placeholder="Nomor invoice (INV-...)" value={invoice} onChange={(e) => setInvoice(e.target.value)} />
        <input className="input" required aria-label="Nomor WhatsApp" inputMode="tel" placeholder="Nomor WhatsApp saat memesan" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} />
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button className="btn w-full">Cari Pesanan</button>
      </form>
    </div>
  );
}
