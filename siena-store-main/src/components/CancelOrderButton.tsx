'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function CancelOrderButton({ invoice }: { invoice: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [whatsapp, setWhatsapp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleCancel(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);

    try {
      const res = await fetch(`/api/transactions/${encodeURIComponent(invoice)}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ whatsapp }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Gagal membatalkan pesanan.');

      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membatalkan pesanan.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card p-6">
      {!open ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold tracking-tight">Ingin mengubah pesanan?</h2>
            <p className="mt-0.5 text-sm text-mute">
              Batalkan pesanan ini jika salah memilih varian atau jumlah produk.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="btn-ghost text-red-700 hover:bg-red-50"
          >
            Batalkan Pesanan
          </button>
        </div>
      ) : (
        <form onSubmit={handleCancel} className="space-y-4">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-red-700">Konfirmasi Pembatalan Pesanan</h2>
            <p className="mt-1 text-sm text-mute">
              Masukkan nomor WhatsApp yang Anda gunakan saat membuat pesanan untuk memverifikasi pembatalan.
            </p>
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          )}

          <div>
            <label className="label" htmlFor="cancel-wa">Nomor WhatsApp Pemesan *</label>
            <input
              id="cancel-wa"
              type="tel"
              required
              placeholder="Contoh: 081234567890"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              className="input"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={busy} className="btn-danger">
              {busy ? 'Membatalkan…' : 'Ya, Batalkan Pesanan'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setOpen(false);
                setError('');
              }}
              className="btn-ghost"
            >
              Kembali
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
