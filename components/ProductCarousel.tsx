'use client';

import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function ProductCarousel({ images, name, soldOut }: { images: string[]; name: string; soldOut?: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const many = images.length > 1;

  function go(i: number) {
    const el = track.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
  }

  const arrow = 'absolute top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-black shadow';

  return (
    <div className="mx-auto w-full max-w-[520px]" role="region" aria-roledescription="carousel" aria-label={`Foto ${name}`}>
      <div className="relative overflow-hidden rounded-[28px] shadow-[0_30px_70px_-35px_rgba(0,0,0,.45)]">
        <div
          ref={track}
          tabIndex={many ? 0 : -1}
          onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {images.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={src} alt={many ? `${name}, foto ${i + 1} dari ${images.length}` : name}
              className={`aspect-[4/5] w-full flex-none snap-center object-cover ${soldOut ? 'opacity-60 grayscale' : ''}`} />
          ))}
        </div>

        {many && (
          <>
            <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium tabular-nums text-white">
              {index + 1}/{images.length}
            </span>
            {index > 0 && (
              <button type="button" onClick={() => go(index - 1)} aria-label="Foto sebelumnya" className={`${arrow} left-3`}>
                <ChevronLeft size={20} />
              </button>
            )}
            {index < images.length - 1 && (
              <button type="button" onClick={() => go(index + 1)} aria-label="Foto berikutnya" className={`${arrow} right-3`}>
                <ChevronRight size={20} />
              </button>
            )}
          </>
        )}
      </div>

      {many && (
        <div className="mt-3 flex justify-center">
          {images.map((_, i) => (
            <button key={i} type="button" onClick={() => go(i)} aria-label={`Lihat foto ${i + 1}`} aria-current={i === index} className="grid h-6 w-5 place-items-center">
              <span className={`h-2 w-2 rounded-full ${i === index ? 'bg-ink' : 'bg-black/20'}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
