import { z } from 'zod';
import { adminRoute } from '@/lib/admin-auth';
import { json } from '@/lib/http';
import { ROLES } from '@/lib/permissions';
import { UUID_PATTERN } from '@/lib/admin-config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  return adminRoute(
    req,
    async ({ client }) => {
      if (!UUID_PATTERN.test(id)) return json({ error: 'Identifiant invalide.' }, 400);
      const parsed = z.object({ role: z.enum(ROLES) }).safeParse(await req.json().catch(() => null));
      if (!parsed.success) return json({ error: 'Rôle invalide.' }, 400);
      const { error } = await client.rpc('set_admin_role', { p_user: id, p_role: parsed.data.role });
      if (error) return json({ error: error.code === 'P0001' ? error.message : 'Modification impossible.' }, 400);
      return json({ ok: true });
    },
    'team.manage',
  );
}

export async function DELETE(req: Request, { params }: Ctx) {
  const { id } = await params;
  return adminRoute(
    req,
    async ({ client, userId }) => {
      if (!UUID_PATTERN.test(id)) return json({ error: 'Identifiant invalide.' }, 400);
      if (id === userId) return json({ error: 'Vous ne pouvez pas retirer votre propre accès.' }, 400);
      const { error } = await client.rpc('remove_admin', { p_user: id });
      if (error) return json({ error: error.code === 'P0001' ? error.message : 'Retrait impossible.' }, 400);
      return json({ ok: true });
    },
    'team.manage',
  );
}
