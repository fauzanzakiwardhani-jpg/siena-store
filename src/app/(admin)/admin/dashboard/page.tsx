import type { Metadata } from 'next';
import { requireAdminPage } from '@/lib/adminAuth';
import DashboardClient from '@/components/DashboardClient';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Dashboard Transaksi' };

export default async function DashboardPage({ searchParams }: { searchParams: { invoice?: string } }) {
  await requireAdminPage(); // validasi sesi ulang di sisi server
  const invoice = typeof searchParams.invoice === 'string' ? searchParams.invoice.slice(0, 40) : '';
  return <DashboardClient initialInvoice={invoice} />;
}
