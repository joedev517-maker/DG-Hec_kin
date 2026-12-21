import { pageMetadata } from '@/lib/seo';
import { PageShell, PageHero } from '@/components/page-shell';

export const metadata = pageMetadata({
  title: 'Mentions légales',
  description: 'Mentions légales du site biographique et institutionnel de José Kaputa Lota.',
  path: '/mentions-legales',
});

const TODO = 'À compléter par l’établissement avant la mise en production.';

export default function MentionsLegalesPage() {
  return (
    <PageShell>
      <PageHero kicker="Mentions légales" title="Mentions légales." lead="Informations sur l’éditeur, l’hébergement et les droits attachés au contenu de ce site." />
      <section className="bg-white py-20 md:py-28">
        <div className="container-editorial max-w-3xl space-y-12 text-base leading-relaxed text-ink/80">
          <div>
            <h2 className="font-serif text-2xl text-ink">Objet du site</h2>
            <p className="mt-4">Ce site présente la biographie, le parcours, la pensée et les publications de José Kaputa Lota, Directeur général de la Haute École de Commerce de Kinshasa. Il a un caractère biographique et institutionnel.</p>
          </div>
          <div>
            <h2 className="font-serif text-2xl text-ink">Éditeur du site</h2>
            <p className="mt-4">{TODO} Aucune dénomination, adresse ou numéro d’immatriculation n’est affiché tant qu’il n’a pas été validé.</p>
          </div>
          <div>
            <h2 className="font-serif text-2xl text-ink">Directeur de la publication</h2>
            <p className="mt-4">{TODO}</p>
          </div>
          <div>
            <h2 className="font-serif text-2xl text-ink">Hébergement</h2>
            <p className="mt-4">{TODO}</p>
          </div>
          <div>
            <h2 className="font-serif text-2xl text-ink">Propriété intellectuelle</h2>
            <p className="mt-4">Les textes de présentation sont des synthèses originales. Les ouvrages cités restent la propriété de leur auteur et de leur éditeur ; les photographies appartiennent à leurs auteurs ou ayants droit. Toute reproduction sans autorisation est interdite.</p>
          </div>
          <div>
            <h2 className="font-serif text-2xl text-ink">Données personnelles</h2>
            <p className="mt-4">Voir la <a className="underline underline-offset-4" href="/confidentialite">politique de confidentialité</a>.</p>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
