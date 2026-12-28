const TZ = 'Asia/Jakarta';

export function formatRupiah(n: number): string {
  return 'Rp ' + new Intl.NumberFormat('id-ID').format(n);
}

export function formatDateTime(d: Date | string): string {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: TZ,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(d));
}

/** 'YYYY-MM-DD' menurut zona WIB */
export function wibDate(d: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

/** Awal hari (00:00 WIB) dari string 'YYYY-MM-DD' */
export function startOfDayWib(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00+07:00`);
}

export function padCode(n: number): string {
  return String(n).padStart(3, '0');
}
