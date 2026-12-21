import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, Download } from 'lucide-react';
import { PageShell, PageHero } from '@/components/page-shell';
import { Reveal } from '@/components/reveal';
import { formatDate, paragraphs, safeUrl } from '@/lib/format';

export type ListEntry = { slug: string; title: string; summary: string | null; image_url: string | null; image_alt: string | null; meta?: string | null };

// Hôtes optimisables : doivent correspondre à images.remotePatterns de next.config.js
function canOptimize(url: string): boolean {
  if (url.startsWith('/')) return true;
  try {
    const host = new URL(url).hostname;
    const supa = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname : null;
    return host === 'images.pexels.com' || host === supa;
  } catch {
    return false;
  }
}

export function ContentImage({ url, alt, priority }: { url: string | null; alt: string | null; priority?: boolean }) {
  const src = safeUrl(url);
  if (!src) return null;
  return (
    <div className="relative aspect-[16/9] w-full overflow-hidden bg-mist">
      {canOptimize(src) ? (
        <Image src={src} alt={alt ?? ''} fill priority={priority} sizes="(min-width: 1024px) 768px, 100vw" className="object-cover" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt ?? ''} loading={priority ? 'eager' : 'lazy'} className="absolute inset-0 h-full w-full object-cover" />
      )}
    </div>
  );
}

export function EntryList({ basePath, entries, ctaLabel = 'Lire la suite' }: { basePath: string; entries: ListEntry[]; ctaLabel?: string }) {
  return (
    <ul className="grid gap-10 md:grid-cols-2">
      {entries.map((e) => (
        <li key={e.slug}>
          <Reveal>
            <article className="group h-full border border-black/10 bg-white">
              <ContentImage url={e.image_url} alt={e.image_alt} />
              <div className="p-6 md:p-8">
                {e.meta ? <p className="text-xs uppercase tracking-[0.16em] text-royal">{e.meta}</p> : null}
                <h2 className="mt-3 font-serif text-2xl font-bold leading-snug text-ink">
                  <Link href={`${basePath}/${e.slug}`} className="underline-offset-4 hover:underline">{e.title}</Link>
                </h2>
                {e.summary ? <p className="mt-3 text-sm leading-relaxed text-steel md:text-base">{e.summary}</p> : null}
                <Link href={`${basePath}/${e.slug}`} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-ink">
                  {ctaLabel} <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            </article>
          </Reveal>
        </li>
      ))}
    </ul>
  );
}

export function ArticleView({
  kicker, backHref, backLabel, title, summary, meta, image, imageAlt, body, documentUrl,
}: {
  kicker: string; backHref: string; backLabel: string; title: string; summary?: string | null;
  meta?: (string | null)[]; image?: string | null; imageAlt?: string | null; body?: string | null; documentUrl?: string | null;
}) {
  const doc = safeUrl(documentUrl);
  return (
    <PageShell>
      <PageHero kicker={kicker} title={title} lead={summary ?? undefined} />
      <article className="bg-white py-12 md:py-20">
        <div className="container-editorial max-w-3xl">
          {meta?.filter(Boolean).length ? (
            <p className="mb-8 text-sm uppercase tracking-[0.14em] text-royal">{meta.filter(Boolean).join(' · ')}</p>
          ) : null}
          <ContentImage url={image ?? null} alt={imageAlt ?? null} priority />
          <div className="mt-8 space-y-5 text-base leading-relaxed text-ink/90 md:text-lg">
            {paragraphs(body).map((p, i) => <p key={i}>{p}</p>)}
          </div>
          {doc ? (
            <a href={doc} className="btn btn-line mt-10" rel="noopener" target="_blank">
              <Download className="h-4 w-4" aria-hidden /> Télécharger le document
            </a>
          ) : null}
          <Link href={backHref} className="mt-12 inline-flex items-center gap-2 text-sm text-steel transition-colors hover:text-ink">
            <ArrowLeft className="h-4 w-4" aria-hidden /> {backLabel}
          </Link>
        </div>
      </article>
    </PageShell>
  );
}

export { formatDate };
