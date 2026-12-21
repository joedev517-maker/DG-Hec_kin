import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArticleView, formatDate } from '@/components/content-views';
import { getAchievementBySlug } from '@/lib/content';
import { pageMetadata } from '@/lib/seo';

export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = await getAchievementBySlug(slug);
  if (!item) return { title: 'Réalisation introuvable', robots: { index: false, follow: false } };
  return pageMetadata({
    title: item.title,
    description: item.summary ?? 'Portfolio de José Kaputa Lota : projets institutionnels, contextes, objectifs et résultats vérifiés.',
    path: `/realisations/${item.slug}`,
    image: item.image_url ?? undefined,
  });
}

export default async function Detail({ params }: Props) {
  const { slug } = await params;
  const item = await getAchievementBySlug(slug);
  if (!item) notFound();
  return (
    <ArticleView
      kicker={'Réalisation'}
      backHref="/realisations"
      backLabel={'Retour aux réalisations'}
      title={item.title}
      summary={item.summary}
      meta={[formatDate(item.achieved_on)]}
      image={item.image_url}
      imageAlt={item.image_alt}
      body={item.body}
      
    />
  );
}
