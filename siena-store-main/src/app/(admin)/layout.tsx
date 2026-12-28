import type { Metadata } from 'next';
import AdminShell from '@/components/admin/AdminShell';
import { getAdminSession } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: { default: 'Admin', template: '%s · Admin SÍENA' },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getAdminSession();
  // Halaman login: tanpa sidebar
  if (!session) return <div className="min-h-screen bg-[#f4f5fb]">{children}</div>;
  return <AdminShell email={session.email}>{children}</AdminShell>;
}
