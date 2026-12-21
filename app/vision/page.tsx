import { pageMetadata } from '@/lib/seo';
import { PageShell, PageHero } from '@/components/page-shell';
import { EditorialChapter } from '@/components/editorial/chapter';
import { loadSections } from '@/lib/editorial';

export const revalidate = 300;

export const metadata = pageMetadata({
  title: 'Vision et responsabilité',
  description:
    'Excellence académique, gouvernance responsable, innovation pédagogique, transformation numérique, recherche : les axes de réflexion pour la Haute École de Commerce de Kinshasa.',
  path: '/vision',
});

export default async function VisionPage() {
  const s = await loadSections();
  return (
    <PageShell>
      <PageHero kicker="Vision et responsabilité" title="L’avenir de l’institution se construit par la connaissance." lead={s.vision.lead} />
      <EditorialChapter id="vision" tone="white" section={{ ...s.vision, title: 'Huit axes de réflexion pour une école de commerce.', lead: undefined }} />
      <EditorialChapter id="hec" tone="ivory" section={s.hec} imageSide="left" />
    </PageShell>
  );
}
