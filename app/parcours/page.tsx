import { pageMetadata } from '@/lib/seo';
import { PageShell, PageHero } from '@/components/page-shell';
import { ParcoursChapter } from '@/components/editorial/parcours-chapter';
import { EditorialChapter } from '@/components/editorial/chapter';
import { Reveal } from '@/components/reveal';
import { loadSections } from '@/lib/editorial';
import { loadTimeline } from '@/lib/parcours';
import { STUDIES } from '@/lib/biography';

export const revalidate = 300;

export const metadata = pageMetadata({
  title: 'Parcours',
  description:
    'Formation, enseignement, responsabilités publiques et direction de la HEC-Kinshasa : la chronologie des fonctions de José Kaputa Lota.',
  path: '/parcours',
});

export default async function ParcoursPage() {
  const [s, items] = await Promise.all([loadSections(), loadTimeline()]);
  return (
    <PageShell>
      <PageHero kicker="Parcours" title="Des séminaires de Kabinda à la direction de la HEC." lead="Ses études, ses années d’enseignement, ses fonctions publiques." />
      <section className="bg-mist py-20 md:py-28" aria-labelledby="etudes-titre">
        <div className="container-editorial grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
          <Reveal>
            <p className="legend">Études</p>
            <h2 id="etudes-titre" className="mt-4 font-serif text-4xl leading-tight text-ink md:text-5xl">Une formation philosophique, de Kabinda à Rome.</h2>
          </Reveal>
          <Reveal delay={0.1}>
            <ol className="space-y-6">
              {STUDIES.map((x, i) => (
                <li key={x} className="flex gap-5">
                  <span className="font-serif text-3xl text-royal">{String(i + 1).padStart(2, '0')}</span>
                  <p className="pt-1 text-lg leading-relaxed text-ink/80">{x}</p>
                </li>
              ))}
            </ol>
            <p className="legend mt-8 !text-[0.72rem] normal-case tracking-normal">Les années d’obtention des diplômes ne figurent pas dans les sources disponibles.</p>
          </Reveal>
        </div>
      </section>
      <ParcoursChapter section={s.parcours} items={items} link={false} />
      <EditorialChapter id="engagement" tone="ivory" section={s.engagement} imageSide="left" />
    </PageShell>
  );
}
