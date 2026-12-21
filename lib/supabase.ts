import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Client Supabase à usage SERVEUR (composants serveur, route handlers).
 * - N'utilise que la clé « anon » : toute la sécurité repose sur les politiques RLS.
 * - Ne lève plus d'exception à l'import : sans configuration, renvoie null et le site
 *   reste consultable (contenus vides) au lieu de planter au build.
 * - Aucune clé privée (service_role) n'est utilisée ni attendue dans ce projet.
 */
let cached: SupabaseClient | null | undefined;

export function getSupabase(): SupabaseClient | null {
  if (cached !== undefined) return cached;
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  cached =
    url && key
      ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
      : null;
  return cached;
}

/** Pour les tests : réinitialise le client mémorisé. */
export function __resetSupabaseForTests() {
  cached = undefined;
}
