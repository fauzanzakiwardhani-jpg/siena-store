'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MAX_UPLOAD_BYTES } from '@/lib/constants';

export default function ConfirmForm({ invoice }: { invoice: string }) {
  const router = useRouter();
  const [senderName, setSenderName] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function pick(f: File | null) {
    setError('');
    if (!f) return setFile(null);
    if (!/\.(jpe?g|png|webp)$/i.test(f.name)) {
      setFile(null);
      return setError('Format file harus JPG, PNG, atau WEBP.');
    }
    if (f.size > MAX_UPLOAD_BYTES) {
      setFile(null);
      return setError('Ukuran file maksimal 2MB.');
    }
    setFile(f);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (senderName.trim().length < 2) return setError('Isi nama pengirim sesuai nama di bukti transfer.');
    if (!file) return setError('Unggah bukti transfer terlebih dahulu.');
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('senderName', senderName);
      fd.append('proof', file);
      const res = await fetch(`/api/payment/${invoice}/confirm`, { method: 'POST', body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Gagal mengirim konfirmasi.');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim konfirmasi.');
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="card space-y-5 p-6" noValidate>
      <div>
        <h2 className="text-lg font-semibold tracking-tight">Saya Sudah Bayar</h2>
        <p className="mt-1 text-sm text-mute">Unggah bukti transfer agar pembayaran dapat segera kami verifikasi.</p>
      </div>
      <div>
        <label className="label" htmlFor="sender">Nama pengirim</label>
        <input id="sender" data-testid="payment-sender-input" className="input" maxLength={80} value={senderName} onChange={(e) => setSenderName(e.target.value)}
          placeholder="Nama pada rekening / e-wallet pengirim" />
      </div>
      <div>
        <label className="label" htmlFor="proof">Bukti transfer</label>
        <input id="proof" data-testid="payment-proof-input" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          onChange={(e) => pick(e.target.files?.[0] ?? null)}
          className="block w-full text-sm file:mr-4 file:rounded-full file:border-0 file:bg-black/[.06] file:px-4 file:py-2.5 file:text-sm file:font-medium hover:file:bg-black/10" />
        <p className="mt-1.5 text-xs text-mute">JPG, PNG, atau WEBP · maksimal 2MB</p>
        {preview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Pratinjau bukti transfer" className="mt-3 max-h-64 rounded-xl border border-black/10 object-contain" />
        )}
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <button className="btn w-full" disabled={loading} data-testid="payment-submit-button">{loading ? 'Mengirim…' : 'Kirim Konfirmasi Pembayaran'}</button>
    </form>
  );
}
