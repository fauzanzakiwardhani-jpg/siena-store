import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/adminAuth';
import { handleError, jsonError } from '@/lib/http';
import { cleanText } from '@/lib/validation';
import { deleteUpload, saveImage } from '@/lib/upload';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const setting = await prisma.paymentSetting.findUnique({ where: { id: 1 } });
  return NextResponse.json({ setting });
}

export async function POST(req: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      return jsonError('Format permintaan tidak valid.');
    }
    const bankName = cleanText(form.get('bankName'), 50);
    const accountNumber = cleanText(form.get('accountNumber'), 30);
    const accountHolder = cleanText(form.get('accountHolder'), 80);
    const qrisPayloadRaw = cleanText(form.get('qrisPayload'), 1000);

    if (bankName.length < 2) return jsonError('Nama bank wajib diisi.');
    if (!/^[0-9][0-9 \-]{3,28}[0-9]$/.test(accountNumber)) return jsonError('Nomor rekening tidak valid (hanya angka).');
    if (accountHolder.length < 2) return jsonError('Nama pemilik rekening wajib diisi.');
    if (qrisPayloadRaw && !qrisPayloadRaw.startsWith('000201')) {
      return jsonError('String QRIS tidak valid (harus diawali kode 000201).');
    }

    const existing = await prisma.paymentSetting.findUnique({ where: { id: 1 } });
    let qrisImageUrl = existing?.qrisImageUrl ?? null;

    const qris = form.get('qris');
    let oldToDelete: string | null = null;
    if (qris instanceof File && qris.size > 0) {
      const newUrl = await saveImage(qris, 'qris');
      oldToDelete = qrisImageUrl;
      qrisImageUrl = newUrl;
    }

    const qrisPayload = qrisPayloadRaw || null;

    const setting = await prisma.paymentSetting.upsert({
      where: { id: 1 },
      update: { bankName, accountNumber, accountHolder, qrisImageUrl, qrisPayload },
      create: { id: 1, bankName, accountNumber, accountHolder, qrisImageUrl, qrisPayload },
    });
    if (oldToDelete && oldToDelete !== qrisImageUrl) await deleteUpload(oldToDelete);

    return NextResponse.json({ setting });
  } catch (e) {
    return handleError(e);
  }
}
