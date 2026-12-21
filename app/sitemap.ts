import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';
import { getNews, getSpeeches, getAchievements, getEvents } from '@/lib/content';
import { loadBooks } from '@/lib/library';

export const revalidate = 3600;

const STATIC_ROUTES = ['', '/a-propos', '/parcours', '/pensee', '/publications', '/vision', '/realisations', '/actualites', '/discours', '/agenda', '/galerie', '/contact', '/confidentialite', '/mentions-legales'];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [news, speeches, achievements, events, books] = await Promise.all([getNews(), getSpeeches(), getAchievements(), getEvents(), loadBooks()]);
  const dynamic = (base: string, items: { slug: string; updated_at: string }[]) =>
    items.map((i) => ({ url: `${SITE_URL}${base}/${i.slug}`, lastModified: new Date(i.updated_at), changeFrequency: 'monthly' as const, priority: 0.6 }));

  return [
    ...STATIC_ROUTES.map((route) => ({
      url: `${SITE_URL}${route}`,
      changeFrequency: (route === '' ? 'weekly' : 'monthly') as 'weekly' | 'monthly',
      priority: route === '' ? 1 : 0.7,
    })),
    ...dynamic('/actualites', news),
    ...dynamic('/discours', speeches),
    ...dynamic('/realisations', achievements),
    ...dynamic('/agenda', events),
    ...books.map((b) => ({ url: `${SITE_URL}/publications/${b.slug}`, changeFrequency: 'monthly' as const, priority: 0.7 })),
  ];
}
