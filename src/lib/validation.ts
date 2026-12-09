export function cleanText(input: unknown, max: number): string {
  if (typeof input !== 'string') return '';
  // buang karakter kontrol, rapikan spasi
  return input.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

export function isEmail(s: string): boolean {
  return s.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
}

/** Normalisasi nomor WhatsApp Indonesia ke format 62xxxxxxxxxx. Null jika tidak valid. */
export function normalizeWhatsapp(input: string): string | null {
  let d = input.replace(/[^\d+]/g, '').replace(/^\+/, '');
  if (d.startsWith('0')) d = '62' + d.slice(1);
  else if (d.startsWith('8')) d = '62' + d;
  return /^62\d{8,13}$/.test(d) ? d : null;
}
