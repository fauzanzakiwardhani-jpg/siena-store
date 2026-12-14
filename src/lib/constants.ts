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
  'Bukti transfer tidak jelas / tidak valid',
  'Dana belum masuk ke rekening / QRIS',
  'Bukti transfer sudah pernah dipakai',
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

export const SESSION_COOKIE = 'admin_session';
export const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 jam
