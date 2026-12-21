import { PageShell, PageHero } from '@/components/page-shell';
import { Reveal } from '@/components/reveal';
import { EmptyState } from '@/components/empty-state';
import { EntryList, formatDate } from '@/components/content-views';
import { getNews } from '@/lib/content';
import { pageMetadata } from '@/lib/seo';

export const revalidate = 300;

export const metadata = pageMetadata({
  title: 'Actualités',
  description: 'Actualités, communiqués et messages institutionnels de José Kaputa Lota, Directeur général de la HEC de Kinshasa.',
  path: '/actualites',
});

export default async function ActualitesPage() {
  const items = await getNews();
  return (
    <PageShell>
      <PageHero kicker={'Actualités'} title={'L’actualité institutionnelle, au moment où elle arrive.'} lead={'Communiqués, annonces et messages officiels publiés avec leur date et leur catégorie.'} />
      <section className="bg-white py-16 md:py-24">
        <div className="container-editorial">
          {items.length > 0 ? (
            <EntryList
              basePath="/actualites"
              entries={items.map((i) => ({ slug: i.slug, title: i.title, summary: i.summary, image_url: i.image_url, image_alt: i.image_alt, meta: [formatDate(i.published_at), i.category].filter(Boolean).join(' · ') }))}
            />
          ) : (
            <Reveal>
              <EmptyState type="inbox" title={'Aucune actualité publiée pour le moment'} description={'Dès la première publication validée, elle apparaîtra automatiquement sur cette page.'} ctaHref="/contact" ctaLabel="Contacter l’équipe" />
            </Reveal>
          )}
        </div>
      </section>
    </PageShell>
  );
}
