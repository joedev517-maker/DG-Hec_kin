import { adminRoute, type AdminCtx } from '@/lib/admin-auth';
import { json } from '@/lib/http';
import { getResource, buildSchema, UUID_PATTERN, MESSAGE_STATUSES } from '@/lib/admin-config';
import { prepareRow, mapDbError, fieldErrors } from '@/lib/admin-data';
import { can, mustStayDraft } from '@/lib/permissions';
import { revalidatePublicSite } from '@/lib/revalidate';
import { z } from 'zod';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ resource: string; id: string }> };
const FORBIDDEN = () => json({ error: 'Votre rôle ne permet pas cette action.' }, 403);

export async function PATCH(req: Request, { params }: Ctx) {
  const { resource, id } = await params;
  return adminRoute(req, async ({ client, role }: AdminCtx) => {
    if (!UUID_PATTERN.test(id)) return json({ error: 'Identifiant invalide.' }, 400);
    const body = await req.json().catch(() => null);

    if (resource === 'messages') {
      if (!can(role, 'messages.manage')) return FORBIDDEN();
      const p = z.object({ status: z.enum(MESSAGE_STATUSES) }).safeParse(body);
      if (!p.success) return json({ error: 'Statut invalide.' }, 400);
      const { data, error } = await client.from('messages').update({ status: p.data.status }).eq('id', id).select('*').maybeSingle();
      if (error) return json({ error: 'Mise à jour impossible.' }, 500);
      return data ? json({ data }) : json({ error: 'Introuvable.' }, 404);
    }

    const res = getResource(resource);
    if (!res) return json({ error: 'Module inconnu.' }, 404);
    const keys = body && typeof body === 'object' ? Object.keys(body as object) : [];
    const statusOnly = res.hasStatus && keys.length === 1 && keys[0] === 'status';

    if (statusOnly) {
      // Publier / dépublier / archiver : validateur, administrateur, super administrateur.
      if (!can(role, 'content.publish')) return FORBIDDEN();
    } else {
      if (!can(role, res.singleton ? 'profile.edit' : 'content.edit')) return FORBIDDEN();
    }

    const parsed = buildSchema(res, true).safeParse(body);
    if (!parsed.success) return json({ error: 'Certains champs sont invalides.', fields: fieldErrors(parsed.error) }, 400);

    if (res.hasStatus && mustStayDraft(role)) {
      // L'éditeur ne touche qu'aux brouillons existants et ne change jamais le statut (la base applique la même règle).
      if (parsed.data.status !== undefined && parsed.data.status !== 'draft') {
        return json({ error: 'Un éditeur ne peut pas publier : demandez à un validateur ou à un administrateur.' }, 403);
      }
      const { data: current } = await client.from(res.table).select('status').eq('id', id).maybeSingle();
      if (current && (current as { status?: string }).status !== 'draft') {
        return json({ error: 'Seuls les brouillons peuvent être modifiés par un éditeur.' }, 403);
      }
    }

    const { data, error } = await client.from(res.table).update(prepareRow(res, parsed.data)).eq('id', id).select('*').maybeSingle();
    if (error) { const e = mapDbError(error); return json({ error: e.message, fields: e.fields }, e.status); }
    if (!data) return json({ error: 'Introuvable.' }, 404);
    revalidatePublicSite();
    return json({ data });
  });
}

export async function DELETE(req: Request, { params }: Ctx) {
  const { resource, id } = await params;
  return adminRoute(req, async ({ client, role }: AdminCtx) => {
    if (!UUID_PATTERN.test(id)) return json({ error: 'Identifiant invalide.' }, 400);
    const res = resource === 'messages' ? { table: 'messages', singleton: false } : getResource(resource);
    if (!res) return json({ error: 'Module inconnu.' }, 404);
    if (!can(role, resource === 'messages' ? 'messages.manage' : 'content.delete')) return FORBIDDEN();
    if (res.singleton) return json({ error: 'Le profil ne peut pas être supprimé.' }, 405);
    const { data, error } = await client.from(res.table).delete().eq('id', id).select('id');
    if (error) return json({ error: 'Suppression impossible.' }, 500);
    if (!data || data.length === 0) return json({ error: 'Introuvable.' }, 404);
    revalidatePublicSite();
    return json({ ok: true });
  });
}
