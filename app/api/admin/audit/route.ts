import { adminRoute } from '@/lib/admin-auth';
import { json } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Journal des actions administratives (lecture seule ; écrit uniquement par des déclencheurs PostgreSQL). */
export async function GET(req: Request) {
  return adminRoute(
    req,
    async ({ client }) => {
      const { data, error } = await client
        .from('admin_audit_log')
        .select('id, at, actor_email, actor_role, action, resource, record_id, summary, details')
        .order('at', { ascending: false })
        .limit(200);
      return error ? json({ error: 'Lecture du journal impossible.' }, 500) : json({ data: data ?? [] });
    },
    'audit.read',
  );
}
