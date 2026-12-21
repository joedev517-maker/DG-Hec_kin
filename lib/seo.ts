import type { Metadata } from 'next';

/** URL canonique du site. À définir via NEXT_PUBLIC_SITE_URL ; le domaine par défaut n'est PAS validé. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://josephkaputa.cd').replace(/\/$/, '');
export const SITE_NAME = 'José Kaputa Lota';
export const DEFAULT_OG_IMAGE = '/images/dg/portrait.webp';

type PageMeta = { title: string; description: string; path: string; noindex?: boolean; image?: string };

/** Métadonnées complètes (canonical, Open Graph, Twitter) pour une page. */
export function pageMetadata({ title, description, path, noindex, image }: PageMeta): Metadata {
  const url = `${SITE_URL}${path === '/' ? '' : path}`;
  const img = image ?? DEFAULT_OG_IMAGE;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: 'website', locale: 'fr_CD', siteName: SITE_NAME, title, description, url, images: [{ url: img }] },
    twitter: { card: 'summary_large_image', title, description, images: [img] },
    ...(noindex ? { robots: { index: false, follow: false } } : {}),
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: `${SITE_URL}${it.path}`,
    })),
  };
}

/** Sérialisation JSON-LD sûre : empêche la fermeture prématurée de la balise <script>. */
export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');
