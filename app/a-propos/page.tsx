import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { pageMetadata } from '@/lib/seo';
import { PageShell, PageHero } from '@/components/page-shell';
import { EditorialChapter } from '@/components/editorial/chapter';
import { Reveal } from '@/components/reveal';
import { getProfile } from '@/lib/content';
import { loadSections } from '@/lib/editorial';
import { jsonLd, SITE_URL } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Portrait et biographie',
  description:
    'José Kaputa Lota, né le 14 décembre 1959 à Lubao (Lomami) : docteur en philosophie, enseignant, auteur et Directeur général de la Haute École de Commerce de Kinshasa.',
  path: '/a-propos',
});

export const dynamic = 'force-dynamic';

export default async function AProposPage() {
  const [profile, s] = await Promise.all([getProfile(), loadSections()]);
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: 'José Kaputa Lota',
    birthDate: '1959-12-14',
    birthPlace: { '@type': 'Place', name: 'Lubao, Lomami, République démocratique du Congo' },
    jobTitle: 'Directeur général de la Haute École de Commerce de Kinshasa',
    alumniOf: { '@type': 'CollegeOrUniversity', name: 'Institut pontifical Saint-Anselme, Rome' },
    url: `${SITE_URL}/a-propos`,
  };

  return (
    <PageShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <PageHero kicker="Portrait et biographie" title="Qui est José Kaputa Lota ?" lead={profile?.short_intro ?? 'Philosophe, professeur, auteur et Directeur général de la Haute École de Commerce de Kinshasa.'} />
      <EditorialChapter id="portrait" number={1} tone="ivory" section={s.portrait} imageSide="left" />
      <EditorialChapter id="formation" number={2} tone="white" section={s.formation} />
      <EditorialChapter id="engagement" number={3} tone="ivory" section={s.engagement} imageSide="left" />
      <EditorialChapter id="hec" number={4} tone="white" section={s.hec} />
      <section className="bg-navy py-20 text-white md:py-28">
        <div className="container-editorial grid gap-10 md:grid-cols-[1fr_auto] md:items-end">
          <Reveal>
            <p className="pull-quote max-w-2xl text-3xl leading-snug md:text-4xl">Poursuivre : la chronologie complète, la pensée et les ouvrages.</p>
            <p className="legend mt-6 !text-mist/70">Institution : {profile?.institution ?? 'Haute École de Commerce de Kinshasa'} · Kinshasa, République démocratique du Congo</p>
          </Reveal>
          <div className="flex flex-wrap gap-3">
            <Link href="/parcours" className="group btn btn-solid">Le parcours<ArrowRight className="h-4 w-4" /></Link>
            <Link href="/pensee" className="btn btn-line-light">La pensée</Link>
            <Link href="/publications" className="btn btn-line-light">Les ouvrages</Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
