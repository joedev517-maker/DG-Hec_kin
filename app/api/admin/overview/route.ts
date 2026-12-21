import { adminRoute } from '@/lib/admin-auth';
import { json } from '@/lib/http';
import { RESOURCES } from '@/lib/admin-config';
import { can } from '@/lib/permissions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Counts = { published: number; draft: number; archived: number };

/** Statistiques RÉELLES (aucun chiffre inventé) : décomptes par module et par statut, brouillons à relire, activité récente. */
export async function GET(req: Request) {
  return adminRoute(req, async ({ client, role }) => {
    const modules = RESOURCES.filter((r) => r.hasStatus);

    const perModule = await Promise.all(
      modules.map(async (r) => {
        const [all, drafts] = await Promise.all([
          client.from(r.table).select('status').limit(5000),
          client.from(r.table).select(`id, ${r.titleField}, updated_at`).eq('status', 'draft').order('updated_at', { ascending: false }).limit(5),
        ]);
        const counts: Counts = { published: 0, draft: 0, archived: 0 };
        for (const row of (all.data ?? []) as { status: keyof Counts }[]) if (row.status in counts) counts[row.status] += 1;
        const pending = ((drafts.data ?? []) as unknown as Record<string, string>[]).map((d) => ({
          resource: r.key, label: r.singular, id: d.id, title: d[r.titleField] ?? '(sans titre)', updated_at: d.updated_at,
        }));
        return { key: r.key, counts, pending, error: !!all.error };
      }),
    );

    const counts: Record<string, Counts> = {};
    for (const m of perModule) counts[m.key] = m.counts;
    const pendingReview = perModule.flatMap((m) => m.pending).sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1)).slice(0, 8);

    // Informations marquées « à valider » (chapitres, parcours, publications) + citations non encore vérifiées.
    const flagged = await Promise.all(
      RESOURCES.filter((r) => r.fields.some((f) => f.name === 'needs_validation')).map(async (r) => {
        const { data } = await client.from(r.table).select(`id, ${r.titleField}, validation_note`).eq('needs_validation', true).limit(20);
        return ((data ?? []) as unknown as Record<string, string>[]).map((d) => ({ resource: r.key, label: r.singular, id: d.id, title: d[r.titleField] ?? '(sans titre)', note: d.validation_note ?? null }));
      }),
    );
    const unverified = await client.from('quotes').select('id, title').eq('verified', false).limit(20);
    const toValidate = [
      ...flagged.flat(),
      ...((unverified.data ?? []) as unknown as Record<string, string>[]).map((q) => ({ resource: 'citations', label: 'citation', id: q.id, title: q.title, note: 'À vérifier sur le texte original.' })),
    ];

    let unread: number | null = null;
    if (can(role, 'messages.manage')) {
      const { count } = await client.from('messages').select('id', { count: 'exact', head: true }).eq('status', 'unread');
      unread = count ?? 0;
    }
    let activity: unknown[] | null = null;
    if (can(role, 'audit.read')) {
      const { data } = await client.from('admin_audit_log').select('id, at, actor_email, actor_role, action, resource, summary, details').order('at', { ascending: false }).limit(8);
      activity = data ?? [];
    }
    // Seulement des booléens : jamais la valeur des variables.
    const notifications = can(role, 'messages.manage')
      ? { configured: !!(process.env.RESEND_API_KEY && process.env.CONTACT_NOTIFY_TO && process.env.CONTACT_FROM_EMAIL) }
      : null;
    return json({ data: { counts, pendingReview, toValidate, unread, activity, notifications, hasErrors: perModule.some((m) => m.error) } });
  });
}
