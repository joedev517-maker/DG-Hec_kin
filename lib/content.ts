import { getSupabase } from './supabase';

export type Profile = {
  id: string;
  full_name: string;
  title: string;
  institution: string;
  short_intro: string;
  bio_direction: string;
  bio_teaching: string;
  bio_politics: string;
  birth_date: string | null;
  birth_place: string | null;
  photo_url: string | null;
};

export type Publication = {
  id: string;
  slug: string | null;
  title: string;
  subtitle: string | null;
  year: number | null;
  publisher: string | null;
  isbn: string | null;
  description: string | null;
  cover_url: string | null;
  cover_alt: string | null;
  /** Un thème par ligne. */
  themes: string | null;
  /** Présentation éditoriale (balisage éditorial, voir lib/rich-text.ts). */
  presentation: string | null;
  source_note: string | null;
  needs_validation: boolean;
  validation_note: string | null;
  sort_order: number;
};

export type SiteSection = {
  id: string;
  section_key: string;
  title: string;
  kicker: string | null;
  lead: string | null;
  body: string | null;
  image_url: string | null;
  image_alt: string | null;
  image_caption: string | null;
  needs_validation: boolean;
  validation_note: string | null;
  sort_order: number;
  status: 'draft' | 'published' | 'archived';
};

/** `title` contient la citation elle-même (voir migration V18). */
export type Quote = {
  id: string;
  title: string;
  source_title: string;
  source_reference: string | null;
  verified: boolean;
  sort_order: number;
  status: 'draft' | 'published' | 'archived';
};

export type ContentBase = {
  id: string;
  title: string;
  status: 'draft' | 'published' | 'archived';
  created_at: string;
  updated_at: string;
};
export type WithSlug = { slug: string; summary: string | null; body: string | null; image_url: string | null; image_alt: string | null };

export type NewsItem = ContentBase & WithSlug & { category: string | null; published_at: string | null };
export type Achievement = ContentBase & WithSlug & { achieved_on: string | null; sort_order: number };
export type EventItem = ContentBase & WithSlug & { location: string | null; starts_at: string; ends_at: string | null };
export type Speech = ContentBase & WithSlug & { venue: string | null; document_url: string | null; delivered_on: string | null };
export type GalleryItem = ContentBase & { category: string | null; caption: string | null; image_url: string; image_alt: string | null; taken_on: string | null; sort_order: number };
export type CareerEntry = ContentBase & {
  kind: 'academique' | 'professionnel' | 'public';
  needs_validation: boolean;
  validation_note: string | null;
  organization: string | null;
  description: string | null;
  image_url: string | null;
  image_alt: string | null;
  start_year: number | null;
  end_year: number | null;
  sort_order: number;
};

export const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export async function getProfile(): Promise<Profile | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.from('profiles').select('*').limit(1).maybeSingle();
    if (error) return null;
    return data;
  } catch {
    return null;
  }
}

export async function getPublications(): Promise<Publication[]> {
  const supabase = getSupabase();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase.from('publications').select('*').eq('status', 'published').order('sort_order');
    if (error) return [];
    return data ?? [];
  } catch {
    return [];
  }
}

/** Liste des éléments PUBLIÉS d'une table de contenu (la RLS filtre déjà ; le filtre explicite est une double sécurité). */
async function listPublished<T>(table: string, order: { column: string; ascending: boolean }, limit = 100): Promise<T[]> {
  const supabase = getSupabase();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .eq('status', 'published')
      .order(order.column, { ascending: order.ascending, nullsFirst: false })
      .limit(limit);
    if (error) return [];
    return (data ?? []) as T[];
  } catch {
    return [];
  }
}

async function getPublishedBySlug<T>(table: string, slug: string): Promise<T | null> {
  if (!SLUG_RE.test(slug) || slug.length > 120) return null;
  const supabase = getSupabase();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.from(table).select('*').eq('slug', slug).eq('status', 'published').maybeSingle();
    if (error) return null;
    return (data as T) ?? null;
  } catch {
    return null;
  }
}

export const getNews = () => listPublished<NewsItem>('news_items', { column: 'published_at', ascending: false });
export const getNewsBySlug = (slug: string) => getPublishedBySlug<NewsItem>('news_items', slug);
export const getAchievements = () => listPublished<Achievement>('achievements', { column: 'achieved_on', ascending: false });
export const getAchievementBySlug = (slug: string) => getPublishedBySlug<Achievement>('achievements', slug);
export const getEvents = () => listPublished<EventItem>('events', { column: 'starts_at', ascending: false });
export const getEventBySlug = (slug: string) => getPublishedBySlug<EventItem>('events', slug);
export const getSpeeches = () => listPublished<Speech>('speeches', { column: 'delivered_on', ascending: false });
export const getSpeechBySlug = (slug: string) => getPublishedBySlug<Speech>('speeches', slug);
export const getGalleryItems = () => listPublished<GalleryItem>('gallery_items', { column: 'sort_order', ascending: true });
export const getCareerEntries = () => listPublished<CareerEntry>('career_entries', { column: 'sort_order', ascending: true });
export const getSections = () => listPublished<SiteSection>('site_sections', { column: 'sort_order', ascending: true });
export const getQuotes = () => listPublished<Quote>('quotes', { column: 'sort_order', ascending: true });
export const getPublicationBySlug = (slug: string) => getPublishedBySlug<Publication>('publications', slug);
