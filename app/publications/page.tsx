import { pageMetadata } from '@/lib/seo';
import { PageShell, PageHero } from '@/components/page-shell';
import { Library } from '@/components/editorial/library';
import { loadBooks } from '@/lib/library';

export const revalidate = 300;

export const metadata = pageMetadata({
  title: 'Publications',
  description:
    'Les ouvrages de José Kaputa Lota : « Identité africaine et occidentalité » et « Révolution culturelle et développement en Afrique ».',
  path: '/publications',
});

export default async function PublicationsPage() {
  const books = await loadBooks();
  return (
    <PageShell>
      <PageHero kicker="Publications" title="Des idées mises en perspective, des ouvrages pour transmettre." lead="La bibliothèque intellectuelle de José Kaputa Lota." />
      <section className="bg-mist py-20 md:py-28">
        <div className="container-editorial"><Library books={books} /></div>
      </section>
    </PageShell>
  );
}
