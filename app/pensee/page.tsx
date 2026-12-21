import { pageMetadata } from '@/lib/seo';
import { PageShell, PageHero } from '@/components/page-shell';
import { EditorialChapter } from '@/components/editorial/chapter';
import { BooksSection } from '@/components/editorial/books-section';
import { QuotesSection } from '@/components/editorial/quotes';
import { getQuotes } from '@/lib/content';
import { loadSections } from '@/lib/editorial';
import { loadBooks } from '@/lib/library';

export const revalidate = 300;

export const metadata = pageMetadata({
  title: 'Pensée et philosophie',
  description:
    'Identité africaine, occidentalité, héritage culturel, autonomie intellectuelle, développement endogène : la pensée de José Kaputa Lota à travers ses deux ouvrages.',
  path: '/pensee',
});

export default async function PenseePage() {
  const [s, books, quotes] = await Promise.all([loadSections(), loadBooks(), getQuotes()]);
  return (
    <PageShell>
      <PageHero kicker="Pensée et philosophie" title="Penser l’Afrique, comprendre le monde." lead={s.pensee.lead} />
      <EditorialChapter id="pensee" tone="ivory" section={{ ...s.pensee, title: 'Une réflexion sur l’identité, la culture et le développement.', lead: undefined }} />
      <BooksSection books={books} tone="dark" />
      <QuotesSection quotes={quotes} />
    </PageShell>
  );
}
