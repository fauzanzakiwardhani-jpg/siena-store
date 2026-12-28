'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, LayoutDashboard, LogOut, Menu, Package, Receipt, Settings, X } from 'lucide-react';
import { formatRupiah } from '@/lib/format';
import { STATUS_LABEL, type TxStatus } from '@/lib/constants';

interface Notif { id: number; invoiceNumber: string; customerName: string; totalAmount: number; status: string; createdAt: string; city: string }

const NAV = [
  { href: '/admin/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { href: '/admin/transactions', label: 'Transaksi', Icon: Receipt, badge: true },
  { href: '/admin/products', label: 'Produk', Icon: Package },
  { href: '/admin/settings', label: 'Pengaturan', Icon: Settings },
] as const;

const TITLES: Record<string, string> = {
  '/admin/dashboard': 'Dashboard', '/admin/transactions': 'Transaksi', '/admin/products': 'Produk', '/admin/settings': 'Pengaturan',
};
const SEEN_KEY = 'siena-admin-seen-order';
const SIDEBAR_KEY = 'siena-admin-sidebar';

function ago(iso: string): string {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'baru saja';
  if (s < 3600) return `${Math.floor(s / 60)} menit lalu`;
  if (s < 86400) return `${Math.floor(s / 3600)} jam lalu`;
  return `${Math.floor(s / 86400)} hari lalu`;
}

function beep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = 880; g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
    o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.42);
  } catch { /* browser memblokir audio sebelum ada interaksi — abaikan */ }
}

export default function AdminShell({ email, children }: { email: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [collapsed, setCollapsed] = useState(false); // sidebar desktop
  const [busy, setBusy] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [items, setItems] = useState<Notif[]>([]);
  const [action, setAction] = useState(0);
  const [lastSeen, setLastSeen] = useState(0);
  const [toast, setToast] = useState<Notif | null>(null);
  const knownMax = useRef<number | null>(null);
  const bellRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setMenu(false); setBellOpen(false); }, [pathname]);
  useEffect(() => {
    try { setCollapsed(localStorage.getItem(SIDEBAR_KEY) === 'closed'); } catch { /* storage diblokir */ }
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setMenu(false); setBellOpen(false); } };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (bellRef.current && !bellRef.current.contains(e.target as Node)) setBellOpen(false); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const poll = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/notifications', { cache: 'no-store' });
      if (res.status === 401) return window.location.assign('/admin/login');
      if (!res.ok) return;
      const data = (await res.json()) as { items: Notif[]; actionCount: number };
      setItems(data.items);
      setAction(data.actionCount);
      const max = data.items[0]?.id ?? 0;
      if (knownMax.current === null) {
        // Pembukaan pertama: tandai semua yang sudah ada sebagai "sudah dilihat" bila belum pernah membuka dashboard
        knownMax.current = max;
        const stored = Number(localStorage.getItem(SEEN_KEY));
        if (!Number.isFinite(stored) || stored <= 0) { localStorage.setItem(SEEN_KEY, String(max)); setLastSeen(max); }
        else setLastSeen(stored);
        return;
      }
      if (max > knownMax.current) {
        const fresh = data.items.filter((i) => i.id > (knownMax.current as number));
        knownMax.current = max;
        setToast(fresh[0]); beep();
      }
    } catch { /* jaringan putus sesaat — coba lagi di polling berikutnya */ }
  }, []);

  useEffect(() => {
    poll();
    const t = setInterval(poll, 15000);
    return () => clearInterval(t);
  }, [poll]);

  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 9000); return () => clearTimeout(t); }, [toast]);

  const unread = items.filter((i) => i.id > lastSeen).length;
  useEffect(() => {
    const base = document.title.replace(/^\(\d+\)\s/, '');
    document.title = unread > 0 ? `(${unread}) ${base}` : base;
  }, [unread, pathname]);

  function toggleSidebar() {
    if (!window.matchMedia('(min-width: 1024px)').matches) return setMenu(true);
    const next = !collapsed;
    setCollapsed(next);
    try { localStorage.setItem(SIDEBAR_KEY, next ? 'closed' : 'open'); } catch { /* storage diblokir */ }
  }

  function markRead() {
    const max = items[0]?.id ?? 0;
    localStorage.setItem(SEEN_KEY, String(max)); setLastSeen(max);
  }
  function openNotif(n: Notif) {
    markRead(); setBellOpen(false); setToast(null);
    router.push(`/admin/transactions?invoice=${encodeURIComponent(n.invoiceNumber)}`);
  }

  async function logout() {
    setBusy(true);
    try { await fetch('/api/admin/logout', { method: 'POST' }); } finally { window.location.assign('/admin/login'); }
  }

  const title = TITLES[pathname] ?? 'Admin';
  const initial = (email[0] ?? 'A').toUpperCase();

  const sidebar = (
    <div className="flex h-full flex-col bg-[#171826] text-[#c9cbe0]">
      <div className="flex items-center gap-2.5 px-5 pb-4 pt-5 text-white">
        <i className="logo-mask h-6 w-4" aria-hidden />
        <span className="text-[15px] font-semibold tracking-[.14em]">SÍENA</span>
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] tracking-wider">ADMIN</span>
      </div>
      <nav className="mt-2 flex flex-col gap-1 px-3" aria-label="Navigasi admin">
        {NAV.map(({ href, label, Icon, ...rest }) => {
          const active = pathname === href;
          const showBadge = 'badge' in rest && action > 0;
          return (
            <Link key={href} href={href} aria-current={active ? 'page' : undefined}
              className={`pressable flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${active ? 'bg-indigo-500 font-medium text-white shadow-[0_8px_20px_-8px_rgba(99,102,241,.8)]' : 'hover:bg-white/[.07] hover:text-white'}`}>
              <Icon size={17} strokeWidth={1.9} aria-hidden />
              <span className="flex-1">{label}</span>
              {showBadge && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-white/15 px-1.5 text-[11px] font-semibold text-white tabular-nums" aria-label={`${action} perlu tindakan`}>{action}</span>}
            </Link>
          );
        })}
        <div className="my-3 h-px bg-white/10" />
        <button type="button" onClick={logout} disabled={busy}
          className="pressable flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-rose-400 transition hover:bg-rose-500/10 disabled:opacity-50">
          <LogOut size={17} strokeWidth={1.9} aria-hidden /> {busy ? 'Keluar…' : 'Keluar'}
        </button>
      </nav>
      <div className="mt-auto flex items-center gap-3 border-t border-white/10 px-5 py-4">
        <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-indigo-500 text-sm font-semibold text-white">{initial}</span>
        <div className="min-w-0"><p className="truncate text-sm font-medium text-white">{email}</p><p className="text-xs text-[#8f92b3]">Owner</p></div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f4f5fb] text-[#1d1d1f]">
      <aside id="admin-sidebar" className={`fixed inset-y-0 left-0 z-30 hidden w-60 transition-[transform,visibility] duration-200 motion-reduce:transition-none lg:block ${collapsed ? 'invisible -translate-x-full' : ''}`}>{sidebar}</aside>

      {menu && (
        <div className="fixed inset-0 z-50 flex bg-black/40 backdrop-blur-[1px] lg:hidden" onMouseDown={(e) => e.target === e.currentTarget && setMenu(false)}>
          <div role="dialog" aria-modal="true" aria-label="Menu admin" className="relative h-full w-64 max-w-[82vw] shadow-2xl">
            {sidebar}
            <button type="button" onClick={() => setMenu(false)} aria-label="Tutup menu" className="absolute right-3 top-4 grid h-9 w-9 place-items-center rounded-full text-white/70 hover:bg-white/10"><X size={18} /></button>
          </div>
        </div>
      )}

      <div className={`transition-[padding] duration-200 motion-reduce:transition-none ${collapsed ? '' : 'lg:pl-60'}`}>
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-black/[.06] bg-white/85 px-4 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-2">
            <button type="button" onClick={toggleSidebar} aria-label="Buka atau tutup menu" className="grid h-10 w-10 place-items-center rounded-full hover:bg-black/5"><Menu size={20} /></button>
            <p className="text-[15px] font-semibold tracking-tight">{title}</p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative" ref={bellRef}>
              <button type="button" onClick={() => setBellOpen((o) => !o)} aria-label={unread ? `Notifikasi, ${unread} belum dibaca` : 'Notifikasi'} aria-expanded={bellOpen} data-testid="admin-bell"
                className="pressable relative grid h-10 w-10 place-items-center rounded-full hover:bg-black/5">
                <Bell size={19} strokeWidth={1.9} />
                {unread > 0 && <span className="absolute right-1 top-1 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold leading-none text-white tabular-nums">{unread > 9 ? '9+' : unread}</span>}
              </button>

              {bellOpen && (
                <div role="menu" className="absolute right-0 mt-2 w-[min(92vw,380px)] overflow-hidden rounded-2xl border border-black/[.08] bg-white shadow-[0_24px_60px_-20px_rgba(0,0,0,.35)]">
                  <div className="flex items-center justify-between px-4 py-3">
                    <p className="text-sm font-semibold">Pesanan masuk</p>
                    {unread > 0 && <button type="button" onClick={markRead} className="text-xs font-medium text-indigo-600 hover:underline">Tandai sudah dibaca</button>}
                  </div>
                  <ul className="max-h-[60vh] divide-y divide-black/[.05] overflow-y-auto border-t border-black/[.06]">
                    {items.length === 0 && <li className="px-4 py-8 text-center text-sm text-[#6e6e73]">Belum ada pesanan masuk.</li>}
                    {items.map((n) => (
                      <li key={n.id}>
                        <button type="button" onClick={() => openNotif(n)} className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-black/[.03] ${n.id > lastSeen ? 'bg-indigo-50/60' : ''}`}>
                          <span className={`mt-1.5 h-2 w-2 flex-none rounded-full ${n.id > lastSeen ? 'bg-indigo-500' : 'bg-transparent'}`} aria-hidden />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium">{n.customerName} · {formatRupiah(n.totalAmount)}</span>
                            <span className="block truncate text-xs text-[#6e6e73]">{n.invoiceNumber}{n.city ? ` · ${n.city}` : ''}</span>
                            <span className="mt-0.5 block text-xs text-[#6e6e73]">{STATUS_LABEL[n.status as TxStatus] ?? n.status} · {ago(n.createdAt)}</span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <Link href="/admin/transactions" className="block border-t border-black/[.06] px-4 py-3 text-center text-sm font-medium text-indigo-600 hover:bg-black/[.03]">Lihat semua transaksi</Link>
                </div>
              )}
            </div>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-indigo-500 text-sm font-semibold text-white" aria-hidden>{initial}</span>
          </div>
        </header>

        {children}
      </div>

      {toast && (
        <div role="status" aria-live="polite" className="fixed right-4 top-20 z-[60] w-[min(92vw,360px)] rise" data-testid="new-order-toast">
          <button type="button" onClick={() => openNotif(toast)} className="pressable flex w-full items-start gap-3 rounded-2xl border border-black/[.08] bg-white p-4 text-left shadow-[0_24px_60px_-20px_rgba(0,0,0,.4)]">
            <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-indigo-500 text-white"><Bell size={18} /></span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold">Pesanan baru masuk</span>
              <span className="block truncate text-sm">{toast.customerName} · {formatRupiah(toast.totalAmount)}</span>
              <span className="block text-xs text-[#6e6e73]">{toast.invoiceNumber} — ketuk untuk membuka</span>
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
