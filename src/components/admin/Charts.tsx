'use client';

import { useState } from 'react';
import type { SeriesPoint } from '@/lib/analytics';

const W = 600, H = 230, PL = 44, PR = 12, PT = 14, PB = 28;

function niceMax(v: number): number {
  if (v <= 0) return 4;
  const pow = 10 ** Math.floor(Math.log10(v));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 4 ? 4 : n <= 5 ? 5 : 10;
  return step * pow;
}

function Axes({ max, fmt, points }: { max: number; fmt: (n: number) => string; points: SeriesPoint[] }) {
  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i);
  const y = (v: number) => PT + (1 - v / max) * (H - PT - PB);
  const every = Math.max(1, Math.ceil(points.length / 7));
  const step = (W - PL - PR) / points.length;
  return (
    <>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={PL} x2={W - PR} y1={y(t)} y2={y(t)} stroke="#e8e9f3" strokeWidth="1" />
          <text x={PL - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#8b8da6">{fmt(t)}</text>
        </g>
      ))}
      {points.map((p, i) => i % every === 0 && (
        <text key={i} x={PL + step * (i + 0.5)} y={H - 8} textAnchor="middle" fontSize="11" fill="#8b8da6">{p.label}</text>
      ))}
    </>
  );
}

export function BarChart({ points, label }: { points: SeriesPoint[]; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...points.map((p) => p.items)));
  const step = (W - PL - PR) / points.length;
  const bw = Math.min(46, step * 0.62);
  const y = (v: number) => PT + (1 - v / max) * (H - PT - PB);
  const last = points.length - 1;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={label}>
      <Axes max={max} fmt={(n) => String(Math.round(n))} points={points} />
      {points.map((p, i) => {
        const x = PL + step * i + (step - bw) / 2;
        const h = Math.max(p.items > 0 ? 3 : 0, H - PB - y(p.items));
        const on = hover === i || (hover === null && i === last);
        return (
          <g key={i} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
            <rect x={PL + step * i} y={PT} width={step} height={H - PT - PB} fill="transparent" />
            <rect x={x} y={H - PB - h} width={bw} height={h} rx={Math.min(8, bw / 2)} fill={on ? '#6366f1' : '#dcdcf8'} style={{ transition: 'fill .15s' }} />
            <title>{`${p.label}: ${p.items} item terjual`}</title>
          </g>
        );
      })}
      {hover !== null && points[hover] && (
        <text x={PL + step * (hover + 0.5)} y={PT + 2} textAnchor="middle" fontSize="12" fontWeight="600" fill="#1d1d1f">{points[hover].items}</text>
      )}
    </svg>
  );
}
