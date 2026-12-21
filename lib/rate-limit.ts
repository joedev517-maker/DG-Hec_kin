/**
 * Limiteur en mémoire par clé (IP) — protection de PREMIÈRE LIGNE, par instance.
 * Sur un hébergement serverless chaque instance a sa propre mémoire : la limite
 * AUTORITAIRE reste celle de PostgreSQL (trigger avec verrou, 5 messages / e-mail / 24 h, 60 / heure global).
 */
type Bucket = { count: number; reset: number };
const buckets = new Map<string, Bucket>();

export function hitRateLimit(key: string, max = 5, windowMs = 10 * 60 * 1000, now = Date.now()): boolean {
  if (buckets.size > 5000) for (const [k, b] of buckets) if (b.reset < now) buckets.delete(k);
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return false;
  }
  b.count += 1;
  return b.count > max;
}

export function __clearRateLimitForTests() {
  buckets.clear();
}

/** Vrai si la clé a déjà dépassé `max` échecs dans la fenêtre courante (sans en compter un de plus). */
export function isRateLimited(key: string, max: number, now = Date.now()): boolean {
  const b = buckets.get(key);
  return !!b && b.reset >= now && b.count >= max;
}

/** Enregistre un ÉCHEC (ex. mot de passe incorrect) ; la fenêtre démarre au premier échec. */
export function recordFailure(key: string, windowMs: number, now = Date.now()): void {
  const b = buckets.get(key);
  if (!b || b.reset < now) buckets.set(key, { count: 1, reset: now + windowMs });
  else b.count += 1;
}

/** Remet la clé à zéro (connexion réussie). */
export function clearRateLimit(key: string): void {
  buckets.delete(key);
}
