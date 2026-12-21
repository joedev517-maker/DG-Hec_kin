import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArticleView, formatDate } from '@/components/content-views';
import { getEventBySlug } from '@/lib/content';
import { pageMetadata } from '@/lib/seo';

export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = await getEventBySlug(slug);
  if (!item) return { title: 'Événement introuvable', robots: { index: false, follow: false } };
  return pageMetadata({
    title: item.title,
    description: item.summary ?? 'Événements institutionnels à venir et archives : cérémonies, conseils, rencontres de José Kaputa Lota.',
    path: `/agenda/${item.slug}`,
    image: item.image_url ?? undefined,
  });
}

export default async function Detail({ params }: Props) {
  const { slug } = await params;
  const item = await getEventBySlug(slug);
  if (!item) notFound();
  return (
    <ArticleView
      kicker={'Événement'}
      backHref="/agenda"
      backLabel={'Retour à l’agenda'}
      title={item.title}
      summary={item.summary}
      meta={[formatDate(item.starts_at, true), item.location]}
      image={item.image_url}
      imageAlt={item.image_alt}
      body={item.body}
      
    />
  );
}
