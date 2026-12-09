import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

export default function PublicFooter() {
  return <footer className="public-footer">
      <div className="footer-inner">
      <div><span className="eyebrow">The scent of staying</span><h2>Temukan<br /><em>SÍENA</em></h2><p className="footer-copy">Fragrance untuk momen yang menetap lebih lama dari kehadiran.</p></div>
      <div className="footer-links"><span className="eyebrow">Temukan SÍENA</span><a href="https://www.instagram.com/sienaperfume.id" target="_blank" rel="noreferrer" data-testid="instagram-link"><span className="social-mark">◎</span> Instagram <ArrowUpRight size={15} /></a><a href="https://www.tiktok.com/@sienaperfume.id" target="_blank" rel="noreferrer" data-testid="tiktok-link"><span className="tiktok-mark">♪</span> TikTok <ArrowUpRight size={15} /></a><Link href="/#koleksi" data-testid="footer-collection-link">Koleksi <ArrowUpRight size={15} /></Link></div>
    </div>
    <div className="footer-bottom"><span>© {new Date().getFullYear()} SÍENA Perfume</span><span>Made for memories that linger.</span></div>
  </footer>;
}