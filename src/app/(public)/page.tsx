import { prisma } from '@/lib/prisma';
import { getSoldMap } from '@/lib/sales';
import ProductGrid from '@/components/ProductGrid';
import { Reveal } from '@/components/MotionProvider';
import { ArrowDownRight } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [rows, soldMap] = await Promise.all([prisma.product.findMany({ orderBy: { id: 'asc' } }), getSoldMap()]);
  const products = rows.map(({ images: _, ...p }) => ({ ...p, sold: soldMap.get(p.id) ?? 0 }));
  return (
    <>
      <section className="siena-hero">
        <div className="hero-copy"><span className="eyebrow">Scent / 01 — 2024</span><h1><span>Leave</span><span>something</span><em>behind.</em></h1><p>Fragrance untuk momen yang menetap lebih lama dari kehadiran.</p><a href="#koleksi" className="hero-arrow pressable" aria-label="Lihat koleksi" data-testid="hero-collection-link"><ArrowDownRight size={25}/></a></div>
        <div className="hero-image-wrap"><img src={products.find((p) => p.name.toLowerCase().includes('blue lagoon'))?.imageUrl ?? products[0]?.imageUrl} alt="SÍENA fragrance" fetchPriority="high" decoding="async" /><span className="hero-image-label">Blue Lagoon<br/><small>Eau de Parfum / 50ml</small></span></div>
        <span className="hero-note">SÍENA / 001<br/>Objects of memory</span>
      </section>
      <div id="cerita" className="siena-marquee scroll-mt-28"><div>THE ART OF A LASTING IMPRESSION <span>✦</span> THE ART OF A LASTING IMPRESSION <span>✦</span></div></div>

      <section id="koleksi" className="collection-section mx-auto max-w-6xl scroll-mt-20 px-5 pb-24 pt-28">
        <Reveal className="mb-12"><span className="eyebrow">The collection / 04</span><h2 className="editorial-heading">Find your<br/><em>signature.</em></h2></Reveal>
        <ProductGrid products={products} />
      </section>
    </>
  );
}
