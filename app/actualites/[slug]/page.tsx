import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArticleView, formatDate } from '@/components/content-views';
import { getNewsBySlug } from '@/lib/content';
import { pageMetadata } from '@/lib/seo';

export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = await getNewsBySlug(slug);
  if (!item) return { title: 'Actualité introuvable', robots: { index: false, follow: false } };
  return pageMetadata({
    title: item.title,
    description: item.summary ?? 'Actualités, communiqués et messages institutionnels de José Kaputa Lota, Directeur général de la HEC de Kinshasa.',
    path: `/actualites/${item.slug}`,
    image: item.image_url ?? undefined,
  });
}

export default async function Detail({ params }: Props) {
  const { slug } = await params;
  const item = await getNewsBySlug(slug);
  if (!item) notFound();
  return (
    <ArticleView
      kicker={'Actualité'}
      backHref="/actualites"
      backLabel={'Retour aux actualités'}
      title={item.title}
      summary={item.summary}
      meta={[formatDate(item.published_at), item.category]}
      image={item.image_url}
      imageAlt={item.image_alt}
      body={item.body}
      
    />
  );
}
