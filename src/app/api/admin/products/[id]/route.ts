import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/adminAuth';
import { jsonError, handleError } from '@/lib/http';
import { parseImages } from '@/lib/productImages';
import { parseScentFields } from '@/lib/scentCopy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const unauth = await requireAdminApi();
  if (unauth) return unauth;

  try {
    const id = Number(params.id);
    if (!Number.isInteger(id) || id <= 0) return jsonError('ID produk tidak valid.');

    const body = await req.json();
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const description = typeof body?.description === 'string' ? body.description.trim() : '';
    const images = parseImages(body?.images);
    const price = Number(body?.price);
    const stock = Number(body?.stock);
    const scent = parseScentFields(body);

    if (!name) return jsonError('Nama produk wajib diisi.');
    if (!images) return jsonError('Unggah 1 sampai 3 foto produk yang valid.');
    if (!Number.isInteger(price) || price < 0) return jsonError('Harga harus berupa angka bulat >= 0.');
    if (!Number.isInteger(stock) || stock < 0) return jsonError('Stok harus berupa angka bulat >= 0.');

    const product = await prisma.product.update({
      where: { id },
      data: { name, description, price, stock, images, imageUrl: images[0], ...scent },
    });

    return NextResponse.json({ product });
  } catch (e) {
    return handleError(e);
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const unauth = await requireAdminApi();
  if (unauth) return unauth;

  try {
    const id = Number(params.id);
    if (!Number.isInteger(id) || id <= 0) return jsonError('ID produk tidak valid.');

    // Cek apakah produk pernah dibeli pada transaksi
    const usedCount = await prisma.transactionItem.count({ where: { productId: id } });
    if (usedCount > 0) {
      return jsonError('Produk sudah tercatat di riwayat pesanan dan tidak bisa dihapus. Ubah stok menjadi 0 saja.', 400);
    }

    await prisma.product.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}
