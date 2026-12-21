import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { Providers } from '@/components/providers';
import { SITE_URL, SITE_NAME, DEFAULT_OG_IMAGE, jsonLd } from '@/lib/seo';

// Polices hébergées avec le site (aucun appel à un service externe : plus rapide, conforme RGPD, build hors ligne).
const serif = localFont({
  src: [
    { path: './fonts/cormorant-garamond-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './fonts/cormorant-garamond-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: './fonts/cormorant-garamond-latin-700-normal.woff2', weight: '700', style: 'normal' },
    { path: './fonts/cormorant-garamond-latin-500-italic.woff2', weight: '500', style: 'italic' },
    { path: './fonts/cormorant-garamond-latin-600-italic.woff2', weight: '600', style: 'italic' },
  ],
  variable: '--font-serif',
  display: 'swap',
  fallback: ['Georgia', 'Times New Roman', 'serif'],
});

const sans = localFont({
  src: [{ path: './fonts/inter-latin-wght-normal.woff2', weight: '100 900', style: 'normal' }],
  variable: '--font-sans',
  display: 'swap',
  fallback: ['system-ui', 'Segoe UI', 'Arial', 'sans-serif'],
});

const siteUrl = SITE_URL;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'José Kaputa Lota — Directeur général | HEC Kinshasa',
    template: '%s | José Kaputa Lota',
  },
  description:
    "Plateforme institutionnelle et personnelle de José Kaputa Lota, Directeur général de la Haute École de Commerce de Kinshasa.",
  keywords: [
    'José Kaputa Lota',
    'HEC Kinshasa',
    'Haute École de Commerce de Kinshasa',
    'Directeur général académique',
    'enseignement supérieur RDC',
  ],
  openGraph: {
    type: 'website',
    locale: 'fr_CD',
    siteName: SITE_NAME,
    title: 'José Kaputa Lota — Directeur général | HEC Kinshasa',
    description:
      "Plateforme institutionnelle et personnelle de José Kaputa Lota, Directeur général de la Haute École de Commerce de Kinshasa.",
    url: siteUrl,
    images: [{ url: DEFAULT_OG_IMAGE }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'José Kaputa Lota — Directeur général | HEC Kinshasa',
    description:
      "Plateforme institutionnelle et personnelle du Directeur général de la HEC de Kinshasa.",
    images: [DEFAULT_OG_IMAGE],
  },
  alternates: { canonical: '/' },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#0B2A5B' };

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: 'José Kaputa Lota',
    birthDate: '1959-12-14',
    birthPlace: { '@type': 'Place', name: 'Lubao, Lomami, République démocratique du Congo' },
    jobTitle: 'Directeur général',
    worksFor: {
      '@type': 'EducationalOrganization',
      name: 'Haute École de Commerce de Kinshasa',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Kinshasa',
        addressCountry: 'CD',
      },
    },
    url: siteUrl,
    image: `${siteUrl}${DEFAULT_OG_IMAGE}`,
  };

  return (
    <html lang="fr" className={`${serif.variable} ${sans.variable}`}>
      <body className="font-sans">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd(ld) }}
        />
        <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-navy focus:px-4 focus:py-3 focus:text-gold">Aller au contenu</a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
