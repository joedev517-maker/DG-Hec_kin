'use client';

import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { KIND_LABEL, type TimelineItem } from '@/lib/biography';
import { cn } from '@/lib/utils';

/**
 * Chronologie animée : un fil or se « trace » au défilement, chaque étape apparaît à son tour.
 * Les étapes dont la date ou l'intitulé reste à confirmer sont signalées explicitement.
 */
export function Timeline({ items, dark = false }: { items: TimelineItem[]; dark?: boolean }) {
  const ref = useRef<HTMLOListElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 75%', 'end 60%'] });
  const grow = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);

  return (
    <div>
      <ol ref={ref} className="relative ml-3 md:ml-0">
        <span aria-hidden className={cn('absolute bottom-0 left-0 top-2 w-px md:left-[10.5rem]', dark ? 'bg-white/15' : 'bg-navy/15')} />
        <motion.span aria-hidden className="timeline-line absolute left-0 top-2 w-px md:left-[10.5rem]" style={reduce ? { height: '100%' } : { height: grow }} />
        {items.map((it, i) => (
          <motion.li
            key={`${i}-${it.title}`}
            initial={reduce ? false : { opacity: 0, y: 22 }}
            whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="relative grid gap-1 pb-12 pl-8 md:grid-cols-[10.5rem_1fr] md:gap-0 md:pl-0"
          >
            <span aria-hidden className={cn('absolute -left-[5px] top-2 h-[11px] w-[11px] rounded-full border-2 border-gold md:left-[10.5rem] md:-ml-[5px]', dark ? 'bg-navy' : 'bg-white')} />
            <p className={cn('font-serif text-xl md:pr-10 md:text-right md:text-2xl', dark ? 'text-gold' : 'text-royal')}>
              {it.period || <span className={cn('text-base italic', dark ? 'text-mist/60' : 'text-steel')}>Date à confirmer</span>}
            </p>
            <div className="md:pl-10">
              <p className={cn('legend !text-[0.7rem]', dark && '!text-gold/80')}>{KIND_LABEL[it.kind]}</p>
              <h3 className={cn('mt-1 font-serif text-2xl leading-snug', dark ? 'text-white' : 'text-ink')}>{it.title}</h3>
              {it.organization ? <p className={cn('mt-1 text-base', dark ? 'text-mist/85' : 'text-ink/75')}>{it.organization}</p> : null}
              {it.description ? <p className={cn('mt-2 max-w-xl text-[0.95rem] leading-relaxed', dark ? 'text-mist/70' : 'text-steel')}>{it.description}</p> : null}
              {it.toConfirm && it.period ? (
                <p className={cn('mt-2 inline-block border px-2 py-0.5 text-xs', dark ? 'border-gold/50 text-gold' : 'border-brand/40 text-brand')}>Intitulé ou date à confirmer</p>
              ) : null}
            </div>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}
