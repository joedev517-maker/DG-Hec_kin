import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { PageShell } from '@/components/page-shell';
import { BookCover } from '@/components/editorial/library';
import { RichText } from '@/components/rich-text';
import { Reveal } from '@/components/reveal';
import { loadBook, loadBooks } from '@/lib/library';
import { pageMetadata, jsonLd, SITE_URL } from '@/lib/seo';
import { richToPlain } from '@/lib/rich-text';

export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const book = await loadBook(slug);
  if (!book) return { title: 'Ouvrage introuvable', robots: { index: false, follow: false } };
  return pageMetadata({
    title: book.title,
    description: book.summary || richToPlain(book.presentation).slice(0, 160),
    path: `/publications/${book.slug}`,
    image: book.cover ?? undefined,
  });
}

export default async function BookPage({ params }: Props) {
  const { slug } = await params;
  const [book, all] = await Promise.all([loadBook(slug), loadBooks()]);
  if (!book) notFound();
  const others = all.filter((b) => b.slug !== book.slug);
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Book',
    name: book.title,
    ...(book.subtitle ? { alternativeHeadline: book.subtitle } : {}),
    author: { '@type': 'Person', name: 'José Kaputa Lota' },
    ...(book.isbn ? { isbn: book.isbn } : {}),
    ...(book.year ? { datePublished: book.year } : {}),
    ...(book.publisher ? { publisher: { '@type': 'Organization', name: book.publisher } } : {}),
    url: `${SITE_URL}/publications/${book.slug}`,
  };
  const refs: [string, string][] = [
    ['Auteur', 'José Kaputa Lota'],
    ...(book.isbn ? [['ISBN', book.isbn] as [string, string]] : []),
    ...(book.publisher ? [['Éditeur', book.publisher] as [string, string]] : []),
    ...(book.year ? [['Année', book.year] as [string, string]] : []),
  ];

  return (
    <PageShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <section className="border-b-4 border-gold bg-navy text-white">
        <div className="container-editorial grid items-center gap-12 pb-20 pt-16 md:pt-28 lg:grid-cols-[18rem_1fr] lg:gap-20">
          <div className="mx-auto w-52 lg:w-full"><BookCover book={book} /></div>
          <div>
            <Link href="/publications" className="inline-flex items-center gap-2 text-sm text-gold hover:underline"><ArrowLeft className="h-4 w-4" aria-hidden /> Toutes les publications</Link>
            <h1 className="mt-6 font-serif text-4xl font-semibold leading-tight md:text-6xl">{book.title}</h1>
            {book.subtitle ? <p className="pull-quote mt-4 text-3xl text-gold">{book.subtitle}</p> : null}
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-mist/85">{book.summary}</p>
          </div>
        </div>
      </section>

      <section className="bg-white py-20 md:py-28">
        <div className="container-editorial grid gap-16 lg:grid-cols-[1fr_0.55fr] lg:gap-24">
          <div>
            <Reveal><p className="legend">Présentation éditoriale</p></Reveal>
            <RichText value={book.presentation} dropcap className="mt-6 max-w-2xl" />
            {book.themes.length > 0 ? (
              <Reveal>
                <h2 className="mt-14 font-serif text-3xl text-ink">Les thèmes de l’ouvrage</h2>
                <ul className="mt-6 space-y-3">
                  {book.themes.map((t) => (
                    <li key={t} className="flex gap-4 text-lg text-ink/80"><span aria-hidden className="mt-3.5 h-px w-6 shrink-0 bg-gold" />{t}</li>
                  ))}
                </ul>
              </Reveal>
            ) : null}
          </div>
          <aside aria-label="Références bibliographiques">
            <Reveal>
              <div className="border border-ink/15 bg-mist p-8">
                <h2 className="font-serif text-2xl text-ink">Références</h2>
                <dl className="mt-6 space-y-4">
                  {refs.map(([k, v]) => (
                    <div key={k}><dt className="legend">{k}</dt><dd className="mt-1 text-lg text-ink">{v}</dd></div>
                  ))}
                </dl>
                {book.source ? <p className="mt-6 border-t border-ink/10 pt-4 text-sm leading-relaxed text-steel">Source de la présentation : {book.source}</p> : null}
              </div>
            </Reveal>
          </aside>
        </div>
      </section>

      {others.length > 0 ? (
        <section className="bg-mist py-16">
          <div className="container-editorial">
            <p className="legend">Du même auteur</p>
            <ul className="mt-6 space-y-3">
              {others.map((b) => (<li key={b.slug}><Link href={`/publications/${b.slug}`} className="font-serif text-2xl text-ink underline-offset-4 hover:text-brand hover:underline">{b.title}</Link></li>))}
            </ul>
          </div>
        </section>
      ) : null}
    </PageShell>
  );
}
