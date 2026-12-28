import type { TxStatus, PaymentMethod } from './constants';

export interface TxRow {
  id: number;
  invoiceNumber: string;
  customerName: string;
  customerEmail: string;
  customerWhatsapp: string;
  province: string;
  city: string;
  shippingAddress: string;
  subtotal: number;
  shippingCost: number;
  shippingNote: string | null;
  uniqueCode: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  senderName: string | null;
  proofImageUrl: string | null;
  rejectionReason: string | null;
  courier: string | null;
  trackingNumber: string | null;
  shippingStatus: string;
  status: TxStatus;
  expiredAt: string;
  createdAt: string;
  items: { name: string; quantity: number; priceAtPurchase: number }[];
}

export interface Kpi {
  revenue: number;
  waitingVerification: number;
  pending: number;
  today: number;
  cartEvents?: number;
  paidOrders?: number;
  periods: { days: number; revenue: number; orders: number }[];
}

export interface CatalogProduct {
  id: number;
  name: string;
  description: string;
  price: number;
  stock: number;
  imageUrl: string;
  /** Jumlah unit terjual (pesanan lunas). Opsional: hanya diisi di halaman etalase. */
  sold?: number;
}

/** Deskripsi di DB berformat "Tagline — karakter wangi. Eau de Parfum 50 ml." */
export function splitDescription(d: string): { tagline: string; rest: string } {
  const i = d.indexOf(' — ');
  return i === -1 ? { tagline: '', rest: d } : { tagline: d.slice(0, i), rest: d.slice(i + 3) };
}
