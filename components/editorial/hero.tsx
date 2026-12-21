'use client';

import Image from 'next/image';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { PORTRAIT_URL } from '@/lib/site';
import type { Profile } from '@/lib/content';

const INTRO = 'Un parcours marqué par la réflexion philosophique, l’enseignement, l’engagement public et la responsabilité institutionnelle.';

/** Hero monumental : nom en très grand, fonction, chapeau éditorial, portrait officiel en couleur, deux actions. */
export function EditorialHero({ profile }: { profile: Profile | null }) {
  const reduce = useReducedMotion();
  const full = profile?.full_name ?? 'José Kaputa Lota';
  const [first, ...rest] = full.split(' ');
  const surname = rest.join(' ');
  const title = profile?.title ?? 'Directeur général de la Haute École de Commerce de Kinshasa';
  const photo = profile?.photo_url || PORTRAIT_URL;
  const fade = (delay: number) => (reduce ? {} : { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { duration: 1, delay, ease: [0.22, 1, 0.36, 1] as const } });

  return (
    <section className="relative isolate overflow-hidden bg-navy pt-16 text-white md:pt-24" aria-labelledby="titre-hero">
      <div aria-hidden className="pointer-events-none absolute -right-40 top-10 -z-10 h-[38rem] w-[38rem] rounded-full bg-gold/10 blur-3xl" />
      <div className="container-editorial grid min-h-[calc(100svh-4rem)] items-center gap-12 pb-24 pt-12 lg:grid-cols-[1.25fr_0.75fr] lg:gap-16 md:min-h-[calc(100svh-6rem)]">
        <div>
          <motion.p {...fade(0.05)} className="legend !text-gold">Site biographique et institutionnel</motion.p>
          <h1 id="titre-hero" className="mt-6 font-serif text-[3.6rem] font-semibold leading-[0.95] sm:text-8xl xl:text-[8.5rem]">
            <motion.span {...fade(0.15)} className="block">{first}</motion.span>
            <motion.span {...fade(0.3)} className="block text-gold">{surname}</motion.span>
          </h1>
          <motion.p {...fade(0.5)} className="mt-8 max-w-xl text-xs font-medium uppercase leading-relaxed tracking-[0.22em] text-mist">{title}</motion.p>
          <motion.span {...fade(0.6)} aria-hidden className="rule-gold mt-8 block w-32" />
          <motion.p {...fade(0.7)} className="pull-quote mt-8 max-w-xl text-2xl leading-snug text-mist/90 md:text-[1.9rem]">{INTRO}</motion.p>
          <motion.div {...fade(0.85)} className="mt-10 flex flex-wrap gap-3">
            <Link href="/#portrait" className="group btn btn-solid">Découvrir son parcours<ArrowRight className="h-4 w-4" /></Link>
            <Link href="/#publications" className="btn btn-line-light">Explorer ses publications</Link>
          </motion.div>
        </div>

        <motion.div {...fade(0.4)} className="relative mx-auto w-full max-w-sm lg:max-w-none">
          <div aria-hidden className="absolute -bottom-5 -left-5 h-full w-full border border-gold/70" />
          <div className="relative aspect-[4/5] overflow-hidden bg-brand/30">
            <Image src={photo} alt={`Portrait officiel de ${full}`} fill priority sizes="(max-width: 1024px) 80vw, 34vw" className="object-cover" style={{ objectPosition: '50% 18%' }} />
          </div>
        </motion.div>
      </div>
      <a href="#portrait" aria-label="Poursuivre vers le portrait" className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-gold md:flex">
        <span className="legend !text-gold">Défiler</span>
        <ArrowDown className="h-4 w-4 animate-bounce motion-reduce:animate-none" aria-hidden />
      </a>
    </section>
  );
}
