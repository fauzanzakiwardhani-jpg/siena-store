import fs from 'fs/promises';
import path from 'path';
import { UPLOAD_ROOT } from '@/lib/upload';

// Melayani file di public/uploads yang ditambahkan SETELAH build/start.
// (Di mode production, Next.js tidak melayani file baru di /public secara otomatis.)
// Di dev, file statis di /public tetap diprioritaskan oleh Next.js.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

export async function GET(_req: Request, { params }: { params: { path: string[] } }) {
  const segs = params.path;
  if (!segs || segs.length !== 2) return new Response('Not found', { status: 404 });
  const [kind, name] = segs;
  if (kind !== 'proofs' && kind !== 'qris') return new Response('Not found', { status: 404 });
  if (!/^[A-Za-z0-9._-]+\.(jpe?g|png|webp)$/i.test(name) || name.includes('..')) {
    return new Response('Not found', { status: 404 });
  }
  try {
    const buf = await fs.readFile(path.join(UPLOAD_ROOT, kind, name));
    const ext = name.split('.').pop()!.toLowerCase();
    return new Response(new Uint8Array(buf), {
      headers: {
        'Content-Type': MIME[ext],
        'Cache-Control': kind === 'qris' ? 'public, max-age=300' : 'private, max-age=3600',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
