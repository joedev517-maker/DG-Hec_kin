import { getPublications, type Publication } from './content';
import { BOOKS, type BookFile } from './biography';

function fromRow(p: Publication): BookFile {
  const slug = p.slug || p.title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);
  const confirm: string[] = [];
  if (p.needs_validation) confirm.push(p.validation_note || 'Références à confirmer.');
  return {
    slug,
    title: p.title,
    subtitle: p.subtitle ?? undefined,
    isbn: p.isbn ?? '',
    year: p.year ? String(p.year) : undefined,
    publisher: p.publisher ?? undefined,
    cover: p.cover_url,
    coverAlt: p.cover_alt ?? undefined,
    summary: p.description ?? '',
    themes: (p.themes ?? '').split('\n').map((t) => t.trim()).filter(Boolean),
    presentation: p.presentation ?? '',
    source: p.source_note ?? '',
    toConfirm: confirm,
  };
}

/** Ouvrages PUBLIÉS dans l'administration ; à défaut, fiches de référence issues des documents fournis. */
export async function loadBooks(): Promise<BookFile[]> {
  const rows = await getPublications();
  return rows.length > 0 ? rows.map(fromRow) : BOOKS;
}

export async function loadBook(slug: string): Promise<BookFile | null> {
  return (await loadBooks()).find((b) => b.slug === slug) ?? null;
}
