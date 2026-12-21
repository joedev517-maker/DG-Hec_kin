import { PageShell, PageHero } from '@/components/page-shell';
import { Reveal } from '@/components/reveal';
import { EmptyState } from '@/components/empty-state';
import { EntryList, formatDate } from '@/components/content-views';
import { getAchievements } from '@/lib/content';
import { pageMetadata } from '@/lib/seo';

export const revalidate = 300;

export const metadata = pageMetadata({
  title: 'Réalisations',
  description: 'Portfolio de José Kaputa Lota : projets institutionnels, contextes, objectifs et résultats vérifiés.',
  path: '/realisations',
});

export default async function RealisationsPage() {
  const items = await getAchievements();
  return (
    <PageShell>
      <PageHero kicker={'Réalisations'} title={'Un portfolio documenté, sans exagération.'} lead={'Chaque réalisation publiée ici dispose de sa propre page : contexte, objectifs et résultats vérifiés. Tant que le contenu n’est pas validé, rien n’est affiché.'} />
      <section className="bg-white py-16 md:py-24">
        <div className="container-editorial">
          {items.length > 0 ? (
            <EntryList
              basePath="/realisations"
              entries={items.map((i) => ({ slug: i.slug, title: i.title, summary: i.summary, image_url: i.image_url, image_alt: i.image_alt, meta: [formatDate(i.achieved_on)].filter(Boolean).join(' · ') }))}
            />
          ) : (
            <Reveal>
              <EmptyState type="inbox" title={'Aucune réalisation publiée pour le moment'} description={'Les réalisations documentées seront publiées ici après validation.'} ctaHref="/contact" ctaLabel="Contacter l’équipe" />
            </Reveal>
          )}
        </div>
      </section>
    </PageShell>
  );
}
