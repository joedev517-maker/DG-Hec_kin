'use client';

import Image from 'next/image';
import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import { GALLERY_CATEGORIES } from '@/lib/site';

import type { GalleryView } from '@/lib/gallery';

export function GalleryBrowser({ items }: { items: GalleryView[] }) {
  const present = new Set(items.map((i) => i.category));
  const ordered = [...GALLERY_CATEGORIES.filter((c) => present.has(c)), ...Array.from(present).filter((c) => !(GALLERY_CATEGORIES as readonly string[]).includes(c))];
  const CATEGORIES = ['Tout', ...ordered];
  const [category, setCategory] = useState<string>('Tout');
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const visible = items.filter(
    (i) => category === 'Tout' || i.category === category
  );

  const close = useCallback(() => setOpenIndex(null), []);
  const prev = useCallback(
    () => setOpenIndex((v) => (v === null ? v : (v - 1 + visible.length) % visible.length)),
    [visible.length]
  );
  const next = useCallback(
    () => setOpenIndex((v) => (v === null ? v : (v + 1) % visible.length)),
    [visible.length]
  );

  useEffect(() => {
    if (openIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [openIndex, close, prev, next]);

  const current = openIndex === null ? null : visible[openIndex];

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      /* plein écran indisponible sur cet appareil : la visionneuse reste en grand format */
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-3" role="tablist" aria-label="Catégories">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            role="tab"
            aria-selected={category === c}
            onClick={() => setCategory(c)}
            className={`btn min-h-[2.75rem] px-5 py-2 ${
              category === c
                ? 'border-ink bg-navy text-white'
                : 'border-black/15 text-steel hover:border-ink hover:text-ink'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="mt-12 border border-black/10 bg-mist px-8 py-16 text-center">
          <h2 className="font-serif text-2xl text-ink">Aucune image dans cette catégorie</h2>
          <p className="mx-auto mt-3 max-w-md text-sm text-steel">
            Les photographies officielles seront publiées ici depuis l’espace
            d’administration.
          </p>
        </div>
      ) : (
        <div className="mt-12 grid grid-flow-dense auto-rows-[240px] grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {visible.map((item, i) => (
            <motion.button
              key={item.src}
              type="button"
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.7, delay: (i % 3) * 0.08, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => setOpenIndex(i)}
              className={`group relative overflow-hidden bg-navy/5 text-left ${['lg:col-span-4 lg:row-span-2','lg:col-span-2','lg:col-span-2','lg:col-span-3','lg:col-span-3','lg:col-span-6'][i % 6]}`}
              aria-label={`Agrandir : ${item.alt}`}
            >
              <Image
                src={item.src}
                alt={item.alt}
                fill
                sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 30vw"
                className="object-cover transition-all duration-700 group-hover:scale-[1.03]"
              />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy/70 to-transparent p-4 text-sm text-white transition-opacity duration-500 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-visible:opacity-100">
                {item.category}
              </span>
            </motion.button>
          ))}
        </div>
      )}

      <AnimatePresence>
        {current && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-navy/95 p-4 md:p-12"
            role="dialog"
            aria-modal="true"
            aria-label="Visionneuse d’images"
            onClick={close}
          >
            <button
              type="button"
              onClick={close}
              className="btn-icon btn-icon-light absolute right-5 top-5"
              aria-label="Fermer"
            >
              <X className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); void toggleFullscreen(); }}
              className="btn-icon btn-icon-light absolute right-20 top-5"
              aria-label="Afficher en plein écran"
            >
              <Maximize2 className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); prev(); }}
              className="btn-icon btn-icon-light absolute left-3 top-1/2 -translate-y-1/2 md:left-8"
              aria-label="Image précédente"
            >
              <ChevronLeft className="h-8 w-8" />
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); next(); }}
              className="btn-icon btn-icon-light absolute right-3 top-1/2 -translate-y-1/2 md:right-8"
              aria-label="Image suivante"
            >
              <ChevronRight className="h-8 w-8" />
            </button>

            <motion.figure
              key={current.src}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="relative max-h-full w-full max-w-5xl"
              onClick={(e) => e.stopPropagation()}
              onPanEnd={(_, info) => {
                if (info.offset.x > 60) prev();
                else if (info.offset.x < -60) next();
              }}
              style={{ touchAction: 'pan-y' }}
            >
              <div className="relative aspect-[4/3] max-h-[78vh] w-full overflow-hidden">
                <Image
                  src={current.src}
                  alt={current.alt}
                  fill
                  sizes="90vw"
                  className="object-contain"
                />
              </div>
              <figcaption className="mt-4 text-center text-sm text-white/70">
                {current.caption || current.alt} — {current.category}
              </figcaption>
            </motion.figure>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
