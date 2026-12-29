import type { Metadata } from 'next';
import MyOrders from '@/components/MyOrders';

export const metadata: Metadata = { title: 'Pesanan Saya', robots: { index: false, follow: false } };

export default function OrdersPage() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-10 sm:px-8">
      <h1 className="mb-5 text-2xl font-semibold tracking-tight">Pesanan Saya</h1>
      <MyOrders />
    </div>
  );
}
