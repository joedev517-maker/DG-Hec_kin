import { z } from 'zod';
import { userClient } from '@/lib/admin-auth';
import { json, originRequired, clientIp } from '@/lib/http';
import { hitRateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const schema = z.object({ email: z.string().trim().email().max(200) });
// Réponse IDENTIQUE que le compte existe ou non (aucune énumération de comptes).
const OK = { ok: true, message: 'Si cette adresse correspond à un compte autorisé, un e-mail de réinitialisation vient d’être envoyé.' };

/**
 * Demande de réinitialisation : Supabase Auth envoie l'e-mail. Le lien ramène sur /administration/reinitialiser
 * (adresse à déclarer dans Supabase > Authentication > URL Configuration > Redirect URLs).
 */
export async function POST(req: Request) {
  if (!originRequired(req)) return json({ error: 'Requête refusée.' }, 403);
  if (hitRateLimit(`pwd-forgot-ip:${clientIp(req)}`, 5, 60 * 60 * 1000)) {
    return json({ error: 'Trop de demandes. Réessayez dans une heure.' }, 429);
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: 'Adresse e-mail invalide.' }, 400);
  if (hitRateLimit(`pwd-forgot-email:${parsed.data.email.toLowerCase()}`, 3, 60 * 60 * 1000)) return json(OK);

  const anon = userClient();
  if (!anon) return json({ error: 'Service momentanément indisponible.' }, 503);
  try {
    const origin = new URL(req.headers.get('origin')!).origin;
    const { error } = await anon.auth.resetPasswordForEmail(parsed.data.email, { redirectTo: `${origin}/administration/reinitialiser` });
    if (error) console.error('[admin] réinitialisation refusée', { status: error.status });
  } catch {
    console.error('[admin] réinitialisation : erreur réseau');
  }
  return json(OK);
}
