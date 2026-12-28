'use client';

import { useId, useState } from 'react';
import type { SeriesPoint } from '@/lib/analytics';

const W = 600, H = 230, PL = 44, PR = 12, PT = 14, PB = 28;

function niceMax(v: number): number {
  if (v <= 0) return 4;
  const pow = 10 ** Math.floor(Math.log10(v));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 4 ? 4 : n <= 5 ? 5 : 10;
  return step * pow;
}

export function compactRupiah(n: number): string {
  if (n >= 1_000_000_000) return `Rp ${(n / 1_000_000_000).toFixed(1).replace('.', ',')}M`;
  if (n >= 1_000_000) return `Rp ${(n / 1_000_000).toFixed(1).replace('.', ',')}jt`;
  if (n >= 1_000) return `Rp ${Math.round(n / 1_000)}rb`;
  return `Rp ${n}`;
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

export function AreaChart({ points, label }: { points: SeriesPoint[]; label: string }) {
  const gid = useId().replace(/:/g, '');
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...points.map((p) => p.revenue)));
  const n = points.length;
  const x = (i: number) => PL + (n === 1 ? (W - PL - PR) / 2 : (i / (n - 1)) * (W - PL - PR));
  const y = (v: number) => PT + (1 - v / max) * (H - PT - PB);
  // kurva halus (Catmull-Rom → Bezier) agar sesuai tampilan acuan
  const pts = points.map((p, i) => [x(i), y(p.revenue)] as const);
  let d = pts.length ? `M${pts[0][0]},${pts[0][1]}` : '';
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = Math.min(H - PB, Math.max(PT, p1[1] + (p2[1] - p0[1]) / 6));
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = Math.min(H - PB, Math.max(PT, p2[1] - (p3[1] - p1[1]) / 6));
    d += ` C${c1x},${c1y} ${c2x},${c2y} ${p2[0]},${p2[1]}`;
  }
  const area = pts.length ? `${d} L${pts[pts.length - 1][0]},${H - PB} L${pts[0][0]},${H - PB} Z` : '';
  const fmt = (v: number) => compactRupiah(v);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={label}
      onPointerLeave={() => setHover(null)}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const px = ((e.clientX - r.left) / r.width) * W;
        setHover(Math.max(0, Math.min(n - 1, Math.round(((px - PL) / (W - PL - PR)) * (n - 1)))));
      }}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6366f1" stopOpacity=".28" /><stop offset="1" stopColor="#6366f1" stopOpacity="0" /></linearGradient>
      </defs>
      <Axes max={max} fmt={fmt} points={points} />
      {area && <path d={area} fill={`url(#${gid})`} />}
      {d && <path d={d} fill="none" stroke="#4f46e5" strokeWidth="2.2" strokeLinecap="round" />}
      {n <= 31 && pts.map(([px, py], i) => <circle key={i} cx={px} cy={py} r={hover === i ? 5 : 3} fill="#4f46e5" stroke="#fff" strokeWidth="1.5" />)}
      {hover !== null && points[hover] && (
        <g>
          <line x1={x(hover)} x2={x(hover)} y1={PT} y2={H - PB} stroke="#6366f1" strokeOpacity=".35" strokeDasharray="3 3" />
          <g transform={`translate(${Math.min(W - 130, Math.max(PL, x(hover) - 62))},${PT - 2})`}>
            <rect width="124" height="38" rx="9" fill="#1d1d1f" />
            <text x="62" y="16" textAnchor="middle" fontSize="11" fill="#c9cbe0">{points[hover].label}</text>
            <text x="62" y="31" textAnchor="middle" fontSize="12.5" fontWeight="600" fill="#fff">{`Rp ${new Intl.NumberFormat('id-ID').format(points[hover].revenue)}`}</text>
          </g>
        </g>
      )}
    </svg>
  );
}
