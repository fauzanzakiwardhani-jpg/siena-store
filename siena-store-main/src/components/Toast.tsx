'use client';

import Link from 'next/link';
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

interface ToastAction { label: string; href: string }
interface ToastItem { id: number; message: string; action?: ToastAction }
interface ToastCtx { show: (message: string, action?: ToastAction) => void }

const Ctx = createContext<ToastCtx | null>(null);

export function useToast(): ToastCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useToast harus dipakai di dalam <ToastProvider>');
  return c;
}

/** Notifikasi singkat non-blokir (hilang otomatis, tidak memindahkan halaman). */
export default function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const seq = useRef(0);

  const show = useCallback((message: string, action?: ToastAction) => {
    const id = ++seq.current;
    setToasts((t) => [...t.slice(-2), { id, message, action }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3000);
  }, []);

  const value = useMemo(() => ({ show }), [show]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div key={t.id} className="rise pointer-events-auto flex items-center gap-3 rounded-full bg-ink py-2.5 pl-4 pr-3 text-sm text-white shadow-[0_12px_40px_-10px_rgba(0,0,0,.5)]">
            <span aria-hidden className="grid h-5 w-5 place-items-center rounded-full bg-emerald-500 text-[11px]">✓</span>
            <span>{t.message}</span>
            {t.action && (
              <Link href={t.action.href} className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium hover:bg-white/25">
                {t.action.label}
              </Link>
            )}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
