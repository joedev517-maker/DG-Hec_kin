'use client';

import Link from 'next/link';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLang } from '@/lib/i18n';
import { PAGES, searchSite } from '@/lib/search-index';

export function SiteSearch({ className, dark }: { className?: string; dark?: boolean }) {
  const { lang, t } = useLang();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const listId = useId();

  const results = useMemo(() => (query.trim() ? searchSite(query, lang) : PAGES.slice(0, 8)), [query, lang]);
  const close = () => { setOpen(false); setQuery(''); setActive(0); trigger.current?.focus(); };

  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  useEffect(() => { setActive(0); }, [query]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(i + 1, Math.max(results.length - 1, 0))); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter') {
      const hit = results[active];
      if (hit) { e.preventDefault(); (document.getElementById(`${listId}-${active}`) as HTMLAnchorElement | null)?.click(); }
    }
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t.search}
        aria-haspopup="dialog"
        className={cn('flex h-11 w-11 items-center justify-center rounded-full transition-colors', dark ? 'text-white hover:bg-white/10' : 'text-ink hover:bg-mist', className)}
      >
        <Search aria-hidden className="h-5 w-5" />
      </button>

      {open && createPortal(
        <div className="fixed inset-0 z-[60] flex items-start justify-center bg-navy/50 px-4 pt-[10vh] backdrop-blur-sm" data-lenis-prevent onPointerDown={(e) => { if (e.target === e.currentTarget) close(); }}>
          <div role="dialog" aria-modal="true" aria-labelledby={titleId} onKeyDown={onKeyDown} className="w-full max-w-xl overflow-hidden bg-white shadow-2xl">
            <h2 id={titleId} className="sr-only">{t.searchTitle}</h2>
            <div className="flex items-center gap-3 border-b border-black/10 px-4">
              <Search aria-hidden className="h-5 w-5 shrink-0 text-steel" />
              <input
                ref={input}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                aria-controls={listId}
                aria-activedescendant={results[active] ? `${listId}-${active}` : undefined}
                className="h-14 w-full bg-transparent text-base text-ink outline-none placeholder:text-steel/70 [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
              />
              <button type="button" onClick={close} aria-label={t.searchClose} className="flex h-10 w-10 shrink-0 items-center justify-center text-steel hover:text-ink">
                <X aria-hidden className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-[55vh] overflow-y-auto overscroll-contain">
              {!query.trim() && <p className="px-5 pt-4 text-xs text-royal">{t.searchSuggestions}</p>}
              {results.length === 0 ? (
                <p role="status" className="px-5 py-8 text-sm text-steel">{t.searchEmpty}</p>
              ) : (
                <ul id={listId} role="listbox" className="py-2">
                  {results.map((r, i) => (
                    <li key={`${r.href}-${r.title.fr}-${i}`} role="option" aria-selected={i === active}>
                      <Link
                        id={`${listId}-${i}`}
                        href={r.href}
                        onClick={() => { setOpen(false); setQuery(''); }}
                        onPointerMove={() => setActive(i)}
                        tabIndex={-1}
                        className={cn('block border-l-2 px-5 py-3 transition-colors', i === active ? 'border-gold bg-mist' : 'border-transparent')}
                      >
                        <span className="block text-sm font-medium text-ink">{r.title[lang]}</span>
                        <span className="mt-0.5 block text-xs text-steel">{r.text[lang]}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <p className="border-t border-black/5 px-5 py-3 text-xs text-steel">
              {query.trim() ? `${results.length} ${t.searchResults} · ` : ''}{t.searchHint}
            </p>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
