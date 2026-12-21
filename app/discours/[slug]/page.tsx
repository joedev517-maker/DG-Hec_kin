import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArticleView, formatDate } from '@/components/content-views';
import { getSpeechBySlug } from '@/lib/content';
import { pageMetadata } from '@/lib/seo';

export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = await getSpeechBySlug(slug);
  if (!item) return { title: 'Discours introuvable', robots: { index: false, follow: false } };
  return pageMetadata({
    title: item.title,
    description: item.summary ?? 'Allocutions, interventions et communications officielles de José Kaputa Lota, Directeur général de la HEC de Kinshasa.',
    path: `/discours/${item.slug}`,
    image: item.image_url ?? undefined,
  });
}

export default async function Detail({ params }: Props) {
  const { slug } = await params;
  const item = await getSpeechBySlug(slug);
  if (!item) notFound();
  return (
    <ArticleView
      kicker={'Discours'}
      backHref="/discours"
      backLabel={'Retour aux discours'}
      title={item.title}
      summary={item.summary}
      meta={[formatDate(item.delivered_on), item.venue]}
      image={item.image_url}
      imageAlt={item.image_alt}
      body={item.body}
      documentUrl={item.document_url}
    />
  );
}
