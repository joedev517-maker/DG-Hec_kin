import { BOOKS, TIMELINE } from '@/lib/biography';
import type { Lang } from '@/lib/i18n';

export type SearchEntry = {
  href: string;
  kind: 'page' | 'parcours';
  title: Record<Lang, string>;
  text: Record<Lang, string>;
  keywords: string;
};

const page = (href: string, fr: string, en: string, frText: string, enText: string, keywords = ''): SearchEntry => ({
  href,
  kind: 'page',
  title: { fr, en },
  text: { fr: frText, en: enText },
  keywords,
});

export const PAGES: SearchEntry[] = [
  page('/', 'Accueil', 'Home', 'Page d’accueil du site', 'Site home page', 'home'),
  page('/a-propos', 'Portrait et biographie', 'Profile and biography', 'Biographie de José Kaputa Lota', 'Biography of José Kaputa Lota', 'biographie biography presentation profil lubao naissance'),
  page('/parcours', 'Parcours', 'Career', 'Études, enseignement et fonctions publiques', 'Studies, teaching and public service', 'carriere career etudes studies'),
  page('/pensee', 'Pensée et philosophie', 'Thought and philosophy', 'Identité africaine, occidentalité, développement', 'African identity, westernness, development', 'philosophie philosophy identite culture developpement endogene neocolonialisme'),
  page('/vision', 'Vision et responsabilité', 'Vision', 'Orientations pour l’institution', 'Directions for the institution', 'orientations gouvernance recherche'),
  page('/realisations', 'Réalisations', 'Achievements', 'Portfolio des réalisations', 'Portfolio of achievements', 'portfolio projets projects'),
  page('/publications', 'Publications', 'Publications', 'Ouvrages publiés', 'Published books', 'livres books ouvrages harmattan isbn'),
  page('/actualites', 'Actualités', 'News', 'Communiqués et annonces officielles', 'Official announcements and press releases', 'news communiques'),
  page('/agenda', 'Agenda', 'Agenda', 'Activités à venir et passées', 'Upcoming and past activities', 'evenements events'),
  page('/galerie', 'Galerie', 'Gallery', 'Photographies', 'Photographs', 'photos images'),
  page('/discours', 'Discours & documents', 'Speeches & documents', 'Allocutions et documents officiels', 'Speeches and official documents', 'allocutions speeches pdf'),
  page('/contact', 'Contact', 'Contact', 'Écrire un message', 'Send a message', 'message formulaire form'),
  page('/mentions-legales', 'Mentions légales', 'Legal notice', 'Éditeur, hébergement, droits', 'Publisher, hosting, rights', 'legal'),
  page('/confidentialite', 'Confidentialité', 'Privacy', 'Politique de confidentialité', 'Privacy policy', 'privacy donnees data'),
];

// Étapes du parcours : textes validés, disponibles en français uniquement.
const PARCOURS_ENTRIES: SearchEntry[] = TIMELINE.map((it) => {
  const label = [it.title, it.organization].filter(Boolean).join(' — ');
  return {
    href: '/parcours',
    kind: 'parcours' as const,
    title: { fr: label, en: label },
    text: { fr: it.period || 'Parcours', en: it.period || 'Career' },
    keywords: `${label} ${it.period}`,
  };
});

// Ouvrages : titres validés, disponibles en français uniquement.
const BOOK_ENTRIES: SearchEntry[] = BOOKS.map((book) => ({
  href: `/publications/${book.slug}`,
  kind: 'parcours' as const,
  title: { fr: book.title, en: book.title },
  text: { fr: book.year ? `Publié en ${book.year}` : 'Ouvrage', en: book.year ? `Published in ${book.year}` : 'Book' },
  keywords: `${book.title} ${book.isbn} ${book.themes.join(' ')}`,
}));

export const SEARCH_INDEX: SearchEntry[] = [...PAGES, ...BOOK_ENTRIES, ...PARCOURS_ENTRIES];

export function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, ' ')
    .toLowerCase();
}

export function searchSite(query: string, lang: Lang): SearchEntry[] {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];
  const scored: { entry: SearchEntry; score: number }[] = [];
  for (const entry of SEARCH_INDEX) {
    const title = normalize(`${entry.title.fr} ${entry.title.en}`);
    const rest = normalize(`${entry.text.fr} ${entry.text.en} ${entry.keywords}`);
    let score = 0;
    let ok = true;
    for (const term of terms) {
      if (title.includes(term)) score += title.startsWith(term) ? 4 : 3;
      else if (rest.includes(term)) score += 1;
      else { ok = false; break; }
    }
    if (ok) scored.push({ entry, score: score + (entry.kind === 'page' ? 0.5 : 0) });
  }
  void lang;
  return scored.sort((a, b) => b.score - a.score).map((s) => s.entry).slice(0, 12);
}
