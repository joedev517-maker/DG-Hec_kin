/** Seules les adresses de l'espace d'administration sont acceptées comme destination (pas de redirection ouverte). */
export function safeNext(raw: string | null): string {
  return raw && /^\/administration(\/[A-Za-z0-9_\-/]*)?$/.test(raw) && !raw.includes('//') ? raw : '/administration';
}
