import { MAX_IMAGE_CHARS } from './productImages';

/** Potong tengah ke rasio 4:5 (maks. 1080×1350) lalu kompres jadi JPEG. Jalan di browser. */
export async function cropTo4x5(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => {
      throw new Error(`"${file.name}" tidak bisa dibaca. Gunakan JPG, PNG, atau WEBP.`);
    });

    const sw = Math.min(img.naturalWidth, img.naturalHeight * 0.8);
    const sh = sw / 0.8;
    const sx = (img.naturalWidth - sw) / 2;
    const sy = (img.naturalHeight - sh) / 2;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Browser tidak mendukung pemrosesan gambar.');

    for (let width = Math.min(1080, Math.round(sw)); width >= 1; width = Math.floor(width * 0.8)) {
      canvas.width = width;
      canvas.height = Math.round(width * 1.25);
      ctx.fillStyle = '#fff'; // latar putih untuk PNG transparan
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
      const out = canvas.toDataURL('image/jpeg', 0.82);
      if (out.length <= MAX_IMAGE_CHARS) return out;
    }
    throw new Error('Gambar tidak bisa dikompres.');
  } finally {
    URL.revokeObjectURL(url);
  }
}
