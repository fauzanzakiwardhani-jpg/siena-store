import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/adminAuth';
import { jsonError, handleError } from '@/lib/http';
import { parseImages } from '@/lib/productImages';
import { parseScentFields } from '@/lib/scentCopy';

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
    const scent = parseScentFields(body);

    if (!name) return jsonError('Nama produk wajib diisi.');
    if (!images) return jsonError('Unggah 1 sampai 3 foto produk yang valid.');
    if (!Number.isInteger(price) || price < 0) return jsonError('Harga harus berupa angka bulat >= 0.');
    if (!Number.isInteger(stock) || stock < 0) return jsonError('Stok harus berupa angka bulat >= 0.');

    const create = () =>
      prisma.product.create({ data: { name, description, price, stock, images, imageUrl: images[0], ...scent } });
    const product = await create().catch(async (e) => {
      if (e?.code !== 'P2002') throw e;
      // Seed memakai ID manual, jadi penomoran otomatis tertinggal: samakan lalu coba lagi.
      await prisma.$executeRawUnsafe(
        `SELECT setval(pg_get_serial_sequence('"Product"', 'id'), (SELECT COALESCE(MAX(id), 0) + 1 FROM "Product"), false)`
      );
      return create();
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (e: any) {
    // Halaman ini khusus admin, jadi kode error database aman ditampilkan.
    if (e?.code) {
      console.error('[api] produk:', e);
      return jsonError(`Gagal menyimpan produk (kode ${e.code}).`, 500);
    }
    return handleError(e);
  }
}
