import { NextResponse } from 'next/server';
import { SITE_URL } from './seo';

export const json = (body: Record<string, unknown>, status = 200) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/** Vrai si l'en-tête Origin correspond à l'hôte courant ou à l'URL canonique du site. */
export function originMatches(origin: string, req: Request): boolean {
  try {
    const o = new URL(origin);
    const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
    return o.host === host || o.origin === new URL(SITE_URL).origin;
  } catch {
    return false;
  }
}

/** Formulaire public : l'absence d'Origin (appel non navigateur) est tolérée. */
export function originAllowed(req: Request): boolean {
  const origin = req.headers.get('origin');
  return origin ? originMatches(origin, req) : true;
}

/** Administration : toute requête modifiante DOIT porter un Origin valide. */
export function originRequired(req: Request): boolean {
  const origin = req.headers.get('origin');
  return !!origin && originMatches(origin, req);
}

export function clientIp(req: Request): string {
  return (
    req.headers.get('x-nf-client-connection-ip') ??
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown'
  );
}
