import { z } from 'zod';
import { SECTION_KEYS, SECTION_LABELS } from './section-keys';

/**
 * Source UNIQUE de vérité de l'administration : décrit les modules, leurs champs, et sert à la fois
 * à construire les formulaires (navigateur) et les schémas de validation (serveur).
 */
export type FieldType = 'text' | 'textarea' | 'slug' | 'date' | 'datetime' | 'number' | 'select' | 'image' | 'document' | 'rich' | 'boolean';

export interface Field {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  max?: number;
  min?: number;
  rows?: number;
  options?: { value: string; label: string }[];
  help?: string;
  inList?: boolean;
}

export interface Resource {
  key: string;
  table: string;
  label: string;
  singular: string;
  titleField: string;
  fields: Field[];
  hasStatus: boolean;
  singleton?: boolean;
  /** Libellé du bouton/formulaire de création, ex. « Nouvelle actualité ». */
  newLabel: string;
  /** Chemin public pour le lien « Voir sur le site » (si le module a des slugs). */
  publicPath?: string;
}

export const STATUS_OPTIONS = [
  { value: 'draft', label: 'Brouillon (invisible)' },
  { value: 'published', label: 'Publié (visible)' },
  { value: 'archived', label: 'Archivé (invisible)' },
];
export const STATUS_LABEL: Record<string, string> = { draft: 'Brouillon', published: 'Publié', archived: 'Archivé' };

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const T = (name: string, label: string, o: Partial<Field> = {}): Field => ({ name, label, type: 'text', max: 200, ...o });
const TA = (name: string, label: string, o: Partial<Field> = {}): Field => ({ name, label, type: 'textarea', max: 600, rows: 3, ...o });
const VALIDATE: Field[] = [
  { name: 'needs_validation', label: 'Information à valider', type: 'boolean', help: 'Cochez si une date, un intitulé ou un fait doit encore être confirmé. Le point apparaît dans « Informations à valider » du tableau de bord.' },
  T('validation_note', 'Ce qui reste à confirmer', { max: 500 }),
];
const IMG: Field[] = [
  { name: 'image_url', label: 'Image', type: 'image', help: 'JPEG, PNG ou WebP, 5 Mo maximum.' },
  T('image_alt', 'Description de l’image (accessibilité)', { help: 'Obligatoire si une image est ajoutée : décrit l’image aux personnes malvoyantes.' }),
];
const ORDER: Field = { name: 'sort_order', label: 'Ordre d’affichage', type: 'number', min: 0, max: 9999, help: 'Plus petit = affiché en premier.' };
const SLUG: Field = { name: 'slug', label: 'Adresse de la page (slug)', type: 'slug', required: true, max: 120, help: 'Lettres minuscules, chiffres et tirets. Générée depuis le titre ; ne la changez pas après publication.' };

export const RESOURCES: Resource[] = [
  {
    key: 'actualites', newLabel: 'Nouvelle actualité', table: 'news_items', label: 'Actualités', singular: 'actualité', titleField: 'title', hasStatus: true, publicPath: '/actualites',
    fields: [
      T('title', 'Titre', { required: true, max: 300, inList: true }), SLUG,
      TA('summary', 'Résumé (affiché dans la liste)'),
      TA('body', 'Texte complet', { max: 20000, rows: 12, help: 'Séparez les paragraphes par une ligne vide.' }),
      T('category', 'Catégorie', { max: 80 }),
      { name: 'published_at', label: 'Date de publication', type: 'datetime', inList: true, help: 'Laissée vide, la date du jour est utilisée à la publication.' },
      ...IMG,
    ],
  },
  {
    key: 'agenda', newLabel: 'Nouvel événement', table: 'events', label: 'Agenda', singular: 'événement', titleField: 'title', hasStatus: true, publicPath: '/agenda',
    fields: [
      T('title', 'Titre', { required: true, max: 300, inList: true }), SLUG,
      TA('summary', 'Résumé'), TA('body', 'Description complète', { max: 20000, rows: 10 }),
      T('location', 'Lieu', { max: 200 }),
      { name: 'starts_at', label: 'Début', type: 'datetime', required: true, inList: true },
      { name: 'ends_at', label: 'Fin', type: 'datetime' },
      ...IMG,
    ],
  },
  {
    key: 'discours', newLabel: 'Nouveau discours', table: 'speeches', label: 'Discours', singular: 'discours', titleField: 'title', hasStatus: true, publicPath: '/discours',
    fields: [
      T('title', 'Titre', { required: true, max: 300, inList: true }), SLUG,
      TA('summary', 'Résumé'), TA('body', 'Texte intégral', { max: 20000, rows: 14 }),
      T('venue', 'Lieu / contexte', { max: 200 }),
      { name: 'delivered_on', label: 'Date du discours', type: 'date', inList: true },
      { name: 'document_url', label: 'Document officiel (PDF)', type: 'document', help: 'PDF, 10 Mo maximum. Stocké en privé : accessible au public uniquement quand le discours est publié.' },
      ...IMG,
    ],
  },
  {
    key: 'realisations', newLabel: 'Nouvelle réalisation', table: 'achievements', label: 'Réalisations', singular: 'réalisation', titleField: 'title', hasStatus: true, publicPath: '/realisations',
    fields: [
      T('title', 'Titre', { required: true, max: 300, inList: true }), SLUG,
      TA('summary', 'Résumé'), TA('body', 'Contexte, objectifs et résultats vérifiés', { max: 20000, rows: 12 }),
      { name: 'achieved_on', label: 'Date', type: 'date', inList: true }, ORDER, ...IMG,
    ],
  },
  {
    key: 'galerie', newLabel: 'Nouvelle photographie', table: 'gallery_items', label: 'Galerie', singular: 'photographie', titleField: 'title', hasStatus: true,
    fields: [
      T('title', 'Titre', { required: true, max: 300, inList: true }),
      TA('caption', 'Légende', { max: 500 }),
      { name: 'image_url', label: 'Photographie', type: 'image', required: true, help: 'JPEG, PNG ou WebP, 5 Mo maximum.' },
      T('image_alt', 'Description de l’image (accessibilité)', { required: true }),
      { name: 'category', label: 'Catégorie', type: 'select', inList: true, options: ['Portraits officiels', 'Activités académiques', 'Cérémonies', 'Rencontres institutionnelles', 'Conférences', 'Publications et événements intellectuels', 'Campus', 'Rencontres'].map((c) => ({ value: c, label: c })), help: 'Sert de filtre sur la page Galerie.' },
      { name: 'taken_on', label: 'Date de la photo', type: 'date', inList: true }, ORDER,
    ],
  },
  {
    key: 'parcours', newLabel: 'Nouvelle étape de parcours', table: 'career_entries', label: 'Parcours', singular: 'étape de parcours', titleField: 'title', hasStatus: true,
    fields: [
      { name: 'kind', label: 'Type', type: 'select', required: true, inList: true, options: [{ value: 'academique', label: 'Parcours académique' }, { value: 'professionnel', label: 'Parcours professionnel' }, { value: 'public', label: 'Responsabilité publique' }] },
      T('title', 'Intitulé', { required: true, max: 300, inList: true }),
      T('organization', 'Établissement / organisation', { max: 200 }),
      TA('description', 'Description', { max: 3000, rows: 5 }),
      { name: 'start_year', label: 'Année de début', type: 'number', min: 1900, max: 2100 },
      { name: 'end_year', label: 'Année de fin', type: 'number', min: 1900, max: 2100, help: 'Laisser vide si en cours.' },
      ORDER, ...VALIDATE, ...IMG,
    ],
  },
  {
    key: 'publications', newLabel: 'Nouvelle publication', table: 'publications', label: 'Publications', singular: 'publication', titleField: 'title', hasStatus: true, publicPath: '/publications',
    fields: [
      T('title', 'Titre', { required: true, max: 300, inList: true }), SLUG,
      T('subtitle', 'Sous-titre', { max: 300 }),
      { name: 'year', label: 'Année', type: 'number', min: 1900, max: 2100, inList: true },
      T('publisher', 'Éditeur', { max: 200 }),
      T('isbn', 'ISBN', { max: 20, help: 'Tel qu’imprimé sur l’ouvrage (chiffres et tirets). Ne jamais deviner.' }),
      TA('description', 'Résumé court (liste et accueil)', { max: 2000, rows: 3 }),
      { name: 'presentation', label: 'Présentation éditoriale', type: 'rich', max: 20000, rows: 14, help: 'Synthèse originale : ne reproduisez pas le texte de l’ouvrage.' },
      TA('themes', 'Thèmes (un par ligne)', { max: 2000, rows: 6 }),
      T('source_note', 'Source de la présentation', { max: 300, help: 'Ex. quatrième de couverture.' }),
      { name: 'cover_url', label: 'Couverture (photographie originale)', type: 'image', help: 'Seulement si vous disposez de la vraie couverture. Sinon une jaquette typographique est affichée.' },
      T('cover_alt', 'Description de la couverture (accessibilité)'),
      ORDER, ...VALIDATE,
    ],
  },
  {
    key: 'chapitres', newLabel: 'Nouveau chapitre', table: 'site_sections', label: 'Chapitres du site', singular: 'chapitre', titleField: 'title', hasStatus: true, publicPath: undefined,
    fields: [
      { name: 'section_key', label: 'Rubrique du site', type: 'select', required: true, inList: true, options: SECTION_KEYS.map((k) => ({ value: k, label: SECTION_LABELS[k] })), help: 'Une seule version publiée par rubrique : elle remplace le texte de référence du site.' },
      T('title', 'Titre du chapitre', { required: true, max: 300, inList: true }),
      T('kicker', 'Étiquette au-dessus du titre', { max: 120 }),
      TA('lead', 'Chapeau (phrase d’ouverture en italique)', { max: 600, rows: 3 }),
      { name: 'body', label: 'Texte du chapitre', type: 'rich', max: 40000, rows: 18, help: 'Utilisez la barre d’outils : intertitres, paragraphes, citations, légendes. Une ligne vide sépare deux paragraphes.' },
      ...IMG,
      T('image_caption', 'Légende de la photographie', { max: 300 }),
      ORDER, ...VALIDATE,
    ],
  },
  {
    key: 'citations', newLabel: 'Nouvelle citation', table: 'quotes', label: 'Citations sourcées', singular: 'citation', titleField: 'title', hasStatus: true,
    fields: [
      TA('title', 'Citation (mot pour mot)', { required: true, max: 600, rows: 4, inList: true, help: 'Copiée telle quelle depuis l’ouvrage ou le document, sans guillemets.' }),
      T('source_title', 'Ouvrage ou document', { required: true, max: 300, inList: true }),
      T('source_reference', 'Référence précise', { max: 200, help: 'Page, chapitre, ISBN…' }),
      { name: 'verified', label: 'Vérifiée sur le texte original', type: 'boolean', help: 'Obligatoire pour publier : la base de données refuse la publication d’une citation non vérifiée.' },
      ORDER,
    ],
  },
  {
    key: 'profil', newLabel: 'Créer le profil', table: 'profiles', label: 'Biographie', singular: 'profil', titleField: 'full_name', hasStatus: false, singleton: true,
    fields: [
      T('full_name', 'Nom complet', { required: true, max: 120, inList: true }),
      T('title', 'Fonction', { required: true, max: 200 }),
      T('institution', 'Institution', { required: true, max: 200 }),
      TA('short_intro', 'Introduction courte', { required: true, max: 800, rows: 4 }),
      TA('bio_direction', 'Biographie — direction', { required: true, max: 20000, rows: 8 }),
      TA('bio_teaching', 'Biographie — enseignement', { required: true, max: 20000, rows: 8 }),
      TA('bio_politics', 'Biographie — engagement public', { required: true, max: 20000, rows: 8 }),
      { name: 'birth_date', label: 'Date de naissance', type: 'date' },
      T('birth_place', 'Lieu de naissance', { max: 200 }),
      { name: 'photo_url', label: 'Photographie officielle', type: 'image', help: 'JPEG, PNG ou WebP, 5 Mo maximum.' },
    ],
  },
];

export const getResource = (key: string) => RESOURCES.find((r) => r.key === key);

export const slugify = (s: string): string =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);

/**
 * Médias : chemin du site, ou lien https. Quand Supabase est configuré, un lien https doit pointer vers SON stockage
 * (la CSP du site bloquerait de toute façon une image hébergée ailleurs, et un lien externe peut changer sans prévenir).
 */
export function safeUrl(v: string): boolean {
  if (/^\/(?!\/)/.test(v) && !v.includes('\\')) return true;
  const base = (typeof process !== 'undefined' && (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL)) || '';
  try {
    const u = new URL(v);
    if (u.protocol === 'http:') {
      // http n'est toléré que pour un Supabase local de développement (boucle locale), jamais en production.
      return !!base && ['localhost', '127.0.0.1'].includes(u.hostname) && u.host === new URL(base).host;
    }
    if (u.protocol !== 'https:') return false;
    return !base || u.host === new URL(base).host;
  } catch {
    return false;
  }
}

function baseSchema(f: Field): z.ZodTypeAny {
  switch (f.type) {
    case 'text': return z.string().trim().max(f.max ?? 200, `${f.max ?? 200} caractères maximum.`);
    case 'rich':
    case 'textarea': return z.string().trim().max(f.max ?? 600, `${f.max ?? 600} caractères maximum.`);
    case 'slug': return z.string().trim().max(120).regex(SLUG_PATTERN, 'Lettres minuscules, chiffres et tirets uniquement.');
    case 'date': return z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date invalide.').refine((v) => !Number.isNaN(Date.parse(v)), 'Date invalide.');
    case 'datetime': return z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Date invalide.').transform((v) => new Date(v).toISOString());
    case 'number': return z.number({ invalid_type_error: 'Nombre invalide.' }).int('Nombre entier requis.').min(f.min ?? 0, `Minimum ${f.min ?? 0}.`).max(f.max ?? 9999, `Maximum ${f.max ?? 9999}.`);
    case 'select': return z.enum((f.options ?? []).map((o) => o.value) as [string, ...string[]], { errorMap: () => ({ message: 'Choix invalide.' }) });
    case 'boolean': return z.boolean();
    case 'image':
    case 'document': return z.string().trim().max(600).refine(safeUrl, 'Lien invalide (https:// ou chemin du site uniquement).');
  }
}

/** Valide un champ : '' / absent => null (ou erreur « obligatoire »). */
function fieldSchema(f: Field): z.ZodTypeAny {
  if (f.type === 'boolean') return z.preprocess((v) => v === true || v === 'true', z.boolean());
  const pre = (v: unknown) => {
    if (typeof v === 'string') {
      const t = v.trim();
      if (t === '') return null;
      if (f.type === 'number') return Number(t);
      return t;
    }
    return v === undefined ? null : v;
  };
  const base = baseSchema(f);
  return f.required
    ? z.preprocess(pre, z.union([z.null(), base]).refine((v) => v !== null, { message: 'Ce champ est obligatoire.' }))
    : z.preprocess(pre, base.nullable());
}

/** Schéma serveur d'un module. Les clés inconnues (id, created_at, status forgé…) sont supprimées. */
export function buildSchema(res: Resource, partial = false) {
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const f of res.fields) shape[f.name] = fieldSchema(f);
  if (res.hasStatus) shape.status = z.enum(['draft', 'published', 'archived'], { errorMap: () => ({ message: 'Statut invalide.' }) });
  let obj: z.ZodTypeAny = z.object(shape);
  if (partial) obj = (obj as z.ZodObject<Record<string, z.ZodTypeAny>>).partial();
  const hasImg = res.fields.some((f) => f.name === 'image_url') && res.fields.some((f) => f.name === 'image_alt');
  return obj.superRefine((val: Record<string, unknown>, ctx) => {
    if (hasImg && val.image_url && 'image_alt' in val && !val.image_alt) {
      ctx.addIssue({ code: 'custom', path: ['image_alt'], message: 'Décrivez l’image (accessibilité).' });
    }
    if (res.key === 'citations' && 'verified' in val && val.status === 'published' && !val.verified) {
      ctx.addIssue({ code: 'custom', path: ['verified'], message: 'Une citation doit être vérifiée sur le texte original avant publication.' });
    }
    if (res.key === 'agenda' && val.starts_at && val.ends_at && Date.parse(val.ends_at as string) < Date.parse(val.starts_at as string)) {
      ctx.addIssue({ code: 'custom', path: ['ends_at'], message: 'La fin doit être après le début.' });
    }
  });
}

/** Module → action de permission requise pour le modifier. */
export const resourcePermission = (res: Pick<Resource, 'singleton'>) => (res.singleton ? ('profile.edit' as const) : ('content.edit' as const));

export const MESSAGE_STATUSES = ['unread', 'read', 'archived'] as const;
export type AdminMessage = {
  id: string; name: string; email: string; phone: string | null; subject: string; body: string;
  status: (typeof MESSAGE_STATUSES)[number]; created_at: string;
};
