import { EditorialChapter } from '@/components/editorial/chapter';
import { Library } from '@/components/editorial/library';
import type { BookFile } from '@/lib/biography';
import { Reveal } from '@/components/reveal';
import Link from 'next/link';

export function BooksSection({ books, tone = 'ivory' }: { books: BookFile[]; tone?: 'ivory' | 'dark' }) {
  return (
    <EditorialChapter
      id="publications"
      tone={tone}
      wide
      section={{
        kicker: 'Publications',
        title: 'Des idées mises en perspective, des ouvrages pour transmettre.',
        lead: 'Deux livres consacrés à l’identité africaine, à la culture et au développement.',
        body: '',
      }}
    >
      <Library books={books} dark={tone === 'dark'} />
      <Reveal>
        <p className="mt-16">
          <Link href="/publications" className="btn btn-line">Toute la bibliothèque</Link>
        </p>
      </Reveal>
    </EditorialChapter>
  );
}
