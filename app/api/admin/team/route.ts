import { z } from 'zod';
import { adminRoute } from '@/lib/admin-auth';
import { json } from '@/lib/http';
import { ROLES } from '@/lib/permissions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const addSchema = z.object({ email: z.string().trim().email().max(200), role: z.enum(ROLES) });

/** Équipe : réservée au super administrateur (les fonctions SQL revérifient le rôle). */
export async function GET(req: Request) {
  return adminRoute(
    req,
    async ({ client }) => {
      const { data, error } = await client.rpc('list_admins');
      return error ? json({ error: 'Lecture de l’équipe impossible.' }, 500) : json({ data: data ?? [] });
    },
    'team.manage',
  );
}

/** Donne un rôle à un compte DÉJÀ invité dans Supabase Auth (aucune clé privée n'est utilisée par ce site). */
export async function POST(req: Request) {
  return adminRoute(
    req,
    async ({ client }) => {
      const parsed = addSchema.safeParse(await req.json().catch(() => null));
      if (!parsed.success) return json({ error: 'Adresse e-mail ou rôle invalide.' }, 400);
      const { error } = await client.rpc('add_admin_by_email', { p_email: parsed.data.email, p_role: parsed.data.role });
      if (error) {
        const msg = error.code === 'P0002' ? error.message : 'Ajout impossible.';
        return json({ error: msg }, error.code === 'P0002' ? 404 : 400);
      }
      return json({ ok: true }, 201);
    },
    'team.manage',
  );
}
