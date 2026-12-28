import type { Metadata, Viewport } from 'next';
import './globals.css';
import './siena.css';
import './motion.css';

export const metadata: Metadata = {
  title: { default: 'SÍENA — Objects of memory', template: '%s · SÍENA' },
  description: 'SÍENA fragrance — scent for the moments that stay.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
