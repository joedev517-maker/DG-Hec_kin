'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type Lang = 'fr' | 'en';

const STORAGE_KEY = 'dghec-lang';

const DICT = {
  fr: {
    role: 'Directeur général, HEC Kinshasa',
    home: 'Accueil',
    contact: 'Contact',
    portrait: 'Portrait',
    work: 'Œuvre',
    news: 'Actualités',
    aboutPage: 'Portrait',
    path: 'Parcours',
    vision: 'Vision',
    achievements: 'Réalisations',
    publications: 'Publications',
    thought: 'Pensée',
    speeches: 'Discours',
    legal: 'Mentions légales',
    footerWork: 'Œuvre',
    footerInstitution: 'Institution',
    footerAccess: 'Accès',
    agenda: 'Agenda',
    gallery: 'Galerie',
    mainNav: 'Principale',
    mobileNav: 'Menu mobile',
    openMenu: 'Ouvrir le menu',
    closeMenu: 'Fermer le menu',
    homeAria: 'José Kaputa Lota, accueil',
    langLabel: 'Langue',
    switchToFr: 'Passer le site en français',
    switchToEn: 'Switch the site to English',
    search: 'Rechercher',
    searchTitle: 'Rechercher sur le site',
    searchPlaceholder: 'Rechercher une page, un sujet…',
    searchClose: 'Fermer la recherche',
    searchEmpty: 'Aucun résultat pour cette recherche.',
    searchHint: 'Pages du site et étapes du parcours. Flèches pour naviguer, Entrée pour ouvrir, Échap pour fermer.',
    searchResults: 'résultat(s)',
    searchSuggestions: 'Pages du site',
    footerTitle: 'Haute École de Commerce de Kinshasa',
    footerTagline: 'Biographie, pensée, publications et responsabilités du Directeur général.',
    footerNav: 'Pied de page',
    footerNavTitle: 'Navigation',
    footerAddress: 'Haute École de Commerce de Kinshasa',
    footerCountry: 'Kinshasa, République démocratique du Congo',
    writeMessage: 'Écrire un message',
    rights: 'Tous droits réservés.',
    privacy: 'Confidentialité',
    adminSpace: 'Espace administration',
    backToTop: 'Retour en haut',
  },
  en: {
    role: 'Director General, HEC Kinshasa',
    home: 'Home',
    contact: 'Contact',
    portrait: 'Profile',
    work: 'Work',
    news: 'News',
    aboutPage: 'About',
    path: 'Career',
    vision: 'Vision',
    achievements: 'Achievements',
    publications: 'Publications',
    thought: 'Thought',
    speeches: 'Speeches',
    legal: 'Legal notice',
    footerWork: 'Work',
    footerInstitution: 'Institution',
    footerAccess: 'Access',
    agenda: 'Agenda',
    gallery: 'Gallery',
    mainNav: 'Main',
    mobileNav: 'Mobile menu',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    homeAria: 'José Kaputa Lota, home',
    langLabel: 'Language',
    switchToFr: 'Passer le site en français',
    switchToEn: 'Switch the site to English',
    search: 'Search',
    searchTitle: 'Search the site',
    searchPlaceholder: 'Search a page or a topic…',
    searchClose: 'Close search',
    searchEmpty: 'No results for this search.',
    searchHint: 'Site pages and career milestones. Arrow keys to move, Enter to open, Esc to close.',
    searchResults: 'result(s)',
    searchSuggestions: 'Site pages',
    footerTitle: 'Haute École de Commerce de Kinshasa',
    footerTagline: 'Career, vision and publications of the Director General.',
    footerNav: 'Footer',
    footerNavTitle: 'Navigation',
    footerAddress: 'Haute École de Commerce de Kinshasa',
    footerCountry: 'Kinshasa, Democratic Republic of the Congo',
    writeMessage: 'Write a message',
    rights: 'All rights reserved.',
    privacy: 'Privacy',
    adminSpace: 'Administration area',
    backToTop: 'Back to top',
  },
} as const;

export type Dict = { [K in keyof (typeof DICT)['fr']]: string };

type Ctx = { lang: Lang; setLang: (lang: Lang) => void; t: Dict };

const LanguageContext = createContext<Ctx>({ lang: 'fr', setLang: () => {}, t: DICT.fr });

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('fr');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'fr' || saved === 'en') setLangState(saved);
    } catch {
      /* stockage indisponible : on reste en français */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignoré */
    }
  }, []);

  const value = useMemo(() => ({ lang, setLang, t: DICT[lang] as Dict }), [lang, setLang]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLang() {
  return useContext(LanguageContext);
}
