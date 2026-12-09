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