'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Eye, Loader2, Mail, Plus, RefreshCw } from 'lucide-react';
import { RESOURCES } from '@/lib/admin-config';
import { describeAudit, type AuditRow } from '@/lib/admin-labels';
import { can, ROLE_DESCRIPTION, ROLE_LABEL } from '@/lib/permissions';
import type { SessionInfo } from '@/lib/admin-server';
import { api, fmtDate } from './api';

type Counts = { published: number; draft: number; archived: number };
type Overview = {
  counts: Record<string, Counts>;
  pendingReview: { resource: string; label: string; id: string; title: string; updated_at: string }[];
  toValidate?: { resource: string; label: string; id: string; title: string; note: string | null }[];
  unread: number | null;
  activity: AuditRow[] | null;
  notifications?: { configured: boolean } | null;
  hasErrors: boolean;
};
export type Intent = { type: 'new' } | { type: 'preview'; id: string };

const card = 'border border-black/10 bg-white';

export function OverviewPanel({ session, onNavigate, onSessionLost }: { session: SessionInfo; onNavigate: (tab: string, intent?: Intent) => void; onSessionLost: () => void }) {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const role = session.role;

  const load = useCallback(async () => {
    setData(null); setError(null);
    const r = await api<Overview>('GET', '/api/admin/overview');
    if (r.status === 401 || r.status === 403) return onSessionLost();
    if (!r.ok || !r.data) return setError(r.error ?? 'Chargement impossible.');
    setData(r.data);
  }, [onSessionLost]);
  useEffect(() => { void load(); }, [load]);

  const modules = RESOURCES.filter((r) => r.hasStatus);
  const quick = RESOURCES.filter((r) => ['actualites', 'galerie', 'agenda', 'discours'].includes(r.key));

  return (
    <section aria-labelledby="titre-vue">
      <div className="border-l-4 border-gold bg-navy px-6 py-6 text-mist">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">{ROLE_LABEL[role]}</p>
        <h2 id="titre-vue" className="mt-2 font-serif text-3xl font-bold text-white">Bonjour, {session.name}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mist/80">{ROLE_DESCRIPTION[role]}</p>
      </div>

      {can(role, 'content.create') ? (
        <div className="mt-6">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-steel">Accès rapide</h3>
          <div className="mt-3 flex flex-wrap gap-3">
            {quick.map((r) => (
              <button key={r.key} type="button" onClick={() => onNavigate(r.key, { type: 'new' })}
                className="inline-flex items-center gap-2 border border-gold bg-gold px-4 py-2.5 text-sm font-semibold text-ink hover:bg-gold-light">
                <Plus className="h-4 w-4" aria-hidden /> {r.newLabel}
              </button>
            ))}
            {can(role, 'messages.manage') ? (
              <button type="button" onClick={() => onNavigate('messages')} className="inline-flex items-center gap-2 border border-ink px-4 py-2.5 text-sm font-semibold text-ink hover:bg-white">
                <Mail className="h-4 w-4" aria-hidden /> Lire les messages{data?.unread ? ` (${data.unread})` : ''}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {error ? (
        <div role="alert" className="mt-6 flex flex-wrap items-center gap-4 border-l-4 border-red-600 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertTriangle className="h-4 w-4" aria-hidden /> {error}
          <button type="button" onClick={load} className="inline-flex items-center gap-2 border border-red-700 px-3 py-1.5 font-semibold hover:bg-red-100"><RefreshCw className="h-4 w-4" aria-hidden /> Réessayer</button>
        </div>
      ) : null}
      {!data && !error ? <p className="mt-8 flex items-center gap-2 text-steel"><Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> Chargement des statistiques…</p> : null}

      {data ? (
        <>
          {data.hasErrors ? <p role="alert" className="mt-6 border-l-4 border-amber-600 bg-amber-50 px-4 py-3 text-sm text-amber-900">Certaines statistiques n’ont pas pu être lues (migration à appliquer ?).</p> : null}
          {data.notifications && !data.notifications.configured ? (
            <p role="status" className="mt-6 border-l-4 border-amber-600 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <strong>Notifications e-mail non configurées.</strong> Les messages du formulaire de contact sont bien enregistrés et lisibles ici, mais aucun e-mail n’est envoyé au secrétariat (variables RESEND_API_KEY, CONTACT_NOTIFY_TO et CONTACT_FROM_EMAIL à renseigner sur le serveur).
            </p>
          ) : null}
          <h3 className="mt-8 text-sm font-semibold uppercase tracking-wider text-steel">État des contenus</h3>
          <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {modules.map((r) => {
              const c = data.counts[r.key] ?? { published: 0, draft: 0, archived: 0 };
              return (
                <li key={r.key}>
                  <button type="button" onClick={() => onNavigate(r.key)} className={`${card} block w-full p-4 text-left transition hover:border-gold`} aria-label={`${r.label} : ${c.published} publié(s), ${c.draft} brouillon(s)`}>
                    <p className="text-sm font-semibold text-ink">{r.label}</p>
                    <p className="mt-2 font-serif text-3xl font-bold text-ink">{c.published}<span className="ml-2 text-sm font-normal text-steel">publié{c.published > 1 ? 's' : ''}</span></p>
                    <p className="mt-1 text-xs text-steel">{c.draft} brouillon{c.draft > 1 ? 's' : ''}{c.archived ? ` · ${c.archived} archivé${c.archived > 1 ? 's' : ''}` : ''}</p>
                  </button>
                </li>
              );
            })}
            {data.unread !== null ? (
              <li>
                <button type="button" onClick={() => onNavigate('messages')} className={`${card} block w-full p-4 text-left transition hover:border-gold`}>
                  <p className="text-sm font-semibold text-ink">Messages non lus</p>
                  <p className="mt-2 font-serif text-3xl font-bold text-ink">{data.unread}</p>
                  <p className="mt-1 text-xs text-steel">Formulaire de contact</p>
                </button>
              </li>
            ) : null}
          </ul>

          {data.toValidate && data.toValidate.length > 0 ? (
            <div className="mt-8 border-l-4 border-amber-600 bg-amber-50 p-5">
              <h3 className="font-serif text-xl font-bold text-ink">Informations à valider ({data.toValidate.length})</h3>
              <p className="mt-1 text-sm text-amber-900">Éléments marqués comme non confirmés. Le site les signale ou les masque tant qu’ils ne sont pas validés.</p>
              <ul className="mt-4 divide-y divide-amber-200">
                {data.toValidate.map((v) => (
                  <li key={`${v.resource}-${v.id}`} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{v.title}</p>
                      <p className="text-xs text-amber-900">{v.label}{v.note ? ` · ${v.note}` : ''}</p>
                    </div>
                    <button type="button" onClick={() => onNavigate(v.resource)} className="shrink-0 border border-ink px-3 py-1.5 text-sm font-semibold hover:bg-white">Ouvrir le module</button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <div className={`${card} p-5`}>
              <h3 className="font-serif text-xl font-bold text-ink">À relire avant publication</h3>
              {data.pendingReview.length === 0 ? <p className="mt-4 text-sm text-steel">Aucun brouillon en attente.</p> : (
                <ul className="mt-4 divide-y divide-black/10">
                  {data.pendingReview.map((p) => (
                    <li key={`${p.resource}-${p.id}`} className="flex items-center gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink">{p.title}</p>
                        <p className="text-xs text-steel">{p.label} · modifié le {fmtDate(p.updated_at, true)}</p>
                      </div>
                      <button type="button" onClick={() => onNavigate(p.resource, { type: 'preview', id: p.id })} className="inline-flex shrink-0 items-center gap-2 border border-ink px-3 py-1.5 text-sm font-semibold hover:bg-mist" aria-label={`Aperçu de « ${p.title} »`}>
                        <Eye className="h-4 w-4" aria-hidden /> Aperçu
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {data.activity ? (
              <div className={`${card} p-5`}>
                <h3 className="font-serif text-xl font-bold text-ink">Activité récente</h3>
                {data.activity.length === 0 ? <p className="mt-4 text-sm text-steel">Aucune action enregistrée pour le moment.</p> : (
                  <ul className="mt-4 divide-y divide-black/10">
                    {data.activity.map((a) => (
                      <li key={a.id} className="py-3">
                        <p className="text-sm text-ink">{describeAudit(a)}</p>
                        <p className="text-xs text-steel">{a.actor_email ?? '—'} · {fmtDate(a.at, true)}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}
          </div>
        </>
      ) : null}
    </section>
  );
}
