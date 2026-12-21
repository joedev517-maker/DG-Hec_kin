'use client';

import Link from 'next/link';
import { motion, MotionConfig } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import { Logo } from '@/components/logo';
import { NAV_LINKS } from '@/lib/site';
import { BOOKS } from '@/lib/biography';
import { useLang, type Dict } from '@/lib/i18n';

const NAV_KEYS: Record<string, keyof Dict> = {
  '/': 'home', '/a-propos': 'aboutPage', '/parcours': 'path', '/pensee': 'thought', '/publications': 'publications', '/vision': 'vision',
  '/discours': 'speeches', '/realisations': 'achievements', '/actualites': 'news', '/agenda': 'agenda', '/galerie': 'gallery', '/contact': 'contact',
};

/** Pied de page institutionnel : identité, navigation complète, publications, parcours, institution, accès, mentions. */
export function SiteFooter() {
  const { t } = useLang();
  const col = 'text-xs font-semibold uppercase tracking-[0.22em] text-gold';
  const link = 'text-mist/80 underline-offset-4 transition-colors hover:text-gold hover:underline';
  return (
    <footer className="border-t-4 border-gold bg-navy text-white" aria-label="Pied de page">
      <MotionConfig reducedMotion="user">
        <motion.div className="container-editorial py-20 md:py-28" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }}>
          <p className="legend !text-gold">Directeur général de la Haute École de Commerce de Kinshasa</p>
          <p className="mt-6 max-w-5xl border-b border-white/15 pb-14 font-serif text-5xl font-semibold leading-[1.02] md:text-8xl">
            José Kaputa Lota<span className="text-gold">.</span>
          </p>

          <div className="grid gap-12 py-14 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
            <div>
              <Logo dark stacked />
              <p className="mt-6 max-w-xs leading-relaxed text-mist/75">{t.footerTagline}</p>
            </div>

            <nav aria-label={t.footerNav}>
              <p className={col}>{t.footerNavTitle}</p>
              <ul className="mt-5 space-y-3">
                {NAV_LINKS.map((l) => (
                  <li key={l.href}><Link href={l.href} className={link}>{NAV_KEYS[l.href] ? t[NAV_KEYS[l.href]] : l.label}</Link></li>
                ))}
              </ul>
            </nav>

            <div>
              <p className={col}>{t.footerWork}</p>
              <ul className="mt-5 space-y-3">
                {BOOKS.map((b) => (
                  <li key={b.slug}><Link href={`/publications/${b.slug}`} className={`${link} font-serif text-lg italic`}>{b.title}</Link></li>
                ))}
                <li><Link href="/pensee" className={link}>{t.thought}</Link></li>
                <li><Link href="/parcours" className={link}>{t.path}</Link></li>
                <li><Link href="/#pensees" className={link}>Pensées et héritage intellectuel</Link></li>
              </ul>
            </div>

            <div>
              <p className={col}>{t.footerInstitution}</p>
              <p className="mt-5 leading-relaxed text-mist/80">{t.footerAddress}<br />{t.footerCountry}</p>
              <Link href="/contact" className="btn btn-line-light mt-6">{t.writeMessage}</Link>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-white/15 pt-8 text-sm text-mist/70">
            <p suppressHydrationWarning>© {new Date().getFullYear()} José Kaputa Lota. {t.rights}</p>
            <div className="flex flex-wrap items-center gap-x-6">
              <Link href="/mentions-legales" className="inline-flex min-h-[2.75rem] items-center hover:text-gold">{t.legal}</Link>
              <Link href="/confidentialite" className="inline-flex min-h-[2.75rem] items-center hover:text-gold">{t.privacy}</Link>
              <Link href="/administration/connexion" className="inline-flex min-h-[2.75rem] items-center text-white/60 underline-offset-4 hover:text-gold hover:underline" data-testid="admin-link">{t.adminSpace}</Link>
            </div>
            <button type="button" aria-label={t.backToTop} onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })} className="btn-icon btn-icon-light">
              <ArrowUp className="h-5 w-5" />
            </button>
          </div>
        </motion.div>
      </MotionConfig>
    </footer>
  );
}
