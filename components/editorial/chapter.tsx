import type { ReactNode } from 'react';
import { Reveal } from '@/components/reveal';
import { ParallaxImage } from '@/components/editorial/parallax-image';
import { ChapterBody } from '@/components/editorial/chapter-body';
import type { EditorialSection } from '@/lib/editorial';
import { cn } from '@/lib/utils';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

type Tone = 'ivory' | 'white' | 'dark';
const BG: Record<Tone, string> = { ivory: 'bg-mist', white: 'bg-white', dark: 'bg-navy' };

/**
 * Chapitre éditorial : filet or + numéro de chapitre, grand titre, chapeau en italique, photographie composée en
 * asymétrie à côté du texte, puis corps du chapitre. Utilisé sur l'accueil, les pages et l'aperçu de l'administration.
 */
export function EditorialChapter({ section, number, tone = 'white', imageSide = 'right', id, children, wide = false }: {
  section: Pick<EditorialSection, 'kicker' | 'title' | 'lead' | 'body' | 'image' | 'imageAlt' | 'imageCaption'>;
  number?: number;
  tone?: Tone;
  imageSide?: 'left' | 'right';
  id?: string;
  children?: ReactNode;
  /** Corps sur toute la largeur (chronologies, bibliothèques) plutôt qu'à côté de la photographie. */
  wide?: boolean;
}) {
  const dark = tone === 'dark';
  const hasImage = !!section.image && !wide;
  return (
    <section id={id} className={cn('scroll-mt-20 py-24 md:py-36', BG[tone])} aria-labelledby={id ? `${id}-titre` : undefined}>
      <div className="container-editorial">
        <Reveal>
          <div className="flex items-center gap-5">
            <span className={cn('font-serif text-lg', dark ? 'text-gold' : 'text-royal')}>{number ? `Chapitre ${ROMAN[number - 1] ?? number}` : ''}</span>
            <span aria-hidden className="rule-gold w-24" />
            <span className={cn('legend', dark && '!text-mist/70')}>{section.kicker}</span>
          </div>
          <h2 id={id ? `${id}-titre` : undefined} className={cn('mt-8 max-w-4xl font-serif text-4xl leading-[1.08] md:text-6xl', dark ? 'text-white' : 'text-ink')}>{section.title}</h2>
          {section.lead ? <p className={cn('pull-quote mt-8 max-w-3xl text-2xl leading-snug md:text-[1.7rem]', dark ? 'text-mist/85' : 'text-brand')}>{section.lead}</p> : null}
        </Reveal>

        <div className={cn('mt-16 grid gap-14 lg:gap-20', hasImage && 'lg:grid-cols-[1fr_0.62fr] lg:items-start')}>
          <div className={cn(hasImage && imageSide === 'left' && 'lg:order-2')}>
            <ChapterBody body={section.body} dark={dark} />
            {children}
          </div>
          {hasImage ? (
            <div className={cn('mx-auto w-full max-w-md lg:sticky lg:top-28', imageSide === 'left' && 'lg:order-1')}>
              <ParallaxImage src={section.image as string} alt={section.imageAlt ?? ''} caption={section.imageCaption} />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
