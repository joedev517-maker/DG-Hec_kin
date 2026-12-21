import { NextResponse } from 'next/server';
import { z } from 'zod';
import { authenticate, userClient, setSessionCookies, clearSessionCookies, fetchRole, displayName, logEvent, supabaseEnv, ACCESS_COOKIE, readCookie } from '@/lib/admin-auth';
import { json, originRequired, clientIp } from '@/lib/http';
import { isRateLimited, recordFailure, clearRateLimit } from '@/lib/rate-limit';
import { permissionsOf } from '@/lib/permissions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const loginSchema = z.object({ email: z.string().trim().email().max(200), password: z.string().min(1).max(200) });
const GENERIC = 'Identifiants invalides ou accès non autorisé.';
const WINDOW = 15 * 60 * 1000;
const MAX_PER_IP = 8;
const MAX_PER_EMAIL = 5;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function sessionBody(ctx: { email: string | null; name: string; role: Parameters<typeof permissionsOf>[0] }) {
  return { authenticated: true, email: ctx.email, name: ctx.name, role: ctx.role, permissions: permissionsOf(ctx.role) };
}

/** État de la session (utilisé par l'interface au chargement). */
export async function GET(req: Request) {
  const auth = await authenticate(req);
  if ('res' in auth) return json({ authenticated: false });
  const res = json(sessionBody(auth.ctx));
  if (auth.ctx.refreshed) setSessionCookies(res, auth.ctx.refreshed);
  return res;
}

/**
 * Connexion : e-mail + mot de passe Supabase, refusée si le compte n'a aucun rôle dans `admins`.
 * Limitation des tentatives : par adresse IP ET par adresse e-mail, comptées sur les ÉCHECS seulement ;
 * un échec est en outre ralenti. (Limiteur en mémoire par instance : voir docs/06_SECURITE_V17.md.)
 */
export async function POST(req: Request) {
  if (!originRequired(req)) return json({ error: 'Requête refusée.' }, 403);
  const ipKey = `login-ip:${clientIp(req)}`;
  if (isRateLimited(ipKey, MAX_PER_IP)) return json({ error: 'Trop de tentatives. Réessayez dans quelques minutes.' }, 429);

  const parsed = loginSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    recordFailure(ipKey, WINDOW);
    return json({ error: GENERIC }, 401);
  }
  const emailKey = `login-email:${parsed.data.email.toLowerCase()}`;
  if (isRateLimited(emailKey, MAX_PER_EMAIL)) return json({ error: 'Trop de tentatives. Réessayez dans quelques minutes.' }, 429);

  const fail = async () => {
    recordFailure(ipKey, WINDOW);
    recordFailure(emailKey, WINDOW);
    await sleep(600);
    return json({ error: GENERIC }, 401);
  };

  const anon = userClient();
  if (!anon) return json({ error: 'Service momentanément indisponible.' }, 503);
  const { data, error } = await anon.auth.signInWithPassword(parsed.data);
  if (error || !data.session || !data.user) return fail();

  const client = userClient(data.session.access_token)!;
  const role = await fetchRole(client);
  if (!role) return fail();

  clearRateLimit(ipKey);
  clearRateLimit(emailKey);
  await logEvent(client, 'login');

  const res = json(sessionBody({ email: data.user.email ?? null, name: displayName(data.user), role }));
  setSessionCookies(res, { access: data.session.access_token, refresh: data.session.refresh_token, expiresIn: data.session.expires_in });
  return res;
}

/** Déconnexion : journalise, révoque la session côté Supabase (au mieux), puis supprime les cookies. */
export async function DELETE(req: Request) {
  if (!originRequired(req)) return json({ error: 'Requête refusée.' }, 403);
  const access = readCookie(req, ACCESS_COOKIE);
  if (access) {
    const client = userClient(access);
    if (client) await logEvent(client, 'logout');
    const e = supabaseEnv();
    if (e) {
      try {
        await fetch(`${e.url}/auth/v1/logout?scope=local`, {
          method: 'POST',
          headers: { apikey: e.key, Authorization: `Bearer ${access}` },
          signal: AbortSignal.timeout(4000),
        });
      } catch {
        /* la révocation est au mieux ; les cookies sont de toute façon supprimés */
      }
    }
  }
  const res: NextResponse = json({ ok: true });
  clearSessionCookies(res);
  return res;
}
