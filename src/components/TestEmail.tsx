'use client';

import { useState } from 'react';

export default function TestEmail() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  async function run() {
    setBusy(true);
    setResult(null);
    const res = await fetch('/api/admin/test-email', { method: 'POST' }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setResult(data?.message ? data : { ok: false, message: data?.error ?? 'Gagal menghubungi server.' });
    setBusy(false);
  }

  return (
    <section className="card space-y-3 p-5">
      <h2 className="font-semibold">Notifikasi email</h2>
      <button type="button" className="btn" onClick={run} disabled={busy}>{busy ? 'Mengirim…' : 'Tes Email'}</button>
      {result && <p role="status" className={`break-words text-sm ${result.ok ? 'text-emerald-700' : 'text-red-700'}`}>{result.message}</p>}
    </section>
  );
}
