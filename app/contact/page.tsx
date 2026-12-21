import { pageMetadata } from '@/lib/seo';
import { MapPin, Phone, Mail, Clock } from 'lucide-react';
import { PageShell, PageHero } from '@/components/page-shell';
import { ContactForm } from '@/components/contact-form';
import { Reveal } from '@/components/reveal';

export const metadata = pageMetadata({
  title: 'Contact',
  description:
    'Contactez l’équipe de José Kaputa Lota, Directeur général de la Haute École de Commerce de Kinshasa : formulaire officiel et coordonnées.',
  path: '/contact',
});

export default function ContactPage() {
  return (
    <PageShell>
      <PageHero
        kicker="Contact"
        title="Continuons le dialogue."
        lead="Utilisez le formulaire officiel pour toute question, proposition ou demande institutionnelle. Chaque message est transmis directement à l’équipe."
      />

      <section className="bg-white py-20 md:py-28">
        <div className="container-editorial grid gap-16 lg:grid-cols-[1.2fr_0.8fr] lg:gap-20">
          <Reveal>
            <h2 className="font-serif text-2xl text-ink md:text-3xl">
              Écrire un message
            </h2>
            <div className="mt-8">
              <ContactForm />
            </div>
          </Reveal>

          <Reveal delay={0.12}>
            <h2 className="font-serif text-2xl text-ink md:text-3xl">
              Coordonnées officielles
            </h2>
            <div className="mt-8 space-y-8">
              <div className="flex items-start gap-4">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-royal" strokeWidth={1.25} />
                <div>
                  <p className="text-sm font-medium text-ink">Adresse</p>
                  <p className="mt-1 text-sm leading-relaxed text-steel">
                    Haute École de Commerce de Kinshasa
                    <br />
                    Kinshasa, République démocratique du Congo
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-royal" strokeWidth={1.25} />
                <div>
                  <p className="text-sm font-medium text-ink">Téléphone</p>
                  <p className="mt-1 text-sm text-steel">
                    À compléter après validation officielle.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-royal" strokeWidth={1.25} />
                <div>
                  <p className="text-sm font-medium text-ink">E-mail</p>
                  <p className="mt-1 text-sm text-steel">
                    À compléter après validation officielle.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-royal" strokeWidth={1.25} />
                <div>
                  <p className="text-sm font-medium text-ink">Horaires</p>
                  <p className="mt-1 text-sm text-steel">
                    À compléter après validation officielle.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-12 border-t border-black/5 pt-8">
              <p className="kicker text-steel">Réseaux sociaux officiels</p>
              <p className="mt-4 text-sm leading-relaxed text-steel">
                Les comptes officiels seront affichés ici une fois créés et
                validés — aucun lien n’est affiché tant qu’ils ne sont pas
                confirmés.
              </p>
            </div>
          </Reveal>
        </div>
      </section>
    </PageShell>
  );
}
