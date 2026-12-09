export const PAYMENT_WINDOW_MINUTES = 60;
export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2MB
export const MAX_QTY_PER_ITEM = 10;

export const STATUSES = ['pending', 'waiting_verification', 'paid', 'rejected', 'expired'] as const;
export type TxStatus = (typeof STATUSES)[number];

export const PAYMENT_METHODS = ['qris', 'bank_transfer'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const STATUS_LABEL: Record<TxStatus, string> = {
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

export const SESSION_COOKIE = 'admin_session';
export const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 jam
