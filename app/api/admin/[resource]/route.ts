import { adminRoute, type AdminCtx } from '@/lib/admin-auth';
import { json } from '@/lib/http';
import { getResource, buildSchema } from '@/lib/admin-config';
import { prepareRow, mapDbError, fieldErrors } from '@/lib/admin-data';
import { can, mustStayDraft } from '@/lib/permissions';
import { revalidatePublicSite } from '@/lib/revalidate';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ resource: string }> };
const FORBIDDEN = () => json({ error: 'Votre rôle ne permet pas cette action.' }, 403);

/** Liste (les comptes administrateurs voient aussi les brouillons : la RLS le permet via is_admin()). */
export async function GET(req: Request, { params }: Ctx) {
  const { resource } = await params;
  return adminRoute(req, async ({ client, role }: AdminCtx) => {
    if (resource === 'messages') {
      if (!can(role, 'messages.manage')) return FORBIDDEN();
      const { data, error } = await client.from('messages').select('*').order('created_at', { ascending: false }).limit(500);
      return error ? json({ error: 'Lecture impossible.' }, 500) : json({ data: data ?? [] });
    }
    const res = getResource(resource);
    if (!res) return json({ error: 'Module inconnu.' }, 404);
    if (!can(role, 'content.read')) return FORBIDDEN();
    const { data, error } = await client.from(res.table).select('*').order('created_at', { ascending: false }).limit(500);
    return error ? json({ error: 'Lecture impossible.' }, 500) : json({ data: data ?? [] });
  });
}

export async function POST(req: Request, { params }: Ctx) {
  const { resource } = await params;
  return adminRoute(req, async ({ client, role }: AdminCtx) => {
    const res = getResource(resource);
    if (!res) return json({ error: 'Module inconnu.' }, 404);
    if (!can(role, res.singleton ? 'profile.edit' : 'content.create')) return FORBIDDEN();
    const parsed = buildSchema(res).safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: 'Certains champs sont invalides.', fields: fieldErrors(parsed.error) }, 400);
    // L'éditeur ne crée que des brouillons (la base le refuse aussi : double verrou).
    if (res.hasStatus && mustStayDraft(role) && parsed.data.status !== 'draft') {
      return json({ error: 'Un éditeur ne peut enregistrer que des brouillons. Un validateur ou un administrateur publie.' }, 403);
    }

    if (res.singleton) {
      const { count } = await client.from(res.table).select('id', { count: 'exact', head: true });
      if ((count ?? 0) > 0) return json({ error: 'Ce profil existe déjà : modifiez-le.' }, 409);
    }
    const { data, error } = await client.from(res.table).insert(prepareRow(res, parsed.data)).select('*').single();
    if (error) { const e = mapDbError(error); return json({ error: e.message, fields: e.fields }, e.status); }
    revalidatePublicSite();
    return json({ data }, 201);
  });
}
