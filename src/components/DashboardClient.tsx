'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { formatDateTime, formatRupiah, padCode, wibDate } from '@/lib/format';
import {
  COURIERS,
  REVENUE_PERIODS,
  METHOD_LABEL,
  REJECT_REASONS,
  SHIPPING_STATUSES,
  SHIPPING_STATUS_LABEL,
  STATUS_LABEL,
  type ShippingStatus,
  type TxStatus,
} from '@/lib/constants';
import type { Kpi, TxRow } from '@/lib/types';
import StatusBadge from './StatusBadge';

const TABS: { key: 'all' | TxStatus; label: string }[] = [
  { key: 'all', label: 'Semua' },
  { key: 'waiting_shipping', label: STATUS_LABEL.waiting_shipping },
  { key: 'waiting_verification', label: STATUS_LABEL.waiting_verification },
  { key: 'pending', label: STATUS_LABEL.pending },
  { key: 'paid', label: STATUS_LABEL.paid },
  { key: 'rejected', label: STATUS_LABEL.rejected },
  { key: 'expired', label: STATUS_LABEL.expired },
];

export default function DashboardClient({ initialInvoice }: { initialInvoice: string }) {
  const [tab, setTab] = useState<'all' | TxStatus>('all');
  const [search, setSearch] = useState(initialInvoice);
  const [debounced, setDebounced] = useState(initialInvoice);
  const [items, setItems] = useState<TxRow[]>([]);
  const [kpi, setKpi] = useState<Kpi | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<TxRow | null>(null);
  const autoOpened = useRef(false);

  const today = wibDate();
  const [from, setFrom] = useState(today.slice(0, 8) + '01');
  const [to, setTo] = useState(today);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    try {
      const p = new URLSearchParams({ status: tab, q: debounced });
      const res = await fetch(`/api/admin/transactions?${p}`, { cache: 'no-store' });
      if (res.status === 401) return window.location.assign('/admin/login');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Gagal memuat data.');
      setItems(data.items);
      setKpi(data.kpi);
      setError('');
      if (initialInvoice && !autoOpened.current) {
        autoOpened.current = true;
        const hit = (data.items as TxRow[]).find((i) => i.invoiceNumber === initialInvoice);
        if (hit) setSelected(hit);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat data.');
    } finally {
      setLoading(false);
    }
  }, [tab, debounced, initialInvoice]);

  useEffect(() => {
    setLoading(true);
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load]);

  function onUpdated(row: TxRow) {
    setSelected(row);
    load();
  }

  const kpis = [
    {
      label: 'Total Pendapatan',
      value: kpi ? formatRupiah(kpi.revenue) : '—',
      hint: `${kpi?.paidOrders ?? 0} transaksi lunas`,
      tone: 'text-emerald-700',
    },
    {
      label: 'Masuk Keranjang',
      value: kpi ? String(kpi.cartEvents ?? 0) : '—',
      hint: 'Klik tambah keranjang',
      tone: 'text-purple-700',
    },
    {
      label: 'Perlu Verifikasi',
      value: kpi ? String(kpi.waitingVerification) : '—',
      hint: 'Cek di mutasi',
      tone: 'text-amber-700',
    },
    {
      label: 'Menunggu Pembayaran',
      value: kpi ? String(kpi.pending) : '—',
      hint: 'Belum bayar',
      tone: 'text-sky-700',
    },
    {
      label: 'Transaksi Hari Ini',
      value: kpi ? String(kpi.today) : '—',
      hint: 'Dibuat hari ini (WIB)',
      tone: 'text-ink',
    },
  ];

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-5 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Transaksi</h1>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5" aria-label="Ringkasan">
        {kpis.map((k) => (
          <div key={k.label} className="card p-5">
            <p className="text-sm text-mute">{k.label}</p>
            <p className={`mt-2 text-2xl font-semibold tracking-tight tabular-nums ${k.tone}`}>{k.value}</p>
            <p className="mt-1 text-xs text-mute">{k.hint}</p>
          </div>
        ))}
      </section>

      <section className="card p-5" aria-label="Pendapatan per periode">
        <h2 className="font-semibold tracking-tight">Pendapatan</h2>
        <p className="text-sm text-mute">Transaksi lunas menurut tanggal bayar (WIB), sudah termasuk ongkir.</p>
        <dl className="mt-4 grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {REVENUE_PERIODS.map((p) => {
            const r = kpi?.periods.find((x) => x.days === p.days);
            return (
              <div key={p.days}>
                <dt className="text-sm text-mute">{p.label}</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums text-emerald-700">{r ? formatRupiah(r.revenue) : '—'}</dd>
                <dd className="text-xs text-mute">{r?.orders ?? 0} transaksi</dd>
              </div>
            );
          })}
        </dl>
      </section>

      <section className="card p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex gap-1 overflow-x-auto" role="tablist" aria-label="Filter status">
            {TABS.map((t) => (
              <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm transition ${tab === t.key ? 'bg-ink text-white' : 'text-mute hover:bg-black/5'}`}>
                {t.label}
              </button>
            ))}
          </div>
          <input className="input lg:max-w-xs" type="search" placeholder="Cari invoice / nama pembeli…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Cari transaksi" />
        </div>

        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-mute">
              <tr>
                <th className="px-3 py-2 font-medium">Invoice</th>
                <th className="px-3 py-2 font-medium">Pembeli</th>
                <th className="px-3 py-2 font-medium">Tujuan</th>
                <th className="px-3 py-2 text-right font-medium">Total</th>
                <th className="px-3 py-2 font-medium">Status Bayar</th>
                <th className="px-3 py-2 font-medium">Pengiriman / Resi</th>
                <th className="px-3 py-2 font-medium">Dibuat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[.06]">
              {items.map((r) => (
                <tr key={r.id} onClick={() => setSelected(r)} onKeyDown={(e) => e.key === 'Enter' && setSelected(r)} tabIndex={0}
                  className="cursor-pointer transition hover:bg-black/[.03] focus-visible:bg-black/[.04] focus-visible:outline-none">
                  <td className="px-3 py-3 font-medium">{r.invoiceNumber}</td>
                  <td className="px-3 py-3">{r.customerName}</td>
                  <td className="px-3 py-3 text-mute">{r.city ? `${r.city}, ${r.province}` : '—'}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{formatRupiah(r.totalAmount)}</td>
                  <td className="px-3 py-3"><StatusBadge status={r.status} /></td>
                  <td className="px-3 py-3 text-xs">
                    {r.status === 'paid' ? (
                      r.trackingNumber ? (
                        <div>
                          <span className="font-semibold text-ink">{r.courier}</span>
                          <span className="block font-mono text-mute">{r.trackingNumber}</span>
                        </div>
                      ) : (
                        <span className="text-amber-700">Belum input resi</span>
                      )
                    ) : (
                      <span className="text-mute">—</span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-mute">{formatDateTime(r.createdAt)}</td>
                </tr>
              ))}
              {!loading && items.length === 0 && (
                <tr><td colSpan={7} className="px-3 py-10 text-center text-mute">Tidak ada transaksi.</td></tr>
              )}
              {loading && (
                <tr><td colSpan={7} className="px-3 py-10 text-center text-mute">Memuat…</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-end">
        <div className="flex-1">
          <h2 className="font-semibold tracking-tight">Export CSV</h2>
          <p className="text-sm text-mute">Transaksi berstatus Lunas berdasarkan rentang tanggal pembuatan (WIB).</p>
        </div>
        <div><label className="label" htmlFor="from">Dari</label><input id="from" type="date" className="input" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><label className="label" htmlFor="to">Sampai</label><input id="to" type="date" className="input" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></div>
        <a className={`btn ${!from || !to ? 'pointer-events-none opacity-40' : ''}`} href={`/api/admin/export?from=${from}&to=${to}`}>Download CSV</a>
      </section>

      {selected && <VerifyModal row={selected} onClose={() => setSelected(null)} onUpdated={onUpdated} />}
    </main>
  );
}

/* ───────────── Modal verifikasi, ongkir & resi pengiriman ───────────── */
function VerifyModal({ row, onClose, onUpdated }: { row: TxRow; onClose: () => void; onUpdated: (r: TxRow) => void }) {
  const [zoom, setZoom] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reasonPick, setReasonPick] = useState<string>(REJECT_REASONS[0]);
  const [reasonOther, setReasonOther] = useState('');
  const [shippingCost, setShippingCost] = useState<string>(String(row.shippingCost || ''));
  const [shippingNote, setShippingNote] = useState<string>(row.shippingNote ?? '');
  const [courier, setCourier] = useState<string>((COURIERS as readonly string[]).includes(row.courier ?? '') ? row.courier! : '');
  const [trackingNumber, setTrackingNumber] = useState<string>(row.trackingNumber ?? '');
  const [shippingStatus, setShippingStatus] = useState<ShippingStatus>((row.shippingStatus as ShippingStatus) || 'packed');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    setShippingCost(String(row.shippingCost || ''));
    setShippingNote(row.shippingNote ?? '');
    setCourier((COURIERS as readonly string[]).includes(row.courier ?? '') ? row.courier! : '');
    setTrackingNumber(row.trackingNumber ?? '');
    setShippingStatus((row.shippingStatus as ShippingStatus) || 'packed');
    setSavedMsg('');
  }, [row]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const canAct = ['pending', 'waiting_verification', 'expired'].includes(row.status);
  const canReject = row.status === 'waiting_verification';
  const canSetShipping = row.status === 'waiting_shipping' || row.status === 'pending';
  const canSetTracking = row.status === 'paid';

  async function saveShipping(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSavedMsg('');
    const costNum = Number(shippingCost || 0);
    if (!Number.isInteger(costNum) || costNum < 0) {
      return setError('Masukkan nominal ongkos kirim yang valid (angka bulat).');
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/transactions/${row.id}/shipping`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shippingCost: costNum, shippingNote }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Gagal menyimpan ongkos kirim.');
      onUpdated(data.item);
      setSavedMsg('Ongkos kirim & tagihan berhasil disimpan.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan ongkos kirim.');
    } finally {
      setBusy(false);
    }
  }

  async function saveTracking(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSavedMsg('');
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/transactions/${row.id}/tracking`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courier, trackingNumber, shippingStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Gagal menyimpan resi pengiriman.');
      onUpdated(data.item);
      setSavedMsg('Nomor resi & status pengiriman berhasil diperbarui.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan resi pengiriman.');
    } finally {
      setBusy(false);
    }
  }

  async function act(action: 'paid' | 'rejected') {
    setError('');
    setSavedMsg('');
    const reason = reasonPick === 'Lainnya' ? reasonOther.trim() : reasonPick;
    if (action === 'rejected' && reason.length < 3) return setError('Isi alasan penolakan.');
    if (action === 'paid' && !confirm(`Konfirmasi LUNAS untuk ${row.invoiceNumber} sebesar ${formatRupiah(row.totalAmount)}?`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/transactions/${row.id}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, reason }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Aksi gagal.');
      setRejecting(false);
      onUpdated(data.item);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Aksi gagal.');
    } finally {
      setBusy(false);
    }
  }

  const previewTotal = row.subtotal + (Number(shippingCost) || 0) + row.uniqueCode;

  const invoiceLink = typeof window !== 'undefined' ? `${window.location.origin}/payment/${row.invoiceNumber}` : '';
  const waTrackingText = encodeURIComponent(
    `Halo Kak ${row.customerName}, pesanan SÍENA Perfume (${row.invoiceNumber}) sudah kami kirim!\n\n` +
      `Kurir: ${row.courier || courier}\n` +
      `No. Resi: ${row.trackingNumber || trackingNumber}\n` +
      `Status: ${SHIPPING_STATUS_LABEL[(row.shippingStatus as ShippingStatus) || shippingStatus]}\n\n` +
      `Cek resi & status pengiriman secara transparan di:\n${invoiceLink}`
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={`Verifikasi ${row.invoiceNumber}`}
        className="flex max-h-[96vh] w-full max-w-5xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-black/[.08] px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">{row.invoiceNumber}</h2>
            <div className="mt-1"><StatusBadge status={row.status} /></div>
          </div>
          <button onClick={onClose} className="btn-ghost !px-4 !py-2" aria-label="Tutup">Tutup ✕</button>
        </div>

        <div className={`grid flex-1 gap-0 overflow-y-auto ${row.proofImageUrl ? 'md:grid-cols-2' : ''}`}>
          {/* Kiri — detail pesanan, ongkir & input resi */}
          <div className="space-y-5 p-6">
            <div className="rounded-2xl bg-amber-50 p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-amber-900/70">Nominal tagihan</p>
              <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums">{formatRupiah(row.totalAmount)}</p>
              <div className="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-sm">
                <div><span className="text-amber-900/70">Kode unik </span><b className="rounded-md bg-amber-200 px-2 py-0.5 text-lg tabular-nums">{padCode(row.uniqueCode)}</b></div>
                {row.senderName && <div><span className="text-amber-900/70">Nama pengirim </span><b className="text-lg">{row.senderName}</b></div>}
              </div>
            </div>

            {savedMsg && <p className="rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">{savedMsg}</p>}
            {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-xs text-red-700">{error}</p>}

            {/* Form Ongkir (sebelum bayar) */}
            {canSetShipping && (
              <form onSubmit={saveShipping} className="space-y-3 rounded-2xl border border-purple-200 bg-purple-50/60 p-4">
                <div>
                  <h3 className="text-sm font-semibold text-purple-950">
                    {row.status === 'waiting_shipping' ? 'Hitung Ongkir & Kirim Tagihan' : 'Perbarui Ongkos Kirim'}
                  </h3>
                  <p className="text-xs text-purple-900/80">
                    Isi nominal ongkir dan catatan tagihan untuk pembeli. Setelah dikirim, timer bayar 60 menit dimulai.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label text-xs" htmlFor="ship-cost">Ongkos Kirim (Rp)</label>
                    <input
                      id="ship-cost"
                      type="number"
                      min={0}
                      step={500}
                      required
                      placeholder="Contoh: 35000"
                      value={shippingCost}
                      onChange={(e) => setShippingCost(e.target.value)}
                      className="input bg-white"
                    />
                  </div>
                  <div>
                    <label className="label text-xs">Estimasi Total Tagihan</label>
                    <div className="flex h-[42px] items-center rounded-xl border border-black/10 bg-white px-3 text-sm font-semibold tabular-nums">
                      {formatRupiah(previewTotal)}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="label text-xs" htmlFor="ship-note">Deskripsi / Catatan Tagihan Ongkir</label>
                  <input
                    id="ship-note"
                    type="text"
                    maxLength={200}
                    placeholder="Contoh: JNE Reguler ke Makassar (2-3 hari)"
                    value={shippingNote}
                    onChange={(e) => setShippingNote(e.target.value)}
                    className="input bg-white"
                  />
                </div>

                <button type="submit" disabled={busy} className="btn w-full">
                  {busy ? 'Menyimpan…' : row.status === 'waiting_shipping' ? 'Kirim Tagihan ke Pembeli' : 'Simpan Perubahan Ongkir'}
                </button>
              </form>
            )}

            {/* Form Upload / Input Resi (setelah Lunas) */}
            {canSetTracking && (
              <form onSubmit={saveTracking} className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
                <div>
                  <h3 className="text-sm font-semibold text-emerald-950">Resi & Status Pengiriman</h3>
                  <p className="text-xs text-emerald-900/80">
                    Nomor resi otomatis tampil di halaman invoice pembeli agar bisa dilacak secara transparan.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label text-xs" htmlFor="courier">Ekspedisi / Kurir</label>
                    <select
                      id="courier"
                      value={courier}
                      onChange={(e) => setCourier(e.target.value)}
                      className="input bg-white"
                    >
                      <option value="">Pilih JNE / J&T</option>
                      {COURIERS.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label text-xs" htmlFor="ship-status">Status Pengiriman</label>
                    <select
                      id="ship-status"
                      value={shippingStatus}
                      onChange={(e) => setShippingStatus(e.target.value as ShippingStatus)}
                      className="input bg-white"
                    >
                      {SHIPPING_STATUSES.map((st) => (
                        <option key={st} value={st}>{SHIPPING_STATUS_LABEL[st]}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="label text-xs" htmlFor="resi">Nomor Resi Pengiriman</label>
                  <input
                    id="resi"
                    type="text"
                    maxLength={80}
                    placeholder="Contoh: JP8921739123"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value.toUpperCase())}
                    className="input bg-white font-mono"
                  />
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <button type="submit" disabled={busy} className="btn flex-1">
                    {busy ? 'Menyimpan…' : 'Simpan Resi'}
                  </button>
                  {(row.trackingNumber || trackingNumber.trim()) && (
                    <a
                      href={`https://wa.me/${row.customerWhatsapp}?text=${waTrackingText}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-ghost text-center text-emerald-900"
                    >
                      Kirim Resi via WA ↗
                    </a>
                  )}
                </div>
              </form>
            )}

            <dl className="grid grid-cols-[110px_1fr] gap-y-2 text-sm">
              <dt className="text-mute">Pembeli</dt><dd>{row.customerName}</dd>
              <dt className="text-mute">Email</dt><dd className="break-all">{row.customerEmail}</dd>
              <dt className="text-mute">WhatsApp</dt>
              <dd><a className="underline" href={`https://wa.me/${row.customerWhatsapp}`} target="_blank" rel="noopener noreferrer">{row.customerWhatsapp}</a></dd>
              <dt className="text-mute">Tujuan</dt><dd>{row.city ? `${row.city}, ${row.province}` : '—'}</dd>
              <dt className="text-mute">Alamat</dt><dd className="whitespace-pre-line">{row.shippingAddress || '—'}</dd>
              <dt className="text-mute">Metode</dt><dd>{METHOD_LABEL[row.paymentMethod]}</dd>
              <dt className="text-mute">Dibuat</dt><dd>{formatDateTime(row.createdAt)} WIB</dd>
              <dt className="text-mute">Batas bayar</dt><dd>{formatDateTime(row.expiredAt)} WIB</dd>
              {row.shippingNote && (<><dt className="text-mute">Ket. Ongkir</dt><dd>{row.shippingNote}</dd></>)}
              {row.rejectionReason && (<><dt className="text-mute">Alasan tolak</dt><dd className="text-red-700">{row.rejectionReason}</dd></>)}
            </dl>

            <ul className="space-y-1.5 border-t border-black/[.08] pt-4 text-sm">
              {row.items.map((i, idx) => (
                <li key={idx} className="flex justify-between gap-3"><span>{i.name} × {i.quantity}</span><span className="tabular-nums">{formatRupiah(i.priceAtPurchase * i.quantity)}</span></li>
              ))}
              <li className="flex justify-between text-mute"><span>Ongkos kirim</span><span className="tabular-nums">{formatRupiah(row.shippingCost)}</span></li>
              <li className="flex justify-between text-mute"><span>Kode unik</span><span className="tabular-nums">{padCode(row.uniqueCode)}</span></li>
              <li className="flex justify-between font-semibold"><span>Total</span><span className="tabular-nums">{formatRupiah(row.totalAmount)}</span></li>
            </ul>
          </div>

          {/* Kanan — bukti transfer (hanya pesanan lama) */}
          {row.proofImageUrl && (
          <div className="border-t border-black/[.08] bg-[#f5f5f7] p-6 md:border-l md:border-t-0">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-medium">Bukti transfer</span>
              {row.proofImageUrl && <span className="text-xs text-mute">Klik gambar untuk {zoom ? 'memperkecil' : 'memperbesar'}</span>}
            </div>
            {row.proofImageUrl ? (
              <div className="max-h-[60vh] overflow-auto rounded-2xl border border-black/10 bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={row.proofImageUrl} alt={`Bukti transfer ${row.invoiceNumber}`} onClick={() => setZoom((z) => !z)}
                  className={`block select-none transition-[width] duration-200 ${zoom ? 'w-[200%] max-w-none cursor-zoom-out' : 'w-full cursor-zoom-in'}`} />
              </div>
            ) : (
              <div className="grid h-48 place-items-center rounded-2xl border border-dashed border-black/20 text-sm text-mute">Belum ada bukti transfer.</div>
            )}
          </div>
          )}
        </div>

        {canAct && (
          <div className="border-t border-black/[.08] bg-white px-6 py-4">
            {rejecting ? (
              <div className="space-y-3">
                <label className="label" htmlFor="reason">Alasan penolakan</label>
                <select id="reason" className="input" value={reasonPick} onChange={(e) => setReasonPick(e.target.value)}>
                  {REJECT_REASONS.map((r) => <option key={r}>{r}</option>)}
                  <option>Lainnya</option>
                </select>
                {reasonPick === 'Lainnya' && (
                  <input className="input" maxLength={200} placeholder="Tulis alasan penolakan…" value={reasonOther} onChange={(e) => setReasonOther(e.target.value)} />
                )}
                <p className="text-xs text-mute">Stok pesanan akan dikembalikan dan pembeli diberi tahu lewat WhatsApp & email.</p>
                <div className="flex flex-wrap gap-3">
                  <button className="btn-danger" disabled={busy} onClick={() => act('rejected')}>{busy ? 'Memproses…' : 'Ya, Tolak Pembayaran'}</button>
                  <button className="btn-ghost" disabled={busy} onClick={() => setRejecting(false)}>Batal</button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-3">
                <button className="btn-success" disabled={busy} onClick={() => act('paid')}>{busy ? 'Memproses…' : 'Konfirmasi Lunas (paid)'}</button>
                {canReject && <button className="btn-danger" disabled={busy} onClick={() => setRejecting(true)}>Tolak (rejected)</button>}
                <p className="w-full text-xs text-mute">Konfirmasi hanya jika uang {formatRupiah(row.totalAmount)} sudah terlihat di mutasi.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
