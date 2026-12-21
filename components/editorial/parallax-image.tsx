'use client';

import Image from 'next/image';
import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { cn } from '@/lib/utils';

/** Photographie en couleur, dévoilée progressivement au défilement, cadre or décalé, léger parallaxe (désactivé si mouvement réduit). */
export function ParallaxImage({ src, alt, caption, className, aspect = 'aspect-[4/5]', priority = false, position = '50% 30%' }: {
  src: string; alt: string; caption?: string; className?: string; aspect?: string; priority?: boolean; position?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], ['-6%', '6%']);
  return (
    <figure ref={ref} className={cn('relative', className)}>
      <div aria-hidden className="absolute -bottom-4 -right-4 h-full w-full border border-gold/70" />
      <motion.div
        className={cn('relative overflow-hidden bg-navy/10', aspect)}
        initial={reduce ? false : { clipPath: 'inset(0 0 100% 0)' }}
        whileInView={reduce ? undefined : { clipPath: 'inset(0 0 0% 0)' }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
      >
        <motion.div className="absolute -inset-[7%]" style={reduce ? undefined : { y }}>
          <Image src={src} alt={alt} fill priority={priority} sizes="(max-width: 1024px) 90vw, 40vw" className="object-cover" style={{ objectPosition: position }} />
        </motion.div>
      </motion.div>
      {caption ? <figcaption className="legend mt-6">{caption}</figcaption> : null}
    </figure>
  );
}
