'use client';

import { useEffect } from 'react';
import { rememberOrder } from '@/lib/myOrders';

export default function SaveOrder({ invoice }: { invoice: string }) {
  useEffect(() => rememberOrder(invoice), [invoice]);
  return null;
}
