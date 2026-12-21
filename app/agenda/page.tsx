import { PageShell, PageHero } from '@/components/page-shell';
import { Reveal } from '@/components/reveal';
import { EmptyState } from '@/components/empty-state';
import { EntryList, formatDate } from '@/components/content-views';
import { getEvents } from '@/lib/content';
import { pageMetadata } from '@/lib/seo';

export const revalidate = 300;

export const metadata = pageMetadata({
  title: 'Agenda',
  description: 'Événements institutionnels à venir et archives : cérémonies, conseils, rencontres de José Kaputa Lota.',
  path: '/agenda',
});

export default async function AgendaPage() {
  const items = await getEvents();
  return (
    <PageShell>
      <PageHero kicker={'Agenda'} title={'Les activités, à venir et passées.'} lead={'Cérémonies académiques, conseils, rencontres officielles et déplacements.'} />
      <section className="bg-white py-16 md:py-24">
        <div className="container-editorial">
          {items.length > 0 ? (
            <EntryList
              basePath="/agenda"
              entries={items.map((i) => ({ slug: i.slug, title: i.title, summary: i.summary, image_url: i.image_url, image_alt: i.image_alt, meta: [formatDate(i.starts_at, true), i.location].filter(Boolean).join(' · ') }))}
            />
          ) : (
            <Reveal>
              <EmptyState type="inbox" title={'Aucun événement publié'} description={'Les événements apparaîtront ici dès leur publication.'} ctaHref="/contact" ctaLabel="Contacter l’équipe" />
            </Reveal>
          )}
        </div>
      </section>
    </PageShell>
  );
}
