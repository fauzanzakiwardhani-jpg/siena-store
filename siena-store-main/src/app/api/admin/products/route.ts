import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/adminAuth';
import { jsonError, handleError } from '@/lib/http';
import { parseImages } from '@/lib/productImages';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const unauth = await requireAdminApi();
  if (unauth) return unauth;

  try {
    const products = await prisma.product.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ products });
  } catch (e) {
    return handleError(e);
  }
}

export async function POST(req: Request) {
  const unauth = await requireAdminApi();
  if (unauth) return unauth;

  try {
    const body = await req.json();
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const description = typeof body?.description === 'string' ? body.description.trim() : '';
    const images = parseImages(body?.images);
    const price = Number(body?.price);
    const stock = Number(body?.stock);

    if (!name) return jsonError('Nama produk wajib diisi.');
    if (!images) return jsonError('Unggah 1 sampai 3 foto produk yang valid.');
    if (!Number.isInteger(price) || price < 0) return jsonError('Harga harus berupa angka bulat >= 0.');
    if (!Number.isInteger(stock) || stock < 0) return jsonError('Stok harus berupa angka bulat >= 0.');

    const product = await prisma.product.create({
      data: { name, description, price, stock, images, imageUrl: images[0] },
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (e) {
    return handleError(e);
  }
}
