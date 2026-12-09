import type { Metadata } from 'next';
import AdminNav from '@/components/AdminNav';
import { getAdminSession } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: { default: 'Admin', template: '%s · Admin SÍENA' },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getAdminSession();
  return (
    <div className="min-h-screen bg-[#f5f5f7]">
      {session && <AdminNav email={session.email} />}
      {children}
    </div>
  );
}
