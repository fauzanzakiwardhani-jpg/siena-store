'use client';

import { useEffect, useState } from 'react';
import { MAX_UPLOAD_BYTES } from '@/lib/constants';

interface S {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  qrisImageUrl: string | null;
  qrisPayload?: string;
}

export default function SettingsForm({ initial }: { initial: S }) {
  const [form, setForm] = useState({
    ...initial,
    qrisPayload: initial.qrisPayload ?? '',
  });
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!file) return setPreview(null);
    const u = URL.createObjectURL(file);
    setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  function pick(f: File | null) {
    setMsg(null);
    if (!f) return setFile(null);
    if (!/\.(jpe?g|png|webp)$/i.test(f.name)) {
      setFile(null);
      return setMsg({ ok: false, text: 'Format file harus JPG, PNG, atau WEBP.' });
    }
    if (f.size > MAX_UPLOAD_BYTES) {
      setFile(null);
      return setMsg({ ok: false, text: 'Ukuran file maksimal 2MB.' });
    }
    setFile(f);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('bankName', form.bankName);
      fd.append('accountNumber', form.accountNumber);
      fd.append('accountHolder', form.accountHolder);
      fd.append('qrisPayload', form.qrisPayload);
      if (file) fd.append('qris', file);
      const res = await fetch('/api/admin/settings', { method: 'POST', body: fd });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) return window.location.assign('/admin/login');
      if (!res.ok) throw new Error(data.error ?? 'Gagal menyimpan.');
      setForm({
        ...form,
        qrisImageUrl: data.setting.qrisImageUrl,
        qrisPayload: data.setting.qrisPayload ?? '',
      });
      setFile(null);
      const input = document.getElementById('qris') as HTMLInputElement | null;
      if (input) input.value = '';
      setMsg({ ok: true, text: 'Pengaturan berhasil disimpan.' });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Gagal menyimpan.' });
    } finally {
      setBusy(false);
    }
  }

  const shown = preview ?? form.qrisImageUrl;

  return (
    <form onSubmit={submit} className="card space-y-8 p-6" noValidate>
      <section className="space-y-4">
        <h2 className="font-semibold tracking-tight">Rekening Bank</h2>
        <div>
          <label className="label" htmlFor="bank">Nama Bank</label>
          <input
            id="bank"
            className="input"
            maxLength={50}
            value={form.bankName}
            onChange={(e) => setForm({ ...form, bankName: e.target.value })}
            placeholder="mis. BCA"
          />
        </div>
        <div>
          <label className="label" htmlFor="acc">Nomor Rekening</label>
          <input
            id="acc"
            className="input"
            inputMode="numeric"
            maxLength={30}
            value={form.accountNumber}
            onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
            placeholder="1234567890"
          />
        </div>
        <div>
          <label className="label" htmlFor="holder">Nama Pemilik Rekening</label>
          <input
            id="holder"
            className="input"
            maxLength={80}
            value={form.accountHolder}
            onChange={(e) => setForm({ ...form, accountHolder: e.target.value })}
            placeholder="Nama sesuai buku tabungan"
          />
        </div>
      </section>

      <section className="space-y-4 border-t border-black/[.08] pt-6">
        <div>
          <h2 className="font-semibold tracking-tight">QRIS Otomatis (Nominal Terisi Otomatis)</h2>
          <p className="mt-1 text-xs text-mute">
            Tempelkan teks/string dari gambar QRIS statis toko Anda (diawali <code className="font-mono">000201...</code>).
            Sistem akan otomatis menyisipkan nominal tagihan ke dalam QRIS sehingga pembeli tidak perlu mengetik angka manual.
          </p>
        </div>

        <div>
          <label className="label" htmlFor="qris-payload">String Payload QRIS Statis (Opsional)</label>
          <textarea
            id="qris-payload"
            rows={3}
            maxLength={1000}
            value={form.qrisPayload}
            onChange={(e) => setForm({ ...form, qrisPayload: e.target.value })}
            placeholder="00020101021126570011ID.CO.QRIS.WWW..."
            className="input font-mono text-xs"
          />
          <p className="mt-1.5 text-xs text-mute">
            Cara mengambil string: scan gambar QRIS statis Anda menggunakan aplikasi QR Scanner (pilih salin teks/raw data), lalu tempelkan di kolom ini.
          </p>
        </div>
      </section>

      <section className="space-y-3 border-t border-black/[.08] pt-6">
        <h2 className="font-semibold tracking-tight">Gambar QRIS Cadangan (Statis)</h2>
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shown} alt="QRIS" className="max-h-80 rounded-2xl border border-black/10 object-contain" />
        ) : (
          <p className="rounded-xl bg-black/[.04] px-4 py-3 text-sm text-mute">Belum ada gambar QRIS.</p>
        )}
        {preview && <p className="text-xs text-amber-700">Pratinjau — belum disimpan.</p>}
        <input
          id="qris"
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          onChange={(e) => pick(e.target.files?.[0] ?? null)}
          className="block w-full text-sm file:mr-4 file:rounded-full file:border-0 file:bg-black/[.06] file:px-4 file:py-2.5 file:text-sm file:font-medium hover:file:bg-black/10"
        />
        <p className="text-xs text-mute">Digunakan otomatis jika String Payload QRIS belum diisi. JPG, PNG, atau WEBP · maksimal 2MB.</p>
      </section>

      {msg && (
        <p role="status" className={`rounded-xl px-4 py-3 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>
          {msg.text}
        </p>
      )}
      <button className="btn" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan Pengaturan'}</button>
    </form>
  );
}
