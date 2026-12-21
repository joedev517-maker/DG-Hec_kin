import { NextResponse } from 'next/server';
import { safeNext } from '@/lib/admin-redirect';
import { refreshFromCookies, setSessionCookies, clearSessionCookies, REFRESH_MARKER_COOKIE } from '@/lib/admin-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Renouvelle la session à partir du jeton de renouvellement, puis revient à la page demandée.
 * Un cookie-témoin de 30 s empêche toute boucle de redirection si le renouvellement « réussit » sans produire de session valide.
 */
export async function GET(req: Request) {
  const next = safeNext(new URL(req.url).searchParams.get('next'));
  const tokens = await refreshFromCookies(req);
  const res = new NextResponse(null, {
    status: 307,
    headers: { Location: tokens ? next : '/administration/connexion?raison=expiree', 'Cache-Control': 'no-store' },
  });
  if (tokens) {
    setSessionCookies(res, tokens);
    res.cookies.set(REFRESH_MARKER_COOKIE, '1', { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 30 });
  } else {
    clearSessionCookies(res);
  }
  return res;
}
