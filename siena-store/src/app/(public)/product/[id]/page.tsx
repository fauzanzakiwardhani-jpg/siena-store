import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { formatRupiah } from '@/lib/format';
import { splitDescription } from '@/lib/types';
import AddToCartPanel from '@/components/AddToCartPanel';
import ProductGrid from '@/components/ProductGrid';
import { Reveal } from '@/components/MotionProvider';
import { getScentCopy } from '@/lib/scentCopy';
import { getSoldMap } from '@/lib/sales';

export const dynamic = 'force-dynamic';

async function getProduct(idStr: string) {
  const id = Number(idStr);
  if (!Number.isInteger(id) || id < 1) return null;
  return prisma.product.findUnique({ where: { id } });
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const p = await getProduct(params.id);
  return { title: p ? p.name : 'Produk tidak ditemukan' };
}

export default async function ProductPage({ params }: { params: { id: string } }) {
  const p = await getProduct(params.id);
  if (!p) notFound();
  const { tagline, rest } = splitDescription(p.description);
  const scent = getScentCopy(p.name);
  const soldMap = await getSoldMap();
  const sold = soldMap.get(p.id) ?? 0;
  const others = (await prisma.product.findMany({ where: { id: { not: p.id } }, orderBy: { id: 'asc' } }))
    .map((o) => ({ ...o, sold: soldMap.get(o.id) ?? 0 }));

  return (
    <div className="mx-auto max-w-7xl px-5 pb-20 pt-8 sm:px-8">
      <Link href="/" className="mb-10 inline-flex min-h-11 items-center gap-2 text-sm text-mute hover:text-ink" data-testid="back-home-button">← Kembali ke Beranda</Link>
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-mute">
        <Link href="/" className="hover:text-ink">Beranda</Link> <span aria-hidden>/</span>{' '}
        <Link href="/#koleksi" className="hover:text-ink">Koleksi</Link> <span aria-hidden>/</span>{' '}
        <span className="text-ink">{p.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
        <div className="lg:sticky lg:top-24 lg:self-start">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.imageUrl} alt={p.name} className={`aspect-[16/10] w-full rounded-[28px] object-cover shadow-[0_30px_70px_-35px_rgba(0,0,0,.45)] ${p.stock <= 0 ? 'opacity-60 grayscale' : ''}`} />
        </div>

        <Reveal>
          {tagline && <p className="text-sm font-medium text-mute">{tagline}</p>}
          <h1 className="mt-1 text-[clamp(2rem,5vw,3.25rem)] font-semibold leading-[1.05] tracking-[-.03em]">{p.name}</h1>
          <p className="mt-4 text-2xl font-semibold tabular-nums tracking-tight">{formatRupiah(p.price)}</p>
          <p className={`mt-1 text-sm ${p.stock <= 0 ? 'text-red-600' : p.stock <= 5 ? 'text-amber-700' : 'text-mute'}`}>
            {p.stock <= 0 ? 'Stok habis' : p.stock <= 5 ? `Stok tinggal ${p.stock}` : 'Stok tersedia'}
            {sold > 0 && <span className="text-mute" data-testid="sold-count"> · Terjual {new Intl.NumberFormat('id-ID').format(sold)}</span>}
          </p>

          <p className="mt-6 text-[17px] leading-relaxed text-mute">{rest}</p>

          <div className="mt-8"><AddToCartPanel product={{ id: p.id, name: p.name, description: p.description, price: p.price, stock: p.stock, imageUrl: p.imageUrl }} /></div>

        </Reveal>
      </div>

      {scent && <Reveal className="scent-composition">
        <div><span className="eyebrow">The composition</span><h2 className="composition-title">Notes that<br/><em>linger.</em></h2><p className="scent-vibe">{scent.vibe}</p></div>
        <div className="scent-notes"><Note label="Top notes" values={scent.top}/><Note label="Middle notes" values={scent.middle}/><Note label="Base notes" values={scent.base}/><p className="performance">{scent.performance}</p><p className="scent-closing">{scent.closing}</p><p className="fine-print">Ketahanan parfum dapat berbeda pada setiap individu, tergantung jenis kulit, aktivitas, dan kondisi lingkungan.</p></div>
      </Reveal>}

      <section className="mt-20">
        <h2 className="mb-6 text-2xl font-semibold tracking-[-.02em]">Wangi lainnya</h2>
        <ProductGrid products={others} />
      </section>
    </div>
  );
}

function Note({ label, values }: { label: string; values: string[] }) { return <div className="note-row"><span>{label}</span><strong>{values.join(' · ')}</strong></div>; }
