/** Chapitres éditoriaux du site (clés et libellés) — fichier léger, utilisable côté navigateur comme côté serveur. */
export const SECTION_KEYS = ['portrait', 'formation', 'parcours', 'engagement', 'hec', 'pensee', 'vision'] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];

export const SECTION_LABELS: Record<SectionKey, string> = {
  portrait: 'Portrait et biographie longue',
  formation: 'Formation et parcours académique',
  parcours: 'Parcours professionnel et responsabilités publiques (introduction)',
  engagement: 'Engagement politique et expérience institutionnelle',
  hec: 'À la tête de la HEC-Kinshasa',
  pensee: 'Pensée et philosophie',
  vision: 'Vision et responsabilité à la HEC',
};
