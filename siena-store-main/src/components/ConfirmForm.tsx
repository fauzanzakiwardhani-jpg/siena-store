'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function ConfirmForm({ invoice }: { invoice: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`/api/payment/${invoice}/confirm`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Gagal mengirim konfirmasi.');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim konfirmasi.');
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="card space-y-5 p-6">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">Saya Sudah Bayar</h2>
        <p className="mt-1 text-sm text-mute">Setelah transfer, tekan tombol di bawah agar pembayaran segera kami verifikasi.</p>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <button className="btn w-full" disabled={loading} data-testid="payment-submit-button">{loading ? 'Mengirim…' : 'Kirim Konfirmasi Pembayaran'}</button>
    </form>
  );
}
