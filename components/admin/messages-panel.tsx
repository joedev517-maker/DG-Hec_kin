'use client';

import { useCallback, useEffect, useState } from 'react';
import { Archive, Loader2, Mail, MailOpen, Trash2 } from 'lucide-react';
import type { AdminMessage } from '@/lib/admin-config';
import { api, fmtDate } from './api';

const btn = 'inline-flex items-center gap-2 border border-black/25 bg-white px-3 py-2 text-sm font-semibold hover:bg-mist';
type Filter = 'unread' | 'all' | 'archived';

export function MessagesPanel({ onSessionLost, onUnread }: { onSessionLost: () => void; onUnread: (n: number) => void }) {
  const [rows, setRows] = useState<AdminMessage[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('unread');
  const [open, setOpen] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await api<AdminMessage[]>('GET', '/api/admin/messages');
    if (r.status === 401 || r.status === 403) return onSessionLost();
    if (!r.ok) return setError(r.error ?? 'Chargement impossible.');
    setRows(r.data ?? []);
    onUnread((r.data ?? []).filter((m) => m.status === 'unread').length);
  }, [onSessionLost, onUnread]);

  useEffect(() => { void load(); }, [load]);

  async function setStatus(id: string, status: AdminMessage['status']) {
    const r = await api('PATCH', `/api/admin/messages/${id}`, { status });
    if (r.status === 401 || r.status === 403) return onSessionLost();
    if (!r.ok) return setError(r.error ?? 'Action impossible.');
    void load();
  }
  async function remove(id: string) {
    const r = await api('DELETE', `/api/admin/messages/${id}`);
    setConfirmId(null);
    if (!r.ok) return setError(r.error ?? 'Suppression impossible.');
    setOpen(null); void load();
  }
  function toggle(m: AdminMessage) {
    setOpen(open === m.id ? null : m.id);
    if (m.status === 'unread') void setStatus(m.id, 'read');
  }

  const shown = (rows ?? []).filter((m) => (filter === 'all' ? m.status !== 'archived' : m.status === filter));
  const tabs: { k: Filter; l: string }[] = [{ k: 'unread', l: 'Non lus' }, { k: 'all', l: 'Tous' }, { k: 'archived', l: 'Archivés' }];

  return (
    <section aria-labelledby="titre-messages">
      <h2 id="titre-messages" className="font-serif text-2xl font-bold text-ink">Messages reçus</h2>
      <div className="mt-4 flex gap-2" role="tablist" aria-label="Filtrer les messages">
        {tabs.map((t) => (
          <button key={t.k} role="tab" aria-selected={filter === t.k} onClick={() => setFilter(t.k)} className={`px-4 py-2 text-sm font-semibold ${filter === t.k ? 'bg-navy text-gold' : 'border border-black/20 bg-white hover:bg-mist'}`}>{t.l}</button>
        ))}
      </div>
      {error ? <p role="alert" className="mt-4 border-l-4 border-red-600 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p> : null}
      {rows === null && !error ? <p className="mt-8 flex items-center gap-2 text-steel"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Chargement…</p> : null}
      {rows && shown.length === 0 ? <p className="mt-8 border border-dashed border-black/25 bg-white p-8 text-center text-steel">Aucun message dans cette vue.</p> : null}
      <ul className="mt-6 divide-y divide-black/10 border border-black/10 bg-white">
        {shown.map((m) => (
          <li key={m.id} className="p-4">
            <button type="button" onClick={() => toggle(m)} aria-expanded={open === m.id} className="flex w-full items-start gap-3 text-left">
              {m.status === 'unread' ? <Mail className="mt-1 h-5 w-5 shrink-0 text-royal" aria-label="Non lu" /> : <MailOpen className="mt-1 h-5 w-5 shrink-0 text-steel" aria-hidden />}
              <span className="min-w-0 flex-1">
                <span className={`block truncate ${m.status === 'unread' ? 'font-bold' : 'font-medium'} text-ink`}>{m.subject}</span>
                <span className="block truncate text-sm text-steel">{m.name} · {m.email} · {fmtDate(m.created_at, true)}</span>
              </span>
            </button>
            {open === m.id ? (
              <div className="mt-4 border-t border-black/10 pt-4">
                <p className="whitespace-pre-wrap text-ink">{m.body}</p>
                {m.phone ? <p className="mt-3 text-sm text-steel">Téléphone : {m.phone}</p> : null}
                <div className="mt-5 flex flex-wrap gap-2">
                  <a className={btn} href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}><Mail className="h-4 w-4" aria-hidden /> Répondre par e-mail</a>
                  {m.status !== 'unread' ? <button type="button" className={btn} onClick={() => setStatus(m.id, 'unread')}>Marquer non lu</button> : null}
                  {m.status !== 'archived' ? <button type="button" className={btn} onClick={() => setStatus(m.id, 'archived')}><Archive className="h-4 w-4" aria-hidden /> Archiver</button> : <button type="button" className={btn} onClick={() => setStatus(m.id, 'read')}>Désarchiver</button>}
                  {confirmId === m.id ? (
                    <span className="flex items-center gap-2 text-sm">Supprimer définitivement ?
                      <button type="button" onClick={() => remove(m.id)} className="bg-red-700 px-3 py-2 font-semibold text-white">Oui</button>
                      <button type="button" onClick={() => setConfirmId(null)} className={btn}>Non</button>
                    </span>
                  ) : <button type="button" className={`${btn} text-red-700`} onClick={() => setConfirmId(m.id)}><Trash2 className="h-4 w-4" aria-hidden /> Supprimer</button>}
                </div>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
