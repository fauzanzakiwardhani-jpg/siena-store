'use client';

export default function QtyStepper({
  value, max, onChange, label, size = 'md',
}: { value: number; max: number; onChange: (v: number) => void; label: string; size?: 'sm' | 'md' }) {
  const box = size === 'sm' ? 'h-8 w-8 text-base' : 'h-10 w-10 text-lg';
  return (
    <div className="inline-flex items-center rounded-full border border-black/10 bg-white p-0.5" role="group" aria-label={`Jumlah ${label}`}>
      <button type="button" onClick={() => onChange(value - 1)}
        className={`pressable grid ${box} place-items-center rounded-full hover:bg-black/5`} aria-label={`Kurangi ${label}`}>
        −
      </button>
      <span className="w-7 text-center text-[15px] font-medium tabular-nums" aria-live="polite">{value}</span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max}
        className={`pressable grid ${box} place-items-center rounded-full hover:bg-black/5 disabled:opacity-30`} aria-label={`Tambah ${label}`}>+</button>
    </div>
  );
}
