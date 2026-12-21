import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { getServerSession, type AdminCtx } from './admin-auth';
import { permissionsOf, type Action, type AdminRole } from './permissions';

export type SessionInfo = { name: string; email: string | null; role: AdminRole; permissions: Action[] };
export type AdminPageState = { kind: 'ok'; session: SessionInfo } | { kind: 'forbidden'; email: string | null } | { kind: 'unconfigured' };

const toInfo = (c: AdminCtx): SessionInfo => ({ name: c.name, email: c.email, role: c.role, permissions: permissionsOf(c.role) });

/**
 * Garde des pages protégées (côté SERVEUR : rien n'est envoyé au navigateur sans session valide).
 * - pas de session → /administration/connexion
 * - session expirée mais renouvelable → /api/admin/session/refresh puis retour
 * - compte sans rôle → état « forbidden » (page d'accès refusé, pas de boucle de redirection)
 */
export const requireAdmin = cache(async (next = '/administration'): Promise<AdminPageState> => {
  const s = await getServerSession();
  switch (s.status) {
    case 'ok': return { kind: 'ok', session: toInfo(s.ctx) };
    case 'forbidden': return { kind: 'forbidden', email: s.email };
    case 'unconfigured': return { kind: 'unconfigured' };
    case 'refresh': return redirect(`/api/admin/session/refresh?next=${encodeURIComponent(next)}`);
    default: return redirect('/administration/connexion');
  }
});

/** Page de connexion : une session déjà valide mène directement au tableau de bord. */
export async function redirectIfSignedIn(): Promise<{ unconfigured: boolean }> {
  const s = await getServerSession();
  if (s.status === 'ok') redirect('/administration');
  if (s.status === 'refresh') redirect('/api/admin/session/refresh?next=/administration');
  return { unconfigured: s.status === 'unconfigured' };
}
