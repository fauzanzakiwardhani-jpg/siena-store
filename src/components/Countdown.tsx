'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Countdown({ expiredAt }: { expiredAt: string }) {
  const router = useRouter();
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const target = new Date(expiredAt).getTime();
    let refreshed = false;
    const tick = () => {
      const s = Math.max(0, Math.floor((target - Date.now()) / 1000));
      setLeft(s);
      if (s === 0 && !refreshed) {
        refreshed = true;
        setTimeout(() => router.refresh(), 1500); // server akan menandai transaksi sebagai expired
      }
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [expiredAt, router]);

  const mm = left === null ? '--' : String(Math.floor(left / 60)).padStart(2, '0');
  const ss = left === null ? '--' : String(left % 60).padStart(2, '0');
  const urgent = left !== null && left < 300;

  return (
    <div className={`text-3xl font-semibold tabular-nums tracking-tight ${urgent ? 'text-red-600' : ''}`} role="timer" aria-live="off">
      {mm}:{ss}
    </div>
  );
}
