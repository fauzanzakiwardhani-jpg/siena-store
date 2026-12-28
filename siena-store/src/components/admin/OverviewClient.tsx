'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Download, Package, ShoppingBag, TrendingUp, Wallet } from 'lucide-react';
import { formatDateTime, formatRupiah } from '@/lib/format';
import { METHOD_LABEL, PERIOD_OPTIONS, type PaymentMethod, type TxStatus } from '@/lib/constants';
import type { Overview } from '@/lib/analytics';
import StatusBadge from '../StatusBadge';
import { AreaChart, BarChart } from './Charts';

const PERIOD_KEY = 'siena-admin-period';
const CARD = 'rounded-2xl bg-white shadow-[0_1px_2px_rgba(16,24,40,.04),0_10px_30px_-18px_rgba(16,24,40,.12)]';

function growth(cur: number, prev: number): { text: string; tone: string } {
  if (prev === 0 && cur === 0) return { text: 'Belum ada penjualan', tone: 'text-[#8b8da6]' };
  if (prev === 0) return { text: 'Baru — belum ada pembanding', tone: 'text-emerald-600' };
  const pct = ((cur - prev) / prev) * 100;
  const up = pct >= 0;
  return { text: `${up ? '▲ +' : '▼ '}${pct.toFixed(1).replace('.', ',')}% dari periode sebelumnya`, tone: up ? 'text-emerald-600' : 'text-rose-600' };
}

export default function OverviewClient() {
  const [days, setDays] = useState<number>(7);
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const saved = Number(localStorage.getItem(PERIOD_KEY));
    if (PERIOD_OPTIONS.some((p) => p.days === saved)) setDays(saved);
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/overview?days=${days}`, { cache: 'no-store' });
      if (res.status === 401) return window.location.assign('/admin/login');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Gagal memuat data.');
      setData(json); setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat data.');
    }
  }, [days]);

  useEffect(() => {
    setData((d) => (d && d.days !== days ? null : d));
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load, days]);

  function pick(d: number) { setDays(d); try { localStorage.setItem(PERIOD_KEY, String(d)); } catch { /* abaikan */ } }

  const period = PERIOD_OPTIONS.find((p) => p.days === days)!;
  const g = data ? growth(data.revenue, data.prevRevenue) : null;
  const loading = !data;

  const kpis = [
    { label: 'Total Pendapatan', value: data ? formatRupiah(data.revenue) : '—', hint: g?.text ?? '', tone: g?.tone ?? '', Icon: Wallet, chip: 'bg-indigo-50 text-indigo-500' },
    { label: 'Total Transaksi', value: data ? String(data.orders) : '—', hint: data ? `${data.unpaidCount} belum lunas` : '', tone: 'text-amber-600', Icon: ShoppingBag, chip: 'bg-emerald-50 text-emerald-500' },
    { label: 'Item Terjual', value: data ? new Intl.NumberFormat('id-ID').format(data.itemsSold) : '—', hint: data ? `${data.activeProducts} produk aktif` : '', tone: 'text-emerald-600', Icon: Package, chip: 'bg-sky-50 text-sky-500' },
    { label: 'Belum Dibayar', value: data ? formatRupiah(data.unpaidAmount) : '—', hint: data ? `${data.unpaidCount} pesanan menunggu` : '', tone: 'text-rose-600', Icon: TrendingUp, chip: 'bg-rose-50 text-rose-500' },
  ];

  return (
    <main className="space-y-6 px-4 py-6 sm:px-8 sm:py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-[#6e6e73]">Ringkasan penjualan {period.long}.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex gap-1 overflow-x-auto rounded-full bg-white p-1 shadow-sm" role="tablist" aria-label="Periode">
            {PERIOD_OPTIONS.map((p) => (
              <button key={p.days} role="tab" aria-selected={days === p.days} onClick={() => pick(p.days)} data-testid={`period-${p.days}`}
                className={`pressable whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition ${days === p.days ? 'bg-indigo-500 text-white shadow-[0_6px_16px_-6px_rgba(99,102,241,.9)]' : 'text-[#6e6e73] hover:bg-black/5'}`}>
                {p.label}
              </button>
            ))}
          </div>
          {data && (
            <a href={`/api/admin/export?from=${data.since}&to=${data.until}`} aria-label="Unduh CSV transaksi lunas periode ini" title="Unduh CSV transaksi lunas periode ini"
              className="pressable grid h-9 w-9 flex-none place-items-center rounded-full bg-white text-[#6e6e73] shadow-sm hover:text-[#1d1d1f]"><Download size={16} /></a>
          )}
        </div>
      </div>

      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Ringkasan" aria-busy={loading}>
        {kpis.map(({ label, value, hint, tone, Icon, chip }) => (
          <div key={label} className={`${CARD} p-5`}>
            <div className="flex items-start justify-between">
              <p className="text-sm text-[#6e6e73]">{label}</p>
              <span className={`grid h-9 w-9 place-items-center rounded-xl ${chip}`}><Icon size={16} aria-hidden /></span>
            </div>
            <p className={`mt-3 text-[26px] font-semibold leading-none tracking-tight tabular-nums ${loading ? 'text-black/20' : ''}`}>{value}</p>
            <p className={`mt-2.5 min-h-4 text-xs font-medium ${tone}`}>{hint}</p>
          </div>
        ))}
      </section>

      <section className={`${CARD} p-5`} aria-label="Total pendapatan per periode">
        <h2 className="text-sm font-semibold">Total pendapatan per periode</h2>
        <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {PERIOD_OPTIONS.map((p) => {
            const r = data?.periods.find((x) => x.days === p.days);
            const on = p.days === days;
            return (
              <button key={p.days} type="button" onClick={() => pick(p.days)} aria-pressed={on}
                className={`pressable rounded-xl border px-4 py-3 text-left transition ${on ? 'border-indigo-200 bg-indigo-50/70' : 'border-black/[.06] hover:bg-black/[.02]'}`}>
                <dt className="text-xs text-[#6e6e73]">{p.label}</dt>
                <dd className="mt-1 text-base font-semibold tabular-nums">{r ? formatRupiah(r.revenue) : '—'}</dd>
                <dd className="text-[11px] text-[#8b8da6]">{r?.orders ?? 0} transaksi</dd>
              </button>
            );
          })}
        </dl>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={`${CARD} p-5`} aria-label="Penjualan">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm text-[#6e6e73]">Item Terjual</h2>
              <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{data ? data.itemsSold : '—'}</p>
            </div>
            <span className="rounded-full border border-black/[.08] px-3 py-1 text-[11px] text-[#6e6e73]">{period.long}</span>
          </div>
          <div className="mt-3 min-h-[200px]">{data ? <BarChart points={data.series} label={`Item terjual ${period.long}`} /> : <ChartSkeleton />}</div>
        </section>

        <section className={`${CARD} p-5`} aria-label="Pendapatan">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm text-[#6e6e73]">Pendapatan</h2>
              <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{data ? formatRupiah(data.revenue) : '—'}</p>
              {g && <p className={`mt-1 text-xs font-medium ${g.tone}`}>{g.text}</p>}
            </div>
            <span className="rounded-full border border-black/[.08] px-3 py-1 text-[11px] text-[#6e6e73]">{period.long}</span>
          </div>
          <div className="mt-3 min-h-[200px]">{data ? <AreaChart points={data.series} label={`Pendapatan ${period.long}`} /> : <ChartSkeleton />}</div>
        </section>
      </div>

      <section className={`${CARD} overflow-hidden`} aria-label="Transaksi terakhir">
        <div className="flex items-center justify-between px-5 py-4">
          <h2 className="text-base font-semibold">Transaksi Terakhir</h2>
          <Link href="/admin/transactions" className="pressable rounded-full border border-black/[.08] px-3.5 py-1.5 text-xs font-medium hover:bg-black/[.03]">Lihat Semua</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-[#f7f8fc] text-[11px] uppercase tracking-wide text-[#8b8da6]">
              <tr>{['No. Invoice', 'Pembeli', 'Waktu', 'Total', 'Pembayaran', 'Status'].map((h, i) => <th key={h} className={`px-5 py-3 font-semibold ${i === 3 ? 'text-right' : ''}`}>{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-black/[.05]">
              {data?.recent.map((r) => (
                <tr key={r.id} className="transition hover:bg-black/[.02]">
                  <td className="px-5 py-3 font-medium"><Link className="hover:underline" href={`/admin/transactions?invoice=${encodeURIComponent(r.invoiceNumber)}`}>{r.invoiceNumber}</Link></td>
                  <td className="px-5 py-3 font-semibold">{r.customerName}</td>
                  <td className="px-5 py-3 text-[#6e6e73]">{formatDateTime(r.createdAt)}</td>
                  <td className="px-5 py-3 text-right font-semibold tabular-nums">{formatRupiah(r.totalAmount)}</td>
                  <td className="px-5 py-3"><span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-600">{METHOD_LABEL[r.paymentMethod as PaymentMethod] ?? r.paymentMethod}</span></td>
                  <td className="px-5 py-3"><StatusBadge status={r.status as TxStatus} /></td>
                </tr>
              ))}
              {data && data.recent.length === 0 && <tr><td colSpan={6} className="px-5 py-10 text-center text-[#6e6e73]">Belum ada transaksi.</td></tr>}
              {!data && <tr><td colSpan={6} className="px-5 py-10 text-center text-[#6e6e73]">Memuat…</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

function ChartSkeleton() {
  return <div className="h-[200px] animate-pulse rounded-xl bg-black/[.04] motion-reduce:animate-none" aria-hidden />;
}
