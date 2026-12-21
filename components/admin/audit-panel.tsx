'use client';

import { useCallback, useEffect, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { describeAudit, type AuditRow } from '@/lib/admin-labels';
import { ROLE_LABEL, isRole } from '@/lib/permissions';
import { api, fmtDate } from './api';

export function AuditPanel({ onSessionLost }: { onSessionLost: () => void }) {
  const [rows, setRows] = useState<AuditRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setRows(null); setError(null);
    const r = await api<AuditRow[]>('GET', '/api/admin/audit');
    if (r.status === 401) return onSessionLost();
    if (!r.ok) return setError(r.error ?? 'Chargement impossible.');
    setRows(r.data ?? []);
  }, [onSessionLost]);
  useEffect(() => { void load(); }, [load]);

  return (
    <section aria-labelledby="titre-audit">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="titre-audit" className="font-serif text-2xl font-bold text-ink">Journal des actions</h2>
        <button type="button" onClick={load} className="inline-flex items-center gap-2 border border-ink px-4 py-2.5 text-sm font-semibold hover:bg-white"><RefreshCw className="h-4 w-4" aria-hidden /> Actualiser</button>
      </div>
      <p className="mt-2 text-sm text-steel">Connexions, créations, publications, suppressions et changements de rôle. Ce journal est alimenté automatiquement par la base de données et ne peut être ni modifié ni effacé depuis le site.</p>
      {error ? <p role="alert" className="mt-4 border-l-4 border-red-600 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p> : null}
      {!rows && !error ? <p className="mt-8 flex items-center gap-2 text-steel"><Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> Chargement…</p> : null}
      {rows && rows.length === 0 ? <p className="mt-8 border border-dashed border-black/25 bg-white p-8 text-center text-steel">Aucune action enregistrée pour le moment.</p> : null}
      {rows && rows.length > 0 ? (
        <div className="mt-6 overflow-x-auto border border-black/10 bg-white">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="bg-navy text-mist"><tr><th className="px-4 py-3 font-semibold">Date</th><th className="px-4 py-3 font-semibold">Personne</th><th className="px-4 py-3 font-semibold">Action</th></tr></thead>
            <tbody className="divide-y divide-black/10">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap px-4 py-3 text-steel">{fmtDate(r.at, true)}</td>
                  <td className="px-4 py-3">{r.actor_email ?? '—'}<span className="block text-xs text-steel">{isRole(r.actor_role) ? ROLE_LABEL[r.actor_role] : ''}</span></td>
                  <td className="px-4 py-3">{describeAudit(r)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}
