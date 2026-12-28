import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

function InstagramLogo() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      style={{ display: 'inline-block', flexShrink: 0 }}
    >
      <defs>
        <radialGradient id="siena-ig-grad" cx="30%" cy="107%" r="150%">
          <stop offset="0%" stopColor="#fdf497" />
          <stop offset="5%" stopColor="#fdf497" />
          <stop offset="45%" stopColor="#fd5949" />
          <stop offset="60%" stopColor="#d6249f" />
          <stop offset="90%" stopColor="#285AEB" />
        </radialGradient>
      </defs>
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" fill="url(#siena-ig-grad)" />
      <rect
        width="15"
        height="15"
        x="4.5"
        y="4.5"
        rx="3.5"
        ry="3.5"
        stroke="#ffffff"
        strokeWidth="1.8"
      />
      <path
        d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"
        stroke="#ffffff"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="17.5" cy="6.5" r="1.1" fill="#ffffff" />
    </svg>
  );
}

function TikTokLogo() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      style={{ display: 'inline-block', flexShrink: 0 }}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" fill="#000000" />
      <path
        d="M14.1 6.2c.5.9 1.4 1.5 2.4 1.7v2.1c-.9 0-1.8-.3-2.5-.8v4.3a3.7 3.7 0 1 1-3.2-3.7v2.1a1.6 1.6 0 1 0 1.1 1.5V6.2h2.2z"
        fill="#25F4EE"
        transform="translate(-0.45, -0.45)"
      />
      <path
        d="M14.1 6.2c.5.9 1.4 1.5 2.4 1.7v2.1c-.9 0-1.8-.3-2.5-.8v4.3a3.7 3.7 0 1 1-3.2-3.7v2.1a1.6 1.6 0 1 0 1.1 1.5V6.2h2.2z"
        fill="#FE2C55"
        transform="translate(0.45, 0.45)"
      />
      <path
        d="M14.1 6.2c.5.9 1.4 1.5 2.4 1.7v2.1c-.9 0-1.8-.3-2.5-.8v4.3a3.7 3.7 0 1 1-3.2-3.7v2.1a1.6 1.6 0 1 0 1.1 1.5V6.2h2.2z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export default function PublicFooter() {
  return (
    <footer className="public-footer">
      <div className="footer-inner">
        <div>
          <span className="eyebrow">The scent of staying</span>
          <h2>
            Temukan
            <br />
            <em>SÍENA</em>
          </h2>
          <p className="footer-copy">
            Fragrance untuk momen yang menetap lebih lama dari kehadiran.
          </p>
        </div>
        <div className="footer-links">
          <span className="eyebrow">Temukan SÍENA</span>
          <a
            href="https://www.instagram.com/sienaperfume.id"
            target="_blank"
            rel="noreferrer"
            data-testid="instagram-link"
          >
            <InstagramLogo /> Instagram <ArrowUpRight size={15} />
          </a>
          <a
            href="https://www.tiktok.com/@sienaperfume.id"
            target="_blank"
            rel="noreferrer"
            data-testid="tiktok-link"
          >
            <TikTokLogo /> TikTok <ArrowUpRight size={15} />
          </a>
          <Link href="/#koleksi" data-testid="footer-collection-link">
            Koleksi <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} SÍENA Perfume</span>
        <span>Made for memories that linger.</span>
      </div>
    </footer>
  );
}
