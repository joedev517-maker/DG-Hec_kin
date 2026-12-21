import { revalidatePath } from 'next/cache';

/**
 * Après toute écriture dans l'administration, le cache des pages publiques est invalidé immédiatement :
 * une publication apparaît, et une dépublication disparaît (y compris par URL directe), sans attendre l'expiration ISR.
 * Le site est petit : on invalide tout l'arbre plutôt que de maintenir une table de correspondance fragile.
 */
export function revalidatePublicSite(): void {
  try {
    revalidatePath('/', 'layout');
  } catch {
    // Hors contexte Next.js (tests unitaires) : sans effet.
  }
}
