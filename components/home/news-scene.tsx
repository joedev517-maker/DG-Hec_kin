'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Newspaper } from 'lucide-react';
import type { HomeCard } from '@/lib/home-data';

// État vide assumé : aucune actualité fictive n’est affichée avant publication.
export function NewsScene({ items = [] }: { items?: HomeCard[] }) {
  return (
    <section className="bg-white py-24 md:py-36" aria-label="Actualités et communications">
      <div className="container-editorial">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="kicker text-royal">Actualités</p>
            <h2 className="mt-6 font-serif text-4xl font-bold leading-tight text-ink md:text-5xl">
              Actualités, discours et communications officielles.
            </h2>
          </div>
          <Link
            href="/actualites"
            className="group inline-flex items-center gap-3 text-sm font-medium text-ink transition-colors hover:text-royal"
          >
            Tous les contenus
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>

        {items.length > 0 ? (
          <ul className="mt-14 grid gap-6 md:grid-cols-3">
            {items.map((n) => (
              <li key={n.slug} className="border border-black/10 bg-white p-6">
                {n.meta ? <p className="text-xs uppercase tracking-[0.16em] text-royal">{n.meta}</p> : null}
                <h3 className="mt-3 font-serif text-xl font-bold leading-snug text-ink"><Link href={`/actualites/${n.slug}`} className="underline-offset-4 hover:underline">{n.title}</Link></h3>
                {n.summary ? <p className="mt-3 text-sm leading-relaxed text-steel">{n.summary}</p> : null}
              </li>
            ))}
          </ul>
        ) : (
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="mt-14 border border-black/10 bg-mist px-8 py-16 text-center md:py-24"
        >
          <Newspaper className="mx-auto h-8 w-8 text-royal" strokeWidth={1.25} />
          <h3 className="mt-6 font-serif text-2xl text-ink md:text-3xl">
            Aucune publication pour le moment
          </h3>
          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-steel md:text-base">
            Les actualités, communiqués et discours seront publiés ici dès leur
            validation par l’équipe institutionnelle, puis administrés depuis le
            tableau de bord.
          </p>
          <Link
            href="/actualites"
            className="btn btn-solid mt-8"
          >
            Consulter l’espace actualités
            <ArrowRight className="h-4 w-4" />
          </Link>
        </motion.div>
        )}
      </div>
    </section>
  );
}
