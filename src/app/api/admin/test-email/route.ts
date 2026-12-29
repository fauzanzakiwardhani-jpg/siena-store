import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/adminAuth';
import { sendTestEmail } from '@/lib/notificationService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST() {
  const denied = await requireAdminApi();
  if (denied) return denied;
  return NextResponse.json(await sendTestEmail());
}
