import { PageShell, PageHero } from '@/components/page-shell';
import { Reveal } from '@/components/reveal';
import { EmptyState } from '@/components/empty-state';
import { EntryList, formatDate } from '@/components/content-views';
import { getSpeeches } from '@/lib/content';
import { pageMetadata } from '@/lib/seo';

export const revalidate = 300;

export const metadata = pageMetadata({
  title: 'Discours & documents',
  description: 'Allocutions, interventions et communications officielles de José Kaputa Lota, Directeur général de la HEC de Kinshasa.',
  path: '/discours',
});

export default async function DiscoursPage() {
  const items = await getSpeeches();
  return (
    <PageShell>
      <PageHero kicker={'Discours & documents'} title={'Les allocutions, à la parole près.'} lead={'Textes intégraux, résumés et documents officiels des allocutions.'} />
      <section className="bg-white py-16 md:py-24">
        <div className="container-editorial">
          {items.length > 0 ? (
            <EntryList
              basePath="/discours"
              entries={items.map((i) => ({ slug: i.slug, title: i.title, summary: i.summary, image_url: i.image_url, image_alt: i.image_alt, meta: [formatDate(i.delivered_on), i.venue].filter(Boolean).join(' · ') }))}
            />
          ) : (
            <Reveal>
              <EmptyState type="archive" title={'Aucun discours publié pour le moment'} description={'Les allocutions et documents officiels seront disponibles ici dès leur publication.'} ctaHref="/contact" ctaLabel="Contacter l’équipe" />
            </Reveal>
          )}
        </div>
      </section>
    </PageShell>
  );
}
