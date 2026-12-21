'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, CalendarDays } from 'lucide-react';
import type { HomeCard } from '@/lib/home-data';

export function AgendaScene({ items = [] }: { items?: HomeCard[] }) {
  return (
    <section className="bg-mist py-24 md:py-36" aria-label="Activités et agenda">
      <div className="container-editorial grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <motion.div
          initial={{ opacity: 0, y: 36 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="kicker text-royal">Agenda</p>
          <h2 className="mt-6 font-serif text-4xl font-bold leading-tight text-ink md:text-5xl">
            Les activités institutionnelles, au fil des mois.
          </h2>
          <p className="mt-6 text-base leading-relaxed text-steel md:text-lg">
            Cérémonies académiques, rencontres, conseils et déplacements : les
            activités à venir et les archives seront présentées ici, chacune
            avec sa page détaillée.
          </p>
          <Link
            href="/agenda"
            className="group mt-9 inline-flex items-center gap-3 text-sm font-medium text-ink transition-colors hover:text-royal"
          >
            Voir l’agenda
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </motion.div>

        {items.length > 0 ? (
          <ul className="space-y-4">
            {items.map((e) => (
              <li key={e.slug} className="border border-black/10 bg-white p-6">
                {e.meta ? <p className="text-xs uppercase tracking-[0.16em] text-royal">{e.meta}</p> : null}
                <h3 className="mt-2 font-serif text-xl font-bold text-ink"><Link href={`/agenda/${e.slug}`} className="underline-offset-4 hover:underline">{e.title}</Link></h3>
                {e.summary ? <p className="mt-2 text-sm text-steel">{e.summary}</p> : null}
              </li>
            ))}
          </ul>
        ) : (
        <motion.div
          initial={{ opacity: 0, y: 36 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="border border-black/10 bg-white px-8 py-14 text-center md:px-12 md:py-20"
        >
          <CalendarDays className="mx-auto h-8 w-8 text-royal" strokeWidth={1.25} />
          <h3 className="mt-6 font-serif text-2xl text-ink">
            Aucun événement programmé
          </h3>
          <p className="mx-auto mt-4 max-w-sm text-sm leading-relaxed text-steel">
            Les prochains événements apparaîtront ici dès leur publication dans
            l’espace d’administration.
          </p>
        </motion.div>
        )}
      </div>
    </section>
  );
}
