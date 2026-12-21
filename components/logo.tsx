'use client';

import { cn } from '@/lib/utils';
import { useLang } from '@/lib/i18n';

/**
 * Logo du site : médaillon rond réalisé à partir du portrait officiel du Directeur général
 * (simple recadrage, aucune retouche du visage), cerclé de bleu, blanc et jaune.
 * Ce n'est PAS le logo officiel de la HEC.
 */
export function LogoMark({ className, title }: { className?: string; title?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/dg/logo-dg.webp"
      width={512}
      height={512}
      alt={title ?? ''}
      aria-hidden={title ? undefined : true}
      decoding="async"
      className={cn('rounded-full object-cover', className)}
    />
  );
}

export function Logo({ dark, stacked }: { dark?: boolean; stacked?: boolean }) {
  const { t } = useLang();
  return (
    <span className={cn('flex gap-3', stacked ? 'flex-col items-start' : 'items-center')}>
      <LogoMark className={cn('shrink-0', stacked ? 'h-28 w-28' : 'h-12 w-12 md:h-14 md:w-14')} />
      <span className="leading-tight">
        <span className={cn('block font-serif text-lg font-bold', dark ? 'text-white' : 'text-ink')}>José Kaputa Lota</span>
        <span className={cn('block text-xs md:text-sm', dark ? 'text-mist/80' : 'text-steel')}>{t.role}</span>
      </span>
    </span>
  );
}
