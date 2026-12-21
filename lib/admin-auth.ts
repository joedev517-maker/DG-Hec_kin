import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { json, originRequired } from './http';
import { isRole, can, type Action, type AdminRole } from './permissions';

export const ACCESS_COOKIE = 'dghec_at';
export const REFRESH_COOKIE = 'dghec_rt';
/** Témoin de 30 s posé par /api/admin/session/refresh : coupe toute boucle de redirection. */
export const REFRESH_MARKER_COOKIE = 'dghec_rf';
/** Les cookies doivent couvrir /administration (pages protégées côté serveur) ET /api/admin. */
const COOKIE_PATH = '/';
/** Chemin utilisé par la V16 : on le purge à la déconnexion pour ne laisser aucune session résiduelle. */
const LEGACY_COOKIE_PATH = '/api/admin';

export type Tokens = { access: string; refresh: string; expiresIn: number };
export type AdminCtx = {
  client: SupabaseClient;
  userId: string;
  email: string | null;
  name: string;
  role: AdminRole;
  refreshed?: Tokens;
};

function env() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? { url, key } : null;
}

export const supabaseEnv = env;

/** Client Supabase agissant AU NOM de l'utilisateur : les politiques RLS s'appliquent à son identité. */
export function userClient(token?: string): SupabaseClient | null {
  const e = env();
  if (!e) return null;
  return createClient(e.url, e.key, {
    auth: { persistSession: false, autoRefreshToken: false },
    ...(token ? { global: { headers: { Authorization: `Bearer ${token}` } } } : {}),
  });
}

export function readCookie(req: Request, name: string): string | undefined {
  const raw = req.headers.get('cookie');
  if (!raw) return undefined;
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return undefined;
}

const baseCookie = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict' as const, path: COOKIE_PATH };

export function setSessionCookies(res: NextResponse, t: Tokens) {
  res.cookies.set(ACCESS_COOKIE, t.access, { ...baseCookie, maxAge: Math.max(60, t.expiresIn) });
  res.cookies.set(REFRESH_COOKIE, t.refresh, { ...baseCookie, maxAge: 60 * 60 * 24 * 7 });
}

export function clearSessionCookies(res: NextResponse) {
  for (const n of [ACCESS_COOKIE, REFRESH_COOKIE]) {
    res.cookies.set(n, '', { ...baseCookie, maxAge: 0 });
    // Cookie de la V16 (chemin différent) : l'API `cookies` est indexée par nom, on ajoute donc l'en-tête à la main.
    res.headers.append('Set-Cookie', `${n}=; Path=${LEGACY_COOKIE_PATH}; Max-Age=0; HttpOnly; SameSite=Strict${baseCookie.secure ? '; Secure' : ''}`);
  }
}

/** Nom affiché : métadonnée du compte si renseignée, sinon la partie locale de l'e-mail mise en forme. */
export function displayName(user: Pick<User, 'email' | 'user_metadata'> | { email?: string | null; user_metadata?: Record<string, unknown> }): string {
  const meta = user.user_metadata ?? {};
  const named = [meta.full_name, meta.name].find((v) => typeof v === 'string' && v.trim());
  if (typeof named === 'string') return named.trim().slice(0, 80);
  const local = (user.email ?? '').split('@')[0] ?? '';
  const pretty = local.split(/[._-]+/).filter(Boolean).map((p) => p[0]!.toUpperCase() + p.slice(1)).join(' ');
  return pretty || 'Administrateur';
}

/**
 * Rôle de l'utilisateur d'après la base. Si la fonction `admin_role()` n'existe pas (migration V17 non appliquée),
 * on se rabat sur `is_admin()` et on traite le compte en « admin » : c'est exactement ce que la base V16 autorise alors.
 * En cas de doute, aucun rôle : accès refusé.
 */
export async function fetchRole(client: SupabaseClient): Promise<AdminRole | null> {
  const { data, error } = await client.rpc('admin_role');
  if (!error) return isRole(data) ? data : null;
  const legacy = await client.rpc('is_admin');
  if (!legacy.error && legacy.data === true) {
    console.warn('[admin] admin_role() indisponible : migration V17 non appliquée, repli sur is_admin() (rôle admin).');
    return 'admin';
  }
  return null;
}

type Resolved = { user: User; access: string; refreshed?: Tokens };

async function resolveUser(access?: string, refresh?: string, allowRefresh = true): Promise<Resolved | null> {
  const anon = userClient();
  if (!anon) return null;
  if (access) {
    const { data, error } = await anon.auth.getUser(access);
    if (!error && data.user) return { user: data.user, access };
  }
  if (allowRefresh && refresh) {
    const { data, error } = await anon.auth.refreshSession({ refresh_token: refresh });
    if (!error && data.session && data.user) {
      const tokens = { access: data.session.access_token, refresh: data.session.refresh_token, expiresIn: data.session.expires_in };
      return { user: data.user, access: tokens.access, refreshed: tokens };
    }
  }
  return null;
}

async function buildCtx(r: Resolved): Promise<AdminCtx | 'forbidden'> {
  const client = userClient(r.access)!;
  const role = await fetchRole(client);
  if (!role) return 'forbidden';
  return { client, userId: r.user.id, email: r.user.email ?? null, name: displayName(r.user), role, refreshed: r.refreshed };
}

/** Pour les routes API : vérifie le jeton (en le renouvelant au besoin) ET le rôle dans `admins`. */
export async function authenticate(req: Request): Promise<{ ctx: AdminCtx } | { res: NextResponse }> {
  if (!env()) return { res: json({ error: 'Service momentanément indisponible.' }, 503) };
  const resolved = await resolveUser(readCookie(req, ACCESS_COOKIE), readCookie(req, REFRESH_COOKIE));
  if (!resolved) return { res: json({ error: 'Connexion requise.' }, 401) };
  const ctx = await buildCtx(resolved);
  if (ctx === 'forbidden') return { res: json({ error: 'Accès non autorisé.' }, 403) };
  return { ctx };
}

export type ServerSession =
  | { status: 'ok'; ctx: AdminCtx }
  | { status: 'anonymous' }
  | { status: 'refresh' }
  | { status: 'forbidden'; email: string | null }
  | { status: 'unconfigured' };

/**
 * Pour les pages serveur (layout protégé, page de connexion). Un composant serveur ne peut pas écrire de cookie :
 * si seul le jeton de renouvellement subsiste, on renvoie « refresh » et la page redirige vers
 * /api/admin/session/refresh, qui renouvelle puis revient (pas de boucle : en cas d'échec, les cookies sont purgés).
 */
export async function getServerSession(): Promise<ServerSession> {
  if (!env()) return { status: 'unconfigured' };
  const jar = await cookies();
  const access = jar.get(ACCESS_COOKIE)?.value;
  const refresh = jar.get(REFRESH_COOKIE)?.value;
  if (!access && !refresh) return { status: 'anonymous' };
  const resolved = await resolveUser(access, refresh, false);
  if (!resolved) return refresh && !jar.get(REFRESH_MARKER_COOKIE)?.value ? { status: 'refresh' } : { status: 'anonymous' };
  const ctx = await buildCtx(resolved);
  if (ctx === 'forbidden') return { status: 'forbidden', email: resolved.user.email ?? null };
  return { status: 'ok', ctx };
}

/** Renouvellement explicite (route /api/admin/session/refresh). */
export async function refreshFromCookies(req: Request): Promise<Tokens | null> {
  const refresh = readCookie(req, REFRESH_COOKIE);
  if (!refresh) return null;
  const r = await resolveUser(undefined, refresh, true);
  if (!r?.refreshed) return null;
  // Un compte non administrateur ne reçoit pas de session renouvelée.
  const role = await fetchRole(userClient(r.access)!);
  return role ? r.refreshed : null;
}

/** Journal : événements de session (liste blanche côté SQL). Un échec de journalisation ne bloque jamais l'action. */
export async function logEvent(client: SupabaseClient, action: 'login' | 'logout' | 'password_changed'): Promise<void> {
  try {
    await client.rpc('log_admin_event', { p_action: action });
  } catch {
    /* journalisation best-effort */
  }
}

/**
 * Enveloppe commune des routes d'administration :
 * authentification + autorisation (rôle), contrôle d'Origin sur toute requête modifiante, no-store,
 * renouvellement transparent des cookies. Aucune exception ne remonte avec des détails techniques.
 */
export async function adminRoute(
  req: Request,
  handler: (ctx: AdminCtx) => Promise<NextResponse>,
  need?: Action,
): Promise<NextResponse> {
  const mutating = !['GET', 'HEAD'].includes(req.method);
  if (mutating && !originRequired(req)) return json({ error: 'Requête refusée.' }, 403);
  const auth = await authenticate(req);
  if ('res' in auth) return auth.res;
  if (need && !can(auth.ctx.role, need)) return json({ error: 'Votre rôle ne permet pas cette action.' }, 403);
  try {
    const res = await handler(auth.ctx);
    if (auth.ctx.refreshed) setSessionCookies(res, auth.ctx.refreshed);
    return res;
  } catch (e) {
    console.error('[admin] erreur', e instanceof Error ? e.name : 'inconnue');
    return json({ error: 'Une erreur est survenue. Veuillez réessayer.' }, 500);
  }
}
