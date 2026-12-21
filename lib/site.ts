export const NAV_LINKS = [
  { href: '/', label: 'Accueil' },
  { href: '/a-propos', label: 'Portrait' },
  { href: '/parcours', label: 'Parcours' },
  { href: '/pensee', label: 'Pensée' },
  { href: '/publications', label: 'Publications' },
  { href: '/vision', label: 'Vision' },
  { href: '/discours', label: 'Discours' },
  { href: '/realisations', label: 'Réalisations' },
  { href: '/actualites', label: 'Actualités' },
  { href: '/agenda', label: 'Agenda' },
  { href: '/galerie', label: 'Galerie' },
  { href: '/contact', label: 'Contact' },
] as const;

// Photographies officielles fournies par le client.
export const PORTRAIT_URL = '/images/dg/portrait.webp';

export const CAMPUS_URL = '/images/dg/podium.webp';

export const LECTURE_HALL_URL = '/images/dg/stage.webp';

export const MEETING_URL = '/images/dg/tribune.webp';

/** Catégories de la galerie (ordre d'affichage). */
export const GALLERY_CATEGORIES = [
  'Portraits officiels',
  'Activités académiques',
  'Cérémonies',
  'Rencontres institutionnelles',
  'Conférences',
  'Publications et événements intellectuels',
] as const;

/**
 * Photographies fournies avec le projet, affichées tant qu'aucune photographie n'est publiée dans l'administration.
 * Les légendes décrivent seulement ce qui est visible : aucun événement, lieu ou date n'est inventé.
 */
export const STOCK_GALLERY = [
  { src: '/images/dg/portrait.webp', alt: 'Portrait officiel de José Kaputa Lota en toge académique', category: 'Portraits officiels', caption: 'Portrait officiel en toge académique de la HEC-Kin.' },
  { src: '/images/dg/suit.webp', alt: 'Portrait de José Kaputa Lota en costume', category: 'Portraits officiels', caption: 'Portrait en costume.' },
  { src: '/images/dg/podium.webp', alt: 'À la tribune de la Haute École de Commerce de Kinshasa', category: 'Cérémonies', caption: 'À la tribune, lors d’une cérémonie de la HEC-Kin.' },
  { src: '/images/dg/stage.webp', alt: 'Cérémonie académique à la HEC-Kin', category: 'Cérémonies', caption: 'Cérémonie académique à la HEC-Kin.' },
  { src: '/images/dg/tribune.webp', alt: 'Autorités académiques en tenue de cérémonie', category: 'Rencontres institutionnelles', caption: 'Autorités académiques en tenue de cérémonie.' },
  { src: '/images/dg/ceremony.webp', alt: 'Cérémonie académique sur le campus', category: 'Activités académiques', caption: 'Cérémonie académique sur le campus.' },
  { src: '/images/dg/campus-nuit.webp', alt: 'Le campus de la HEC-Kin de nuit', category: 'Activités académiques', caption: 'Le campus de la HEC-Kin de nuit.' },
];
