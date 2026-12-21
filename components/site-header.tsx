'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Logo } from '@/components/logo';
import { LanguageSwitch } from '@/components/language-switch';
import { SiteSearch } from '@/components/site-search';
import { useLang, type Dict } from '@/lib/i18n';

// `key` reste l'identifiant français : il correspond aux attributs data-nav des sections.
const GROUPS: { key: string; label: keyof Dict; links: [string, keyof Dict][] }[] = [
  { key: 'Portrait', label: 'portrait', links: [['/a-propos', 'aboutPage'], ['/parcours', 'path'], ['/vision', 'vision']] },
  { key: 'Œuvre', label: 'work', links: [['/pensee', 'thought'], ['/publications', 'publications'], ['/discours', 'speeches'], ['/realisations', 'achievements']] },
  { key: 'Actualités', label: 'news', links: [['/actualites', 'news'], ['/agenda', 'agenda'], ['/galerie', 'gallery']] },
];

const LINE =
  "relative flex h-11 items-center gap-1.5 text-sm transition-colors hover:text-royal after:absolute after:inset-x-0 after:bottom-1 after:h-0.5 after:origin-left after:bg-royal after:transition-transform after:duration-300";
const lineState = (on: boolean) => (on ? 'font-semibold text-royal after:scale-x-100' : 'text-ink after:scale-x-0 hover:after:scale-x-100');

export function SiteHeader() {
  const pathname = usePathname();
  const { t } = useLang();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));
  const [section, setSection] = useState('');
  const dark = false;

  useEffect(() => {
    setSection('');
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) setSection((e.target as HTMLElement).dataset.nav ?? ''); }),
      { rootMargin: '-45% 0px -50% 0px' }
    );
    document.querySelectorAll('[data-nav]').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);
  const closeAll = () => { setOpen(false); setMenu(null); };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { setOpen(false); setMenu(null); }, [pathname]);

  useEffect(() => {
    if (!open && !menu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const trigger = root.current?.querySelector<HTMLElement>(open ? '[data-burger]' : '[data-trigger][aria-expanded="true"]');
        setOpen(false);
        setMenu(null);
        trigger?.focus();
      }
      if (e.key !== 'Tab' || !open) return;
      const items = Array.from(root.current?.querySelectorAll<HTMLElement>('a, button') ?? []).filter(
        (el) => el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden'
      );
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setMenu(null);
    };
    const wide = window.matchMedia('(min-width: 1024px)');
    const onWide = () => { if (wide.matches) setOpen(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    wide.addEventListener('change', onWide);
    if (open) document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
      wide.removeEventListener('change', onWide);
      document.body.style.overflow = '';
    };
  }, [open, menu]);

  return (
    <div ref={root} data-lenis-prevent={open || undefined}>
      <header
        className={cn(
          'fixed inset-x-0 top-0 z-50 border-b transition-[background-color,box-shadow,border-color] duration-300',
          scrolled && !open ? 'border-b-navy/10 bg-white/95 shadow-[0_4px_20px_-12px_rgba(0,0,0,0.35)] backdrop-blur-md' : open ? 'border-b-transparent bg-white' : 'border-b-navy/10 bg-white shadow-sm',
          ''
        )}
      >
        <div className={cn('container-editorial flex items-center justify-between transition-[height] duration-300', scrolled ? 'h-16 md:h-20' : 'h-[4.25rem] md:h-24')}>
          <Link href="/" onClick={closeAll} className="flex shrink-0 items-center gap-3 whitespace-nowrap" aria-label={t.homeAria}>
            <Logo dark={dark} />
          </Link>

          <nav className="hidden items-center gap-3 lg:flex xl:gap-8" aria-label={t.mainNav}>
            <Link href="/" className={cn(LINE, lineState(pathname === '/' && !section))} aria-current={pathname === '/' ? 'page' : undefined}>{t.home}</Link>
            {GROUPS.map((group, i) => {
              const expanded = menu === group.key;
              const active = section === group.key || group.links.some(([href]) => isActive(href));
              return (
                <div
                  key={group.key}
                  className="relative"
                  onPointerEnter={(e) => { if (e.pointerType === 'mouse') { clearTimeout(timer.current); setMenu(group.key); } }}
                  onPointerLeave={(e) => { if (e.pointerType === 'mouse') timer.current = setTimeout(() => setMenu(null), 250); }}
                  onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setMenu(null); }}
                >
                  <button type="button" data-trigger className={cn(LINE, lineState(active || expanded))} aria-expanded={expanded} aria-controls={`nav-${i}`}
                    onClick={(e) => setMenu(expanded && e.detail === 0 ? null : group.key)}>
                    {t[group.label]}
                    <ChevronDown aria-hidden className={cn('h-3.5 w-3.5 transition-transform duration-300', expanded && 'rotate-180')} />
                  </button>
                  <div id={`nav-${i}`} className={cn('absolute -left-5 top-full pt-3 transition-all duration-200', expanded ? 'visible opacity-100' : 'invisible -translate-y-1 opacity-0')}>
                    <ul className="w-56 border border-ink/10 border-t-2 border-t-royal bg-white py-2 shadow-xl shadow-black/20">
                      {group.links.map(([href, label]) => (
                        <li key={href}>
                          <Link href={href} onClick={closeAll} aria-current={isActive(href) ? 'page' : undefined}
                            className={cn('block border-l-2 px-5 py-3 text-sm transition-colors hover:bg-mist hover:text-royal', isActive(href) ? 'border-royal font-semibold text-royal' : 'border-transparent text-ink')}>
                            {t[label]}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
            <Link href="/contact" aria-current={isActive('/contact') ? 'page' : undefined}
              className={cn('btn min-h-[2.75rem] px-4 py-2 xl:px-6', 'btn-solid')}>
              {t.contact}
            </Link>
            <div className="flex items-center gap-1 border-l border-ink/15 pl-3 xl:pl-6">
              <LanguageSwitch />
              <SiteSearch />
            </div>
          </nav>

          <div className="flex items-center gap-1 lg:hidden">
            <SiteSearch />
            <button type="button" data-burger onClick={() => setOpen((v) => !v)} className="flex h-12 w-12 items-center justify-center text-ink"
              aria-expanded={open} aria-controls="nav-mobile" aria-label={open ? t.closeMenu : t.openMenu}>
              {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </header>

      <div id="nav-mobile" className={cn('fixed inset-0 z-40 flex flex-col bg-white pt-[4.25rem] transition-all duration-300 md:pt-[5.25rem] lg:hidden', open ? 'visible opacity-100' : 'invisible -translate-y-2 opacity-0')}>
        <nav aria-label={t.mobileNav} className="flex-1 overflow-y-auto overscroll-contain px-6">
          <Link href="/" onClick={closeAll} className="block border-b border-ink/10 py-4 font-serif text-2xl text-ink">{t.home}</Link>
          {GROUPS.map((group) => (
            <div key={group.key} className="border-b border-ink/10 py-4">
              <p className="text-xs font-semibold uppercase tracking-widest text-navy">{t[group.label]}</p>
              {group.links.map(([href, label]) => (
                <Link key={href} href={href} onClick={closeAll} aria-current={isActive(href) ? 'page' : undefined}
                  className={cn('flex min-h-[3rem] items-center font-serif text-2xl', isActive(href) ? 'font-semibold text-royal' : 'text-ink')}>
                  {t[label]}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="flex flex-col gap-4 px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4">
          <LanguageSwitch className="self-start" />
          <Link href="/contact" onClick={closeAll} className="btn btn-solid w-full min-h-[3.5rem]">{t.contact}</Link>
        </div>
      </div>
    </div>
  );
}
