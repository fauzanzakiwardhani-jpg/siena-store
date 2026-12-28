export const PAYMENT_WINDOW_MINUTES = 60;
export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2MB
export const MAX_QTY_PER_ITEM = 10;

export const STATUSES = [
  'waiting_shipping',
  'pending',
  'waiting_verification',
  'paid',
  'rejected',
  'expired',
] as const;
export type TxStatus = (typeof STATUSES)[number];

export const PAYMENT_METHODS = ['qris', 'bank_transfer'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const STATUS_LABEL: Record<TxStatus, string> = {
  waiting_shipping: 'Menunggu Ongkir',
  pending: 'Menunggu Pembayaran',
  waiting_verification: 'Perlu Verifikasi',
  paid: 'Lunas',
  rejected: 'Ditolak',
  expired: 'Kedaluwarsa',
};

export const METHOD_LABEL: Record<PaymentMethod, string> = {
  qris: 'QRIS',
  bank_transfer: 'Transfer Bank',
};

export const REJECT_REASONS = [
  'Nominal transfer tidak sesuai',
  'Dana belum masuk ke rekening / QRIS',
] as const;

export const JAVA_PROVINCES = [
  'DKI Jakarta',
  'Jawa Barat',
  'Jawa Tengah',
  'DI Yogyakarta',
  'Jawa Timur',
  'Banten',
] as const;

export const INDONESIA_PROVINCES = [
  'Aceh',
  'Sumatera Utara',
  'Sumatera Barat',
  'Riau',
  'Kepulauan Riau',
  'Jambi',
  'Sumatera Selatan',
  'Kepulauan Bangka Belitung',
  'Bengkulu',
  'Lampung',
  'DKI Jakarta',
  'Jawa Barat',
  'Jawa Tengah',
  'DI Yogyakarta',
  'Jawa Timur',
  'Banten',
  'Bali',
  'Nusa Tenggara Barat',
  'Nusa Tenggara Timur',
  'Kalimantan Barat',
  'Kalimantan Tengah',
  'Kalimantan Selatan',
  'Kalimantan Timur',
  'Kalimantan Utara',
  'Sulawesi Utara',
  'Sulawesi Tengah',
  'Sulawesi Selatan',
  'Sulawesi Tenggara',
  'Gorontalo',
  'Sulawesi Barat',
  'Maluku',
  'Maluku Utara',
  'Papua',
  'Papua Barat',
  'Papua Selatan',
  'Papua Tengah',
  'Papua Pegunungan',
  'Papua Barat Daya',
] as const;

export function isJavaProvince(province: string): boolean {
  return (JAVA_PROVINCES as readonly string[]).includes(province.trim());
}

export const COURIERS = ['JNE', 'J&T Express'] as const;

export const SHIPPING_STATUSES = ['unshipped', 'packed', 'shipped', 'delivered'] as const;
export type ShippingStatus = (typeof SHIPPING_STATUSES)[number];

export const SHIPPING_STATUS_LABEL: Record<ShippingStatus, string> = {
  unshipped: 'Menunggu Pengemasan',
  packed: 'Sedang Dikemas',
  shipped: 'Dalam Pengiriman',
  delivered: 'Paket Diterima',
};

export function getCourierTrackingUrl(courier: string | null, trackingNumber: string | null): string {
  const resi = encodeURIComponent((trackingNumber ?? '').trim());
  const c = (courier ?? '').toLowerCase();
  if (c.includes('jne')) return `https://www.jne.co.id/id/tracking/trace`;
  if (c.includes('j&t')) return `https://jet.co.id/track`;
  if (c.includes('sicepat')) return `https://www.sicepat.com/checkAwb`;
  if (c.includes('anteraja')) return `https://anteraja.id/tracking`;
  if (c.includes('paxel')) return `https://paxel.co/id/lacak-pengiriman`;
  if (c.includes('pos')) return `https://www.posindonesia.co.id/id/tracking`;
  return `https://cekresi.com/?noresi=${resi}`;
}

export const SESSION_COOKIE = 'admin_session';
export const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 jam

export const REVENUE_PERIODS = [
  { days: 1, label: 'Hari ini' },
  { days: 7, label: '7 hari' },
  { days: 30, label: '1 bulan (30 hari)' },
  { days: 90, label: '3 bulan (90 hari)' },
  { days: 365, label: '1 tahun (365 hari)' },
] as const;

/** Pilihan periode di dashboard admin (filter pendapatan & grafik). */
export const PERIOD_OPTIONS = [
  { days: 1, label: 'Hari Ini', long: 'hari ini' },
  { days: 7, label: '7 Hari', long: '7 hari terakhir' },
  { days: 30, label: '1 Bulan', long: '30 hari terakhir' },
  { days: 90, label: '3 Bulan', long: '90 hari terakhir' },
  { days: 365, label: '1 Tahun', long: '365 hari terakhir' },
] as const;
