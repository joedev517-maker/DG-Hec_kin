import type { ReactNode } from 'react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { ScrollProgress } from '@/components/scroll-progress';
import { SmoothScroll } from '@/components/smooth-scroll';

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <>
      <SmoothScroll />
      <SiteHeader />
      <ScrollProgress />
      <main id="contenu" className="pt-16 md:pt-20">{children}</main>
      <SiteFooter />
    </>
  );
}

export function PageHero({
  kicker,
  title,
  lead,
}: {
  kicker: string;
  title: string;
  lead?: string;
}) {
  return (
    <section className="border-b-4 border-gold bg-navy text-white">
      <div className="container-editorial pb-16 pt-20 md:pb-24 md:pt-32">
        <div className="flex items-center gap-5">
          <span aria-hidden className="rule-gold w-20" />
          <p className="legend !text-gold">{kicker}</p>
        </div>
        <h1 className="mt-8 max-w-4xl font-serif text-4xl font-semibold leading-[1.05] md:text-7xl">
          {title.split(' ').map((word, w) => (
            <span key={w}><span className="word" style={{ animationDelay: `${w * 70}ms` }}>{word}</span>{' '}</span>
          ))}
        </h1>
        {lead ? (
          <p className="pull-quote mt-8 max-w-2xl text-2xl leading-snug text-mist/85">
            {lead}
          </p>
        ) : null}
      </div>
    </section>
  );
}
