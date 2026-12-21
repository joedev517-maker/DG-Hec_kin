const TZ = 'Africa/Kinshasa';

export function formatDate(value: string | null | undefined, withTime = false): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ,
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(d);
}

/** Découpe un texte brut en paragraphes (le contenu n'est JAMAIS injecté comme HTML). */
export const paragraphs = (text: string | null | undefined): string[] =>
  (text ?? '').split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);

/** Seules les URLs https:// ou relatives sont acceptées pour les liens/documents. */
export const safeUrl = (u: string | null | undefined): string | null =>
  u && /^(https:\/\/|\/(?!\/))/.test(u) ? u : null;
