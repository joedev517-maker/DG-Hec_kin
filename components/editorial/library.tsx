import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import { Reveal } from '@/components/reveal';
import type { BookFile } from '@/lib/biography';
import { cn } from '@/lib/utils';

/** Couverture : photographie fournie si elle existe, sinon jaquette typographique (signalée comme telle sous le livre). */
export function BookCover({ book, className }: { book: BookFile; className?: string }) {
  if (book.cover) {
    return (
      <div className={cn('relative aspect-[2/3] w-full overflow-hidden shadow-[0_30px_60px_-25px_rgba(0,0,0,0.55)]', className)}>
        <Image src={book.cover} alt={book.coverAlt ?? `Couverture de l’ouvrage ${book.title}`} fill sizes="(max-width: 768px) 60vw, 22vw" className="object-cover" />
      </div>
    );
  }
  return (
    <div
      role="img"
      aria-label={`Jaquette typographique de l’ouvrage ${book.title}`}
      className={cn('relative flex aspect-[2/3] w-full flex-col justify-between overflow-hidden border border-gold/60 bg-navy p-6 text-white shadow-[0_30px_60px_-25px_rgba(0,0,0,0.55)]', className)}
    >
      <span aria-hidden className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-royal to-navy-deep" />
      <p className="legend !text-gold pl-3">José Kaputa Lota</p>
      <div className="pl-3">
        <p className="font-serif text-[1.65rem] font-semibold leading-tight">{book.title}</p>
        {book.subtitle ? <p className="pull-quote mt-3 text-lg text-mist/80">{book.subtitle}</p> : null}
      </div>
      <p aria-hidden className="pl-3 font-serif text-sm tracking-widest text-gold">{book.publisher ?? ''}</p>
    </div>
  );
}

function Isbn({ book, dark }: { book: BookFile; dark?: boolean }) {
  return (
    <p className={cn('legend', dark && '!text-mist/70')}>
      ISBN {book.isbn}{book.year ? ` · ${book.year}` : ''}{book.publisher ? ` · ${book.publisher}` : ''}
    </p>
  );
}

/** « Bibliothèque intellectuelle » : les ouvrages posés côte à côte, avec résumé, thèmes et lien vers la fiche détaillée. */
export function Library({ books, dark = false }: { books: BookFile[]; dark?: boolean }) {
  return (
    <div className="grid gap-16 md:grid-cols-2 md:gap-14 lg:gap-24">
      {books.map((book, i) => (
        <Reveal key={book.slug} delay={i * 0.12}>
          <article className="grid items-start gap-8 sm:grid-cols-[11rem_1fr] md:grid-cols-1 lg:grid-cols-[12rem_1fr]">
            <Link href={`/publications/${book.slug}`} aria-label={`Fiche de l’ouvrage ${book.title}`} className="mx-auto block w-44 transition-transform duration-500 hover:-translate-y-2 sm:mx-0 md:mx-auto lg:mx-0">
              <BookCover book={book} />
              {!book.cover ? <p className={cn('legend mt-4 !text-[0.65rem] normal-case tracking-normal', dark && '!text-mist/60')}>Visuel typographique, en attendant la couverture.</p> : null}
            </Link>
            <div>
              <Isbn book={book} dark={dark} />
              <h3 className={cn('mt-3 font-serif text-3xl leading-tight', dark ? 'text-white' : 'text-ink')}>{book.title}</h3>
              {book.subtitle ? <p className={cn('pull-quote mt-2 text-xl', dark ? 'text-gold' : 'text-brand')}>{book.subtitle}</p> : null}
              <p className={cn('mt-5 text-[1.05rem] leading-relaxed', dark ? 'text-mist/85' : 'text-ink/80')}>{book.summary}</p>
              <ul className={cn('mt-5 space-y-1.5 text-[0.95rem]', dark ? 'text-mist/75' : 'text-steel')}>
                {book.themes.slice(0, 4).map((t) => (
                  <li key={t} className="flex gap-3"><span aria-hidden className="mt-3 h-px w-4 shrink-0 bg-gold" />{t}</li>
                ))}
              </ul>
              <Link href={`/publications/${book.slug}`} className={cn('group mt-7 inline-flex items-center gap-3 text-sm font-semibold underline-offset-4 hover:underline', dark ? 'text-gold' : 'text-ink')}>
                Ouvrir la fiche de l’ouvrage <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </div>
          </article>
        </Reveal>
      ))}
    </div>
  );
}
