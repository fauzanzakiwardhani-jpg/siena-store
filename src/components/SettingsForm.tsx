'use client';

import { useEffect, useState } from 'react';
import { MAX_UPLOAD_BYTES } from '@/lib/constants';

interface S { bankName: string; accountNumber: string; accountHolder: string; qrisImageUrl: string | null }

export default function SettingsForm({ initial }: { initial: S }) {
  const [form, setForm] = useState(initial);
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
    if (!/\.(jpe?g|png|webp)$/i.test(f.name)) { setFile(null); return setMsg({ ok: false, text: 'Format file harus JPG, PNG, atau WEBP.' }); }
    if (f.size > MAX_UPLOAD_BYTES) { setFile(null); return setMsg({ ok: false, text: 'Ukuran file maksimal 2MB.' }); }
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
      if (file) fd.append('qris', file);
      const res = await fetch('/api/admin/settings', { method: 'POST', body: fd });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) return window.location.assign('/admin/login');
      if (!res.ok) throw new Error(data.error ?? 'Gagal menyimpan.');
      setForm({ ...form, qrisImageUrl: data.setting.qrisImageUrl });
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
        <div><label className="label" htmlFor="bank">Nama Bank</label>
          <input id="bank" className="input" maxLength={50} value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} placeholder="mis. BCA" /></div>
        <div><label className="label" htmlFor="acc">Nomor Rekening</label>
          <input id="acc" className="input" inputMode="numeric" maxLength={30} value={form.accountNumber} onChange={(e) => setForm({ ...form, accountNumber: e.target.value })} placeholder="1234567890" /></div>
        <div><label className="label" htmlFor="holder">Nama Pemilik Rekening</label>
          <input id="holder" className="input" maxLength={80} value={form.accountHolder} onChange={(e) => setForm({ ...form, accountHolder: e.target.value })} placeholder="Nama sesuai buku tabungan" /></div>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold tracking-tight">Gambar QRIS</h2>
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shown} alt="QRIS" className="max-h-80 rounded-2xl border border-black/10 object-contain" />
        ) : (
          <p className="rounded-xl bg-black/[.04] px-4 py-3 text-sm text-mute">Belum ada gambar QRIS.</p>
        )}
        {preview && <p className="text-xs text-amber-700">Pratinjau — belum disimpan.</p>}
        <input id="qris" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={(e) => pick(e.target.files?.[0] ?? null)}
          className="block w-full text-sm file:mr-4 file:rounded-full file:border-0 file:bg-black/[.06] file:px-4 file:py-2.5 file:text-sm file:font-medium hover:file:bg-black/10" />
        <p className="text-xs text-mute">Unggah untuk mengganti. JPG, PNG, atau WEBP · maksimal 2MB.</p>
      </section>

      {msg && <p role="status" className={`rounded-xl px-4 py-3 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan Pengaturan'}</button>
    </form>
  );
}
