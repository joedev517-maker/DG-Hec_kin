import { getGalleryItems } from './content';
import { GALLERY_CATEGORIES, STOCK_GALLERY } from './site';

const rank = (c: string) => { const i = (GALLERY_CATEGORIES as readonly string[]).indexOf(c); return i === -1 ? 99 : i; };

export type GalleryView = { src: string; alt: string; category: string; caption?: string | null };

/** Photographies PUBLIÉES ; à défaut, visuels provisoires signalés comme tels (illustrative = true). */
export async function loadGallery(): Promise<{ items: GalleryView[]; illustrative: boolean }> {
  const rows = await getGalleryItems();
  if (rows.length === 0) return { items: STOCK_GALLERY, illustrative: true };
  return {
    illustrative: false,
    items: rows
      .map((r) => ({ src: r.image_url, alt: r.image_alt ?? r.title, category: r.category ?? 'Autres', caption: r.caption ?? r.title }))
      .sort((a, b) => rank(a.category) - rank(b.category)),
  };
}
