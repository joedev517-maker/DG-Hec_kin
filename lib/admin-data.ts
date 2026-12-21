import type { ZodError } from 'zod';
import type { Resource } from './admin-config';

/** Dernière étape avant écriture : date de publication automatique. */
export function prepareRow(res: Resource, data: Record<string, unknown>): Record<string, unknown> {
  const row = { ...data };
  if (res.key === 'actualites' && row.status === 'published' && !row.published_at) row.published_at = new Date().toISOString();
  return row;
}

export function fieldErrors(err: ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of err.issues) out[String(i.path[0] ?? 'form')] ??= i.message;
  return out;
}

/** Traduit les erreurs PostgreSQL en messages lisibles, sans divulguer de détail technique. */
export function mapDbError(error: { code?: string; message?: string }): { status: number; message: string; fields?: Record<string, string> } {
  if (error.code === '23505') return { status: 409, message: 'Cette adresse (slug) existe déjà. Choisissez-en une autre.', fields: { slug: 'Déjà utilisée.' } };
  if (error.code === '23514' || error.code === '23502') return { status: 400, message: 'Les données ne respectent pas les règles de la base.' };
  if (error.code === '42501') return { status: 403, message: 'Accès non autorisé.' };
  console.error('[admin] erreur base', { code: error.code });
  return { status: 500, message: 'Une erreur est survenue. Veuillez réessayer.' };
}
