import { RichText } from '@/components/rich-text';
import { Reveal } from '@/components/reveal';
import { parseRich, splitSections } from '@/lib/rich-text';
import { cn } from '@/lib/utils';

/**
 * Corps d'un chapitre. Sans intertitre : texte courant avec lettrine. Avec intertitres : introduction, puis une
 * « rangée » par thème (numéro, titre à gauche, paragraphes à droite) — composition de revue, pas de petites cartes.
 */
export function ChapterBody({ body, dark = false }: { body: string | null | undefined; dark?: boolean }) {
  const { intro, sections, outro } = splitSections(parseRich(body));
  return (
    <div>
      {intro.length > 0 && <RichText blocks={intro} dark={dark} dropcap className="max-w-3xl" />}
      {sections.length > 0 && (
        <div className={cn('mt-14 border-t', dark ? 'border-white/15' : 'border-ink/10')}>
          {sections.map((s, i) => (
            <Reveal key={s.title} y={20}>
              <div className={cn('grid gap-4 border-b py-10 md:grid-cols-[17rem_1fr] md:gap-12', dark ? 'border-white/15' : 'border-ink/10')}>
                <div className="flex items-baseline gap-4 md:block">
                  <span aria-hidden className={cn('font-serif text-4xl md:block', dark ? 'text-gold' : 'text-royal')}>{String(i + 1).padStart(2, '0')}</span>
                  <h3 className={cn('font-serif text-2xl leading-snug md:mt-3 md:text-[1.7rem]', dark ? 'text-white' : 'text-ink')}>{s.title}</h3>
                </div>
                <RichText blocks={s.blocks} dark={dark} className="max-w-2xl" />
              </div>
            </Reveal>
          ))}
        </div>
      )}
      {outro.length > 0 && <RichText blocks={outro} dark={dark} className="mt-8 max-w-3xl" />}
    </div>
  );
}
