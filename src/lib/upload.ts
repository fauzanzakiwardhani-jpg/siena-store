import { randomUUID } from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { MAX_UPLOAD_BYTES } from './constants';
import { HttpError } from './http';

export type UploadKind = 'proofs' | 'qris';
export const UPLOAD_ROOT = path.join(process.cwd(), 'public', 'uploads');

type ImgType = 'jpg' | 'png' | 'webp';

function detectType(buf: Buffer): ImgType | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp';
  return null;
}

const EXT_TO_TYPE: Record<string, ImgType> = { jpg: 'jpg', jpeg: 'jpg', png: 'png', webp: 'webp' };

/**
 * Validasi (ekstensi + magic bytes + ukuran ≤ 2MB) lalu simpan dengan nama UUID acak.
 * Return URL publik, mis. /uploads/proofs/<uuid>.jpg
 */
export async function saveImage(file: File, kind: UploadKind): Promise<string> {
  if (!file || file.size === 0) throw new HttpError(400, 'File gambar wajib diunggah.');
  if (file.size > MAX_UPLOAD_BYTES) throw new HttpError(400, 'Ukuran file maksimal 2MB.');

  const ext = (file.name.split('.').pop() ?? '').toLowerCase();
  const declared = EXT_TO_TYPE[ext];
  if (!declared) throw new HttpError(400, 'Format file harus JPG, PNG, atau WEBP.');

  const buf = Buffer.from(await file.arrayBuffer());
  if (buf.length > MAX_UPLOAD_BYTES) throw new HttpError(400, 'Ukuran file maksimal 2MB.');
  const real = detectType(buf);
  if (!real || real !== declared) throw new HttpError(400, 'Isi file bukan gambar JPG, PNG, atau WEBP yang valid.');

  const dir = path.join(UPLOAD_ROOT, kind);
  await fs.mkdir(dir, { recursive: true });
  const name = `${randomUUID()}.${real}`;
  await fs.writeFile(path.join(dir, name), buf);
  return `/uploads/${kind}/${name}`;
}

/** Hapus file upload (aman terhadap path traversal; file default-* tidak pernah dihapus). */
export async function deleteUpload(url: string | null | undefined): Promise<void> {
  if (!url) return;
  const m = /^\/uploads\/(proofs|qris)\/([A-Za-z0-9._-]+)$/.exec(url);
  if (!m || m[2].startsWith('default-')) return;
  try {
    await fs.unlink(path.join(UPLOAD_ROOT, m[1], m[2]));
  } catch {
    /* sudah tidak ada */
  }
}
