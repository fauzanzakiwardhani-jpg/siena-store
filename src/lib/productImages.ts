export const MAX_PRODUCT_IMAGES = 3;
/** Batas panjang satu gambar (Data URL) agar total request tetap kecil. */
export const MAX_IMAGE_CHARS = 600_000;

const VALID = /^(https?:\/\/|\/|data:image\/(jpeg|png|webp);base64,)/;

/** Ambil daftar slide dari body request. Null jika tidak valid. */
export function parseImages(input: unknown): string[] | null {
  if (!Array.isArray(input) || input.length < 1 || input.length > MAX_PRODUCT_IMAGES) return null;
  const list = input.map((v) => (typeof v === 'string' ? v.trim() : ''));
  return list.every((v) => v.length <= MAX_IMAGE_CHARS && VALID.test(v)) ? list : null;
}
