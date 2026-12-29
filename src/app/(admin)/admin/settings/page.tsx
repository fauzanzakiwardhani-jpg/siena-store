import TestEmail from '@/components/TestEmail';
import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import { requireAdminPage } from '@/lib/adminAuth';
import SettingsForm from '@/components/SettingsForm';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Pengaturan Pembayaran' };

export default async function SettingsPage() {
  await requireAdminPage();
  const s = await prisma.paymentSetting.findUnique({ where: { id: 1 } });
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-5 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Pengaturan Pembayaran</h1>
      <p className="text-sm text-mute">Data ini ditampilkan kepada pembeli di halaman pembayaran.</p>
      <SettingsForm
        initial={{
          bankName: s?.bankName ?? '',
          accountNumber: s?.accountNumber ?? '',
          accountHolder: s?.accountHolder ?? '',
          qrisImageUrl: s?.qrisImageUrl ?? null,
          qrisPayload: s?.qrisPayload ?? '',
        }}
      />
      <TestEmail />
    </main>
  );
}
