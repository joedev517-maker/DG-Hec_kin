'use client';

import { useCallback, useEffect, useState } from 'react';
import { Loader2, UserPlus, Trash2 } from 'lucide-react';
import { ROLES, ROLE_DESCRIPTION, ROLE_LABEL, isRole, type AdminRole } from '@/lib/permissions';
import { api, fmtDate } from './api';

type Member = { user_id: string; email: string; role: string; last_sign_in_at: string | null };

export function TeamPanel({ selfEmail, onSessionLost }: { selfEmail: string | null; onSessionLost: () => void }) {
  const [rows, setRows] = useState<Member[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<AdminRole>('editor');
  const [busy, setBusy] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await api<Member[]>('GET', '/api/admin/team');
    if (r.status === 401) return onSessionLost();
    if (!r.ok) return setError(r.error ?? 'Chargement impossible.');
    setRows(r.data ?? []);
  }, [onSessionLost]);
  useEffect(() => { void load(); }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null); setFlash(null);
    const r = await api('POST', '/api/admin/team', { email, role });
    setBusy(false);
    if (!r.ok) return setError(r.error ?? 'Ajout impossible.');
    setEmail(''); setFlash('Accès accordé.'); void load();
  }
  async function change(id: string, next: string) {
    setError(null); setFlash(null);
    const r = await api('PATCH', `/api/admin/team/${id}`, { role: next });
    if (!r.ok) setError(r.error ?? 'Modification impossible.'); else setFlash('Rôle modifié.');
    void load();
  }
  async function remove(id: string) {
    setConfirmId(null); setError(null); setFlash(null);
    const r = await api('DELETE', `/api/admin/team/${id}`);
    if (!r.ok) setError(r.error ?? 'Retrait impossible.'); else setFlash('Accès retiré.');
    void load();
  }

  return (
    <section aria-labelledby="titre-equipe">
      <h2 id="titre-equipe" className="font-serif text-2xl font-bold text-ink">Équipe et rôles</h2>
      <p className="mt-2 text-sm text-steel">Pour ajouter une personne : invitez-la d’abord depuis Supabase (Authentication → Users → Invite user), puis attribuez-lui un rôle ici. Il n’existe aucune inscription publique.</p>
      {flash ? <p role="status" className="mt-4 border-l-4 border-emerald-600 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{flash}</p> : null}
      {error ? <p role="alert" className="mt-4 border-l-4 border-red-600 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p> : null}

      <form onSubmit={add} className="mt-6 flex flex-wrap items-end gap-4 border border-black/10 bg-white p-5">
        <div className="min-w-[14rem] flex-1">
          <label htmlFor="tm-email" className="block text-sm font-semibold">Adresse e-mail du compte invité</label>
          <input id="tm-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 w-full border border-black/25 px-3 py-2.5 focus:border-royal focus:outline-none focus:ring-2 focus:ring-royal/40" />
        </div>
        <div>
          <label htmlFor="tm-role" className="block text-sm font-semibold">Rôle</label>
          <select id="tm-role" value={role} onChange={(e) => setRole(e.target.value as AdminRole)} className="mt-2 border border-black/25 bg-white px-3 py-2.5">
            {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          </select>
        </div>
        <button type="submit" disabled={busy} className="inline-flex items-center gap-2 bg-gold px-4 py-2.5 text-sm font-semibold text-ink hover:bg-gold-light disabled:opacity-60">
          {busy ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <UserPlus className="h-4 w-4" aria-hidden />} Accorder l’accès
        </button>
      </form>

      {!rows && !error ? <p className="mt-8 flex items-center gap-2 text-steel"><Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> Chargement…</p> : null}
      {rows ? (
        <ul className="mt-6 divide-y divide-black/10 border border-black/10 bg-white">
          {rows.map((m) => (
            <li key={m.user_id} className="flex flex-wrap items-center gap-x-6 gap-y-2 p-4">
              <div className="min-w-0 flex-1 basis-56">
                <p className="truncate font-semibold text-ink">{m.email}{m.email === selfEmail ? ' (vous)' : ''}</p>
                <p className="text-xs text-steel">Dernière connexion : {m.last_sign_in_at ? fmtDate(m.last_sign_in_at, true) : 'jamais'}</p>
                {isRole(m.role) ? <p className="mt-1 text-xs text-steel">{ROLE_DESCRIPTION[m.role]}</p> : null}
              </div>
              <label className="text-sm">
                <span className="sr-only">Rôle de {m.email}</span>
                <select value={m.role} onChange={(e) => change(m.user_id, e.target.value)} className="border border-black/25 bg-white px-3 py-2">
                  {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                </select>
              </label>
              {m.email === selfEmail ? null : confirmId === m.user_id ? (
                <span className="flex items-center gap-2 text-sm">Retirer l’accès ?
                  <button type="button" onClick={() => remove(m.user_id)} className="bg-red-700 px-3 py-2 font-semibold text-white hover:bg-red-800">Oui, retirer</button>
                  <button type="button" onClick={() => setConfirmId(null)} className="border border-black/20 px-3 py-2">Annuler</button>
                </span>
              ) : (
                <button type="button" onClick={() => setConfirmId(m.user_id)} className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50" aria-label={`Retirer l’accès de ${m.email}`}><Trash2 className="h-4 w-4" aria-hidden /></button>
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
