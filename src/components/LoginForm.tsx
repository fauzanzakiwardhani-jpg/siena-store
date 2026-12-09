'use client';

import { useState } from 'react';

export default function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Login gagal.');

      // hanya izinkan redirect internal ke /admin/*
      const next = new URLSearchParams(window.location.search).get('next') ?? '';
      const safe = /^\/admin(\/[A-Za-z0-9_\-./?=&%]*)?$/.test(next) && !next.startsWith('//') ? next : '/admin/dashboard';
      window.location.assign(safe);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login gagal.');
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="card space-y-4 p-6">
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" type="email" className="input" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input id="password" type="password" className="input" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <button className="btn w-full" disabled={loading}>{loading ? 'Masuk…' : 'Masuk'}</button>
    </form>
  );
}
