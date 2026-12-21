'use client';

import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

import type { GalleryView } from '@/lib/gallery';

const ease = [0.22, 1, 0.36, 1] as const;

export function GalleryScene({ items, illustrative }: { items: GalleryView[]; illustrative: boolean }) {
  const shown = items.slice(0, 5);
  return (
    <section className="bg-white py-24 md:py-36" aria-label="Galerie">
      <div className="container-editorial">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <div className="flex items-center gap-5">
              <span aria-hidden className="rule-gold w-24" />
              <p className="legend">Galerie photographique</p>
            </div>
            <h2 className="mt-8 font-serif text-4xl leading-[1.08] text-ink md:text-6xl">
              Une personnalité, une institution, en images.
            </h2>
            {illustrative ? <p className="mt-4 text-sm text-steel">Photographies du dossier de départ, en attendant la galerie complète.</p> : null}
          </div>
          <Link
            href="/galerie"
            className="group inline-flex items-center gap-3 text-sm font-medium text-ink transition-colors hover:text-royal"
          >
            Ouvrir la galerie
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>

        <div className="mt-14 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {shown.map(({ src, alt, caption }, i) => (
            <motion.div
              key={src}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.8, delay: i * 0.08, ease }}
              className={
                i === 0
                  ? 'relative aspect-square overflow-hidden md:col-span-2 md:row-span-2 md:aspect-auto'
                  : 'relative aspect-square overflow-hidden'
              }
            >
              <Image
                src={src}
                alt={alt}
                fill
                sizes="(max-width: 768px) 45vw, 25vw"
                className="object-cover transition-all duration-700"
              />
              {caption ? <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy/80 to-transparent p-4 text-xs leading-snug text-white">{caption}</span> : null}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
