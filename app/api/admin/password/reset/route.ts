import { z } from 'zod';
import { passwordSchema } from '@/lib/password';
import { userClient, logEvent, supabaseEnv } from '@/lib/admin-auth';
import { json, originRequired, clientIp } from '@/lib/http';
import { hitRateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const schema = z.object({
  accessToken: z.string().regex(/^[\w-]+\.[\w-]+\.[\w-]+$/).max(4096),
  password: passwordSchema,
});

/**
 * Définit le nouveau mot de passe avec le jeton de récupération reçu par e-mail (jamais stocké : usage unique).
 * Aucune session n'est ouverte : la personne doit ensuite se connecter normalement.
 */
export async function POST(req: Request) {
  if (!originRequired(req)) return json({ error: 'Requête refusée.' }, 403);
  if (hitRateLimit(`pwd-reset-ip:${clientIp(req)}`, 10, 60 * 60 * 1000)) return json({ error: 'Trop de tentatives. Réessayez plus tard.' }, 429);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const msg = parsed.error.issues.find((i) => i.path[0] === 'password')?.message;
    return json({ error: msg ?? 'Lien invalide ou expiré.', fields: msg ? { password: msg } : undefined }, 400);
  }
  const e = supabaseEnv();
  if (!e) return json({ error: 'Service momentanément indisponible.' }, 503);

  let res: Response;
  try {
    res = await fetch(`${e.url}/auth/v1/user`, {
      method: 'PUT',
      headers: { apikey: e.key, Authorization: `Bearer ${parsed.data.accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: parsed.data.password }),
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return json({ error: 'Connexion impossible. Réessayez.' }, 502);
  }
  if (res.status === 401 || res.status === 403) return json({ error: 'Ce lien est invalide ou a expiré. Demandez-en un nouveau.' }, 401);
  if (res.status === 422) return json({ error: 'Ce mot de passe n’est pas accepté (trop faible ou identique à l’ancien).', fields: { password: 'Mot de passe refusé.' } }, 422);
  if (!res.ok) return json({ error: 'Une erreur est survenue. Réessayez.' }, 502);

  const client = userClient(parsed.data.accessToken);
  if (client) await logEvent(client, 'password_changed');
  return json({ ok: true });
}
