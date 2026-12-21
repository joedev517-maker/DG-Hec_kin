'use client';

import { cn } from '@/lib/utils';
import { useLang, type Lang } from '@/lib/i18n';

const OPTIONS: { lang: Lang; label: string }[] = [
  { lang: 'fr', label: 'FR' },
  { lang: 'en', label: 'EN' },
];

export function LanguageSwitch({ className, dark }: { className?: string; dark?: boolean }) {
  const { lang, setLang, t } = useLang();
  return (
    <div role="group" aria-label={t.langLabel} className={cn('inline-flex items-center overflow-hidden rounded-sm border text-xs font-semibold', dark ? 'border-white/25 bg-transparent' : 'border-black/10 bg-white', className)}>
      {OPTIONS.map((o) => {
        const on = lang === o.lang;
        return (
          <button
            key={o.lang}
            type="button"
            lang={o.lang}
            aria-pressed={on}
            aria-label={o.lang === 'fr' ? t.switchToFr : t.switchToEn}
            onClick={() => setLang(o.lang)}
            className={cn('min-h-[2.25rem] min-w-[2.5rem] px-3 transition-colors', on ? (dark ? 'bg-gold text-ink' : 'bg-brand text-white') : (dark ? 'text-mist hover:text-gold' : 'text-steel hover:text-ink'))}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
