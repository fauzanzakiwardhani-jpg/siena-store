export type ScentCopy = { vibe: string; top: string[]; middle: string[]; base: string[]; performance: string; closing: string };

const COPY: Record<string, ScentCopy> = {
  'blue lagoon': { vibe: 'Fresh • Fruity • Citrus • Aquatic', top: ['Black Currant', 'Orange', 'Citron', 'Mint', 'Coriander', 'Grapefruit'], middle: ['Apricot', 'Basil', 'Rose', 'Violet Leaf'], base: ['Fig', 'Dates', 'Amberwood'], performance: 'Concentration: Eau de Parfum · Longevity: 6–8 Hours', closing: 'Siena Blue Lagoon — untuk kamu yang ingin membawa kesegaran ke setiap momen. Perpaduan citrus freshness, fruity sweetness, dan warm woody character yang menciptakan kesan fresh, effortless, dan memorable. A scent that feels like an endless escape.' },
  impression: { vibe: 'Fruity • Citrus • Woody • Sweet', top: ['Mandarin', 'Pineapple', 'Granny Smith Apple'], middle: ['Cedarwood', 'Oakmoss', 'Vanilla'], base: ['Caramel', 'Dry Woods', 'Ambergris', 'Musk'], performance: 'Concentration: Eau de Parfum · Longevity: 6–8 Hours', closing: 'Siena Impression — untuk kamu yang ingin meninggalkan kesan lebih dari sekadar kehadiran. Perpaduan fruity sweetness dan warm woody character yang membuat setiap momen terasa lebih memorable. Not just a fragrance, but an impression that stays.' },
  presence: { vibe: 'Fresh • Clean • Citrus • Floral • Amber Woody • Earthy • Modern', top: ['Bergamot Calabria'], middle: ['Orange Blossom — Bunga Jeruk'], base: ['Ambrofix™ — Modern Amber Woody', 'Patchouli'], performance: 'Concentration: Eau de Parfum · Longevity: 6–8 Hours', closing: 'Siena Presence — buat kamu yang nggak perlu terlalu banyak effort buat stand out. Just show up, and let your presence speak.' },
  'love touch': { vibe: 'Floral • Sweet • Soft • Warm • Musky • Woody • Sensual', top: ['Bergamot', 'Orange Blossom'], middle: ['Tuberose', 'Indian Jasmine'], base: ['Vanilla', 'White Musk', 'Cedarwood'], performance: 'Concentration: Eau de Parfum · Longevity: 6–8 Hours', closing: 'Siena Love Touch — wangi yang soft di awal, makin intimate di kulit, dan meninggalkan kesan yang susah dilupakan. A little sweet, a little sensual, and totally unforgettable.' },
};

export function getScentCopy(name: string): ScentCopy | null {
  const key = name.replace(/^SÍENA\s+/i, '').trim().toLowerCase();
  return COPY[key] ?? null;
}

/** Nama kolom komposisi aroma di tabel Product. */
export const SCENT_KEYS = ['scentVibe', 'topNotes', 'middleNotes', 'baseNotes', 'performance', 'closing'] as const;
export type ScentFields = Record<(typeof SCENT_KEYS)[number], string>;

export function emptyScentFields(): ScentFields {
  return { scentVibe: '', topNotes: '', middleNotes: '', baseNotes: '', performance: '', closing: '' };
}

/** Ambil isian aroma dari body request admin. */
export function parseScentFields(body: any): ScentFields {
  const out = emptyScentFields();
  for (const key of SCENT_KEYS) {
    const v = body?.[key];
    if (typeof v === 'string') out[key] = v.trim().slice(0, 600);
  }
  return out;
}

/** Isian form: data dari database, atau teks bawaan untuk 4 produk awal. */
export function toScentFields(p: ScentFields & { name: string }): ScentFields {
  const out = emptyScentFields();
  if (SCENT_KEYS.some((k) => p[k])) {
    for (const k of SCENT_KEYS) out[k] = p[k];
    return out;
  }
  const c = getScentCopy(p.name);
  if (!c) return out;
  return {
    scentVibe: c.vibe,
    topNotes: c.top.join(', '),
    middleNotes: c.middle.join(', '),
    baseNotes: c.base.join(', '),
    performance: c.performance,
    closing: c.closing,
  };
}

/** Data untuk halaman produk. Null jika produk belum punya komposisi aroma. */
export function resolveScent(p: ScentFields & { name: string }): ScentCopy | null {
  const f = toScentFields(p);
  if (!SCENT_KEYS.some((k) => f[k])) return null;
  const list = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);
  return {
    vibe: f.scentVibe,
    top: list(f.topNotes),
    middle: list(f.middleNotes),
    base: list(f.baseNotes),
    performance: f.performance,
    closing: f.closing,
  };
}
