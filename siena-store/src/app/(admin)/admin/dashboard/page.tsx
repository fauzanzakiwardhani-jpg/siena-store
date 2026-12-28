import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireAdminPage } from '@/lib/adminAuth';
import OverviewClient from '@/components/admin/OverviewClient';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Dashboard' };

export default async function DashboardPage({ searchParams }: { searchParams: { invoice?: string } }) {
  await requireAdminPage();
  // Tautan lama dari notifikasi (/admin/dashboard?invoice=…) diarahkan ke halaman Transaksi.
  if (typeof searchParams.invoice === 'string' && searchParams.invoice) {
    redirect(`/admin/transactions?invoice=${encodeURIComponent(searchParams.invoice.slice(0, 40))}`);
  }
  return <OverviewClient />;
}
