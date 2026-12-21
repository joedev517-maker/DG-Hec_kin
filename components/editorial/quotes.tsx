import { Reveal } from '@/components/reveal';
import type { Quote } from '@/lib/content';

/**
 * « Pensées, réflexions et héritage intellectuel ». N'affiche QUE des citations publiées ET vérifiées sur le texte
 * original (règle appliquée aussi par la base de données). À défaut, aucune citation n'est inventée : la rubrique
 * présente les fils conducteurs des deux ouvrages, en paraphrase.
 */
export function QuotesSection({ quotes }: { quotes: Quote[] }) {
  return (
    <section id="pensees" className="scroll-mt-20 bg-navy py-24 text-white md:py-36" aria-labelledby="pensees-titre">
      <div className="container-editorial">
        <Reveal>
          <div className="flex items-center gap-5">
            <span aria-hidden className="rule-gold w-24" />
            <span className="legend !text-mist/70">Héritage intellectuel</span>
          </div>
          <h2 id="pensees-titre" className="mt-8 max-w-4xl font-serif text-4xl leading-[1.08] md:text-6xl">Pensées, réflexions et héritage intellectuel</h2>
        </Reveal>

        {quotes.length > 0 ? (
          <div className="mt-16 space-y-16 md:space-y-24">
            {quotes.map((q, i) => (
              <Reveal key={q.id}>
                <figure className={i % 2 ? 'md:ml-auto md:max-w-3xl' : 'md:max-w-3xl'}>
                  <span aria-hidden className="font-serif text-7xl leading-none text-gold">«</span>
                  <blockquote className="pull-quote -mt-4 text-3xl leading-snug md:text-5xl md:leading-[1.15]">{q.title}</blockquote>
                  <figcaption className="legend mt-6 !text-gold">
                    {q.source_title}{q.source_reference ? ` — ${q.source_reference}` : ''}
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="mt-16 grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
            <Reveal>
              <p className="pull-quote text-3xl leading-snug text-mist md:text-4xl">Deux livres, une même interrogation : comment se développer sans renoncer à ce que l’on est ?</p>
            </Reveal>
            <Reveal delay={0.1}>
              <div className="prose-editorial on-dark">
                <p>Les citations de cette rubrique sont extraites des ouvrages eux-mêmes, avec leur référence précise (ouvrage, page). Chacune est publiée après vérification sur le texte original : aucune parole n’est prêtée au Directeur général sans source.</p>
                <p>En attendant, trois fils conducteurs se dégagent des deux ouvrages : <strong>l’identité</strong> comme point d’appui d’une relation d’égal à égal avec les autres peuples ; <strong>la culture</strong> comme condition d’un développement qui ne soit pas emprunté ; <strong>la responsabilité collective</strong> des peuples africains dans la conduite de leur propre progrès.</p>
              </div>
            </Reveal>
          </div>
        )}
      </div>
    </section>
  );
}
