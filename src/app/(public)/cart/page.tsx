import type { Metadata } from 'next';
import CartClient from '@/components/CartClient';

export const metadata: Metadata = { title: 'Keranjang Belanja' };

export default function CartPage() {
  return <CartClient />;
}
