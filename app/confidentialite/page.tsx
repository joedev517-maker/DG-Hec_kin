import { pageMetadata } from '@/lib/seo';
import { PageShell, PageHero } from '@/components/page-shell';

export const metadata = pageMetadata({
  title: 'Confidentialité',
  description:
    'Politique de confidentialité de la plateforme José Kaputa Lota : données collectées, usage, conservation et droits des visiteurs.',
  path: '/confidentialite',
});

export default function ConfidentialitePage() {
  return (
    <PageShell>
      <PageHero
        kicker="Confidentialité"
        title="Politique de confidentialité."
        lead="Cette politique décrit les données collectées par la plateforme et la manière dont elles sont utilisées. Elle sera complétée lors de la mise en production."
      />

      <section className="bg-white py-20 md:py-28">
        <div className="container-editorial max-w-3xl space-y-12 text-base leading-relaxed text-ink/75">
          <div>
            <h2 className="font-serif text-2xl text-ink">1. Données collectées</h2>
            <p className="mt-4">
              Le formulaire de contact collecte uniquement : nom, adresse
              e-mail, numéro de téléphone (facultatif), objet et contenu du
              message. Aucune autre donnée personnelle n’est collectée sans
              votre accord.
            </p>
          </div>
          <div>
            <h2 className="font-serif text-2xl text-ink">2. Usage des données</h2>
            <p className="mt-4">
              Les messages transmis via le formulaire servent exclusivement à
              répondre aux demandes des visiteurs. Ils ne sont ni vendus, ni
              cédés, ni utilisés à des fins commerciales.
            </p>
          </div>
          <div>
            <h2 className="font-serif text-2xl text-ink">3. Conservation</h2>
            <p className="mt-4">
              Les messages sont conservés le temps nécessaire au traitement de
              la demande, puis archivés ou supprimés. La durée précise de
              conservation sera précisée lors de la mise en production.
            </p>
          </div>
          <div>
            <h2 className="font-serif text-2xl text-ink">4. Sécurité</h2>
            <p className="mt-4">
              Les données sont hébergées de manière sécurisée et seuls les
              administrateurs autorisés y ont accès, dans la limite de leurs
              rôles et permissions.
            </p>
          </div>
          <div>
            <h2 className="font-serif text-2xl text-ink">5. Vos droits</h2>
            <p className="mt-4">
              Pour toute question relative à vos données ou demander leur
              suppression, utilisez le formulaire de contact de la plateforme.
            </p>
          </div>
          <p className="border-t border-black/10 pt-8 text-xs text-steel">
            Document de base — à compléter et faire valider avant publication
            officielle.
          </p>
        </div>
      </section>
    </PageShell>
  );
}
