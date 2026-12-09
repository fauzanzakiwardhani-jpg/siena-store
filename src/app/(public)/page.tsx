import { prisma } from '@/lib/prisma';
import ProductGrid from '@/components/ProductGrid';
import { Reveal } from '@/components/MotionProvider';
import { ArrowDownRight } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const products = await prisma.product.findMany({ orderBy: { id: 'asc' } });
  return (
    <>
      <section className="siena-hero">
        <div className="hero-copy"><span className="eyebrow">Scent / 01 — 2024</span><h1><Reveal><span>Leave</span></Reveal><Reveal delay={.08}><span>something</span></Reveal><Reveal delay={.16}><em>behind.</em></Reveal></h1><p>Fragrance untuk momen yang menetap lebih lama dari kehadiran.</p><a href="#koleksi" className="hero-arrow pressable" aria-label="Lihat koleksi" data-testid="hero-collection-link"><ArrowDownRight size={25}/></a></div>
        <Reveal className="hero-image-wrap"><img src={products.find((p) => p.name.toLowerCase().includes('blue lagoon'))?.imageUrl ?? products[0]?.imageUrl} alt="SÍENA fragrance" /><span className="hero-image-label">Blue Lagoon<br/><small>Eau de Parfum / 50ml</small></span></Reveal>
        <span className="hero-note">SÍENA / 001<br/>Objects of memory</span>
      </section>
      <div className="siena-marquee"><div>THE ART OF A LASTING IMPRESSION <span>✦</span> THE ART OF A LASTING IMPRESSION <span>✦</span></div></div>

      <section id="koleksi" className="collection-section mx-auto max-w-6xl scroll-mt-20 px-5 pb-24 pt-28">
        <Reveal className="mb-12"><span className="eyebrow">The collection / 04</span><h2 className="editorial-heading">Find your<br/><em>signature.</em></h2></Reveal>
        <ProductGrid products={products} />
      </section>
    </>
  );
}
