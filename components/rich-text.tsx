import { Fragment } from 'react';
import { parseInline, parseRich, type RichBlock } from '@/lib/rich-text';
import { cn } from '@/lib/utils';

function Inline({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((p, i) =>
        p.bold ? <strong key={i}>{p.text}</strong> : p.italic ? <em key={i}>{p.text}</em> : <Fragment key={i}>{p.text}</Fragment>,
      )}
    </>
  );
}

/** Rend le balisage éditorial (voir lib/rich-text.ts). Serveur ou navigateur : aucun état, aucun HTML brut. */
export function RichText({ value, blocks: given, dark = false, dropcap = false, className }: { value?: string | null; blocks?: RichBlock[]; dark?: boolean; dropcap?: boolean; className?: string }) {
  const blocks = given ?? parseRich(value);
  if (blocks.length === 0) return null;
  return (
    <div className={cn('prose-editorial', dark && 'on-dark', dropcap && 'dropcap', className)}>
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'h2':
            return <h3 key={i} className={cn('mt-12 font-serif text-3xl leading-tight md:text-4xl', dark ? 'text-white' : 'text-ink')}><Inline text={b.text} /></h3>;
          case 'h3':
            return <h4 key={i} className={cn('mt-10 font-serif text-2xl leading-snug', dark ? 'text-gold' : 'text-brand')}><Inline text={b.text} /></h4>;
          case 'quote':
            return (
              <blockquote key={i} className={cn('my-10 border-l-2 border-gold pl-6 md:pl-8')}>
                <p className={cn('pull-quote !text-2xl !leading-snug md:!text-3xl', dark ? '!text-white' : '!text-ink')}>« <Inline text={b.text} /> »</p>
                {b.cite ? <footer className={cn('legend mt-4', dark && '!text-gold')}>{b.cite}</footer> : null}
              </blockquote>
            );
          case 'caption':
            return <p key={i} className={cn('legend !mt-5 !text-[0.78rem] !leading-relaxed', dark && '!text-mist/70')}><Inline text={b.text} /></p>;
          case 'list':
            return (
              <ul key={i} className="my-6 space-y-2 pl-1">
                {b.items.map((it, j) => (
                  <li key={j} className={cn('flex gap-3 text-lg leading-relaxed', dark ? 'text-mist/85' : 'text-ink/80')}>
                    <span aria-hidden className="mt-3 h-px w-5 shrink-0 bg-gold" />
                    <span><Inline text={it} /></span>
                  </li>
                ))}
              </ul>
            );
          default:
            return <p key={i}><Inline text={b.text} /></p>;
        }
      })}
    </div>
  );
}
