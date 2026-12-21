import { authenticate } from '@/lib/admin-auth';
import { getSupabase } from '@/lib/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PATH_RE = /^\d{4}\/\d{2}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$/;
const notFound = () => new Response('Document introuvable.', { status: 404, headers: { 'Cache-Control': 'no-store' } });

/**
 * Sert un PDF du bucket PRIVÉ « documents ».
 * - Visiteur : la politique de stockage n'autorise la lecture que si un discours PUBLIÉ référence ce fichier.
 * - Personnel connecté : lecture avec ses propres droits (aperçu des brouillons).
 * Tout refus répond 404 : l'existence d'un fichier non publié n'est jamais révélée.
 */
export async function GET(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const key = path.join('/');
  if (!PATH_RE.test(key)) return notFound();

  const auth = req.headers.get('cookie')?.includes('dghec_') ? await authenticate(req) : null;
  const client = auth && 'ctx' in auth ? auth.ctx.client : getSupabase();
  if (!client) return notFound();

  const { data, error } = await client.storage.from('documents').download(key);
  if (error || !data) return notFound();

  return new Response(data.stream(), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline; filename="document.pdf"',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
}
