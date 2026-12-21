'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ExternalLink, Eye, EyeOff, Loader2, Pencil, Plus, Send, Trash2, ArrowLeft } from 'lucide-react';
import { STATUS_LABEL, STATUS_OPTIONS, slugify, type Field, type Resource } from '@/lib/admin-config';
import { can, mustStayDraft, type AdminRole } from '@/lib/permissions';
import { api, fmtDate, fromLocalInput, toLocalInput } from './api';
import { FieldInput } from './field-input';
import { PreviewDialog } from './preview-dialog';
import type { Intent } from './overview-panel';

type Row = Record<string, unknown> & { id: string };
const btn = 'inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60';

const badge: Record<string, string> = {
  published: 'bg-emerald-100 text-emerald-900',
  draft: 'bg-amber-100 text-amber-900',
  archived: 'bg-black/10 text-ink',
};

function initialValues(res: Resource, row: Row | null): Record<string, string> {
  const v: Record<string, string> = {};
  for (const f of res.fields) {
    const raw = row?.[f.name];
    v[f.name] = raw == null || raw === false ? '' : f.type === 'datetime' ? toLocalInput(raw) : String(raw);
  }
  if (res.hasStatus) v.status = row ? String(row.status ?? 'draft') : 'draft';
  return v;
}

function cell(f: Field, value: unknown): string {
  if (value == null || value === '') return '—';
  if (f.type === 'datetime') return fmtDate(value, true);
  if (f.type === 'date') return fmtDate(value);
  if (f.type === 'select') return f.options?.find((o) => o.value === value)?.label ?? String(value);
  if (f.type === 'boolean') return value === true ? 'Oui' : 'Non';
  if (f.type === 'rich') return String(value).slice(0, 80);
  return String(value);
}

export function ResourcePanel({ res, role, intent, onSessionLost }: { res: Resource; role: AdminRole; intent?: Intent; onSessionLost: () => void }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Row | 'new' | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [preview, setPreview] = useState<Row | null>(null);
  const canCreate = can(role, res.singleton ? 'profile.edit' : 'content.create');
  const canEditFields = can(role, res.singleton ? 'profile.edit' : 'content.edit');
  const canPublish = res.hasStatus && can(role, 'content.publish');
  const canDelete = can(role, 'content.delete');

  const load = useCallback(async () => {
    setRows(null); setError(null);
    const r = await api<Row[]>('GET', `/api/admin/${res.key}`);
    if (r.status === 401 || r.status === 403) return onSessionLost();
    if (!r.ok) return setError(r.error ?? 'Chargement impossible.');
    const list = r.data ?? [];
    setRows(list);
    if (res.singleton) setEditing(list[0] ?? 'new');
  }, [res.key, res.singleton, onSessionLost]);

  useEffect(() => { setEditing(null); setFlash(null); setConfirmId(null); void load(); }, [load]);

  // Raccourcis du tableau de bord : « Nouvelle … » ouvre le formulaire ; « Aperçu » ouvre le brouillon à relire.
  useEffect(() => {
    if (!intent || !rows) return;
    if (intent.type === 'new' && canCreate && !res.singleton) setEditing('new');
    if (intent.type === 'preview') setPreview(rows.find((r) => r.id === intent.id) ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- à exécuter une seule fois, quand la liste est chargée
  }, [rows === null]);

  async function setStatus(row: Row, status: 'draft' | 'published' | 'archived') {
    setFlash(null); setError(null);
    const r = await api('PATCH', `/api/admin/${res.key}/${row.id}`, { status });
    if (r.status === 401) return onSessionLost();
    if (!r.ok) return setError(r.error ?? 'Action impossible.');
    setPreview(null);
    setFlash(status === 'published' ? 'Publié : le contenu est visible sur le site.' : status === 'draft' ? 'Dépublié : le contenu n’est plus visible sur le site.' : 'Archivé.');
    void load();
  }

  async function remove(id: string) {
    const r = await api('DELETE', `/api/admin/${res.key}/${id}`);
    setConfirmId(null);
    if (r.status === 401 || r.status === 403) return onSessionLost();
    if (!r.ok) return setError(r.error ?? 'Suppression impossible.');
    setFlash('Supprimé.'); void load();
  }

  if (editing) {
    return (
      <EditorForm
        res={res}
        role={role}
        row={editing === 'new' ? null : editing}
        onCancel={res.singleton ? undefined : () => setEditing(null)}
        onSessionLost={onSessionLost}
        onSaved={(msg) => { setFlash(msg); if (!res.singleton) setEditing(null); void load(); }}
        flash={res.singleton ? flash : null}
      />
    );
  }

  const listFields = res.fields.filter((f) => f.inList);

  return (
    <section aria-labelledby="titre-module">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="titre-module" className="font-serif text-2xl font-bold text-ink">{res.label}</h2>
        {canCreate ? (
          <button type="button" onClick={() => { setFlash(null); setEditing('new'); }} className={`${btn} bg-gold text-ink hover:bg-gold-light`}>
            <Plus className="h-4 w-4" aria-hidden /> {res.newLabel}
          </button>
        ) : null}
      </div>
      {flash ? <p role="status" className="mt-4 border-l-4 border-emerald-600 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{flash}</p> : null}
      {error ? <p role="alert" className="mt-4 border-l-4 border-red-600 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p> : null}
      {rows === null && !error ? <p className="mt-8 flex items-center gap-2 text-steel"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Chargement…</p> : null}
      {rows && rows.length === 0 ? (
        <p className="mt-8 border border-dashed border-black/25 bg-white p-8 text-center text-steel">Aucun élément pour le moment.{canCreate ? ' Utilisez le bouton en haut à droite pour créer le premier.' : ''}</p>
      ) : null}
      {rows && rows.length > 0 ? (
        <ul className="mt-6 divide-y divide-black/10 border border-black/10 bg-white">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 p-4">
              <div className="min-w-0 flex-1 basis-64">
                <p className="truncate font-semibold text-ink">{String(row[res.titleField] ?? '(sans titre)')}</p>
                <p className="mt-1 text-xs text-steel">
                  {listFields.filter((f) => f.name !== res.titleField).map((f) => `${f.label} : ${cell(f, row[f.name])}`).join(' · ')}
                </p>
              </div>
              {res.hasStatus ? <span className={`px-2.5 py-1 text-xs font-semibold ${badge[String(row.status)] ?? ''}`}>{STATUS_LABEL[String(row.status)] ?? String(row.status)}</span> : null}
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => setPreview(row)} className={`${btn} border border-black/20 hover:bg-mist`} aria-label={`Aperçu de « ${String(row[res.titleField] ?? '')} »`}>
                  <Eye className="h-4 w-4" aria-hidden /> Aperçu
                </button>
                {res.publicPath && row.status === 'published' && row.slug ? (
                  <a href={`${res.publicPath}/${String(row.slug)}`} target="_blank" rel="noopener noreferrer" className={`${btn} border border-black/20 hover:bg-mist`} aria-label={`Voir « ${String(row[res.titleField])} » sur le site`}>
                    <ExternalLink className="h-4 w-4" aria-hidden />
                  </a>
                ) : null}
                {canPublish && row.status !== 'published' ? (
                  <button type="button" onClick={() => setStatus(row, 'published')} className={`${btn} bg-emerald-700 text-white hover:bg-emerald-800`} aria-label={`Publier « ${String(row[res.titleField] ?? '')} »`}>
                    <Send className="h-4 w-4" aria-hidden /> Publier
                  </button>
                ) : null}
                {canPublish && row.status === 'published' ? (
                  <button type="button" onClick={() => setStatus(row, 'draft')} className={`${btn} border border-amber-700 text-amber-900 hover:bg-amber-50`} aria-label={`Dépublier « ${String(row[res.titleField] ?? '')} »`}>
                    <EyeOff className="h-4 w-4" aria-hidden /> Dépublier
                  </button>
                ) : null}
                {canEditFields && !(mustStayDraft(role) && res.hasStatus && row.status !== 'draft') ? (
                  <button type="button" onClick={() => { setFlash(null); setEditing(row); }} className={`${btn} border border-ink hover:bg-mist`}>
                    <Pencil className="h-4 w-4" aria-hidden /> Modifier
                  </button>
                ) : null}
                {canDelete && !res.singleton ? (
                  confirmId === row.id ? (
                    <span className="flex items-center gap-2 text-sm">
                      Supprimer définitivement ?
                      <button type="button" onClick={() => remove(row.id)} className={`${btn} bg-red-700 text-white hover:bg-red-800`}>Oui, supprimer</button>
                      <button type="button" onClick={() => setConfirmId(null)} className={`${btn} border border-black/20`}>Annuler</button>
                    </span>
                  ) : (
                    <button type="button" onClick={() => setConfirmId(row.id)} className={`${btn} text-red-700 hover:bg-red-50`} aria-label={`Supprimer « ${String(row[res.titleField] ?? '')} »`}>
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  )
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {preview ? (
        <PreviewDialog
          res={res}
          values={preview}
          onClose={() => setPreview(null)}
          actions={canPublish ? (
            preview.status === 'published'
              ? <button type="button" onClick={() => setStatus(preview, 'draft')} className={`${btn} border border-amber-700 text-amber-900 hover:bg-amber-50`}><EyeOff className="h-4 w-4" aria-hidden /> Dépublier</button>
              : <button type="button" onClick={() => setStatus(preview, 'published')} className={`${btn} bg-emerald-700 text-white hover:bg-emerald-800`}><Send className="h-4 w-4" aria-hidden /> Valider et publier</button>
          ) : undefined}
        />
      ) : null}
    </section>
  );
}

function EditorForm({ res, role, row, onCancel, onSaved, onSessionLost, flash }: {
  res: Resource; role: AdminRole; row: Row | null; onCancel?: () => void; onSaved: (msg: string) => void; onSessionLost: () => void; flash: string | null;
}) {
  const [values, setValues] = useState(() => initialValues(res, row));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [slugTouched, setSlugTouched] = useState(!!row);
  const [showPreview, setShowPreview] = useState(false);
  const draftOnly = mustStayDraft(role);
  const hasSlug = useMemo(() => res.fields.some((f) => f.type === 'slug'), [res.fields]);

  function set(name: string, v: string) {
    setValues((prev) => {
      const next = { ...prev, [name]: v };
      if (name === 'slug') setSlugTouched(true);
      if (name === 'title' && hasSlug && !slugTouched) next.slug = slugify(v);
      return next;
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true); setErrors({}); setFormError(null);
    const payload: Record<string, unknown> = {};
    for (const f of res.fields) payload[f.name] = f.type === 'datetime' ? fromLocalInput(values[f.name] ?? '') : (values[f.name] ?? '');
    if (res.hasStatus) payload.status = draftOnly ? 'draft' : values.status;
    const r = row
      ? await api('PATCH', `/api/admin/${res.key}/${row.id}`, payload)
      : await api('POST', `/api/admin/${res.key}`, payload);
    setSaving(false);
    if (r.status === 401 || r.status === 403) return onSessionLost();
    if (!r.ok) {
      setErrors(r.fields ?? {});
      setFormError(r.error ?? 'Enregistrement impossible.');
      document.getElementById('admin-form-error')?.focus();
      return;
    }
    onSaved(row ? 'Modifications enregistrées.' : 'Créé avec succès.');
  }

  const published = values.status === 'published';

  return (
    <form onSubmit={submit} noValidate aria-labelledby="titre-form">
      {onCancel ? (
        <button type="button" onClick={onCancel} className="mb-4 inline-flex items-center gap-2 text-sm text-steel hover:text-ink">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Retour à la liste
        </button>
      ) : null}
      <h2 id="titre-form" className="font-serif text-2xl font-bold text-ink">
        {res.singleton ? 'Biographie du Directeur général' : row ? `Modifier : ${String(row[res.titleField] ?? '')}` : res.newLabel}
      </h2>
      {flash ? <p role="status" className="mt-4 border-l-4 border-emerald-600 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{flash}</p> : null}
      {formError ? <p id="admin-form-error" tabIndex={-1} role="alert" className="mt-4 border-l-4 border-red-600 bg-red-50 px-4 py-3 text-sm text-red-800">{formError}</p> : null}

      <div className="mt-6 grid gap-6 border border-black/10 bg-white p-5 md:grid-cols-2 md:p-8">
        {res.fields.map((f) => (
          <FieldInput key={f.name} field={f} value={values[f.name] ?? ''} error={errors[f.name]} onChange={(v) => set(f.name, v)} />
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-end gap-4">
        {res.hasStatus && draftOnly ? (
          <p className="max-w-xs text-sm text-steel"><strong className="text-ink">Brouillon.</strong> Votre rôle (éditeur) enregistre des brouillons ; un validateur ou un administrateur les publie.</p>
        ) : res.hasStatus ? (
          <div>
            <label htmlFor="f-status" className="block text-sm font-semibold text-ink">Visibilité</label>
            <select id="f-status" value={values.status} onChange={(e) => set('status', e.target.value)} className="mt-2 border border-black/25 bg-white px-3 py-2.5 text-base">
              {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        ) : null}
        <button type="submit" disabled={saving} className={`${btn} bg-gold text-ink hover:bg-gold-light`}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
          {saving ? 'Enregistrement…' : published && !draftOnly ? 'Enregistrer et publier' : res.hasStatus && (values.status === 'draft' || draftOnly) ? 'Enregistrer le brouillon' : 'Enregistrer'}
        </button>
        <button type="button" onClick={() => setShowPreview(true)} className={`${btn} border border-black/25 hover:bg-mist`}><Eye className="h-4 w-4" aria-hidden /> Aperçu</button>
        {onCancel ? <button type="button" onClick={onCancel} className={`${btn} border border-black/25 hover:bg-mist`}>Annuler</button> : null}
      </div>
      {res.hasStatus ? <p className="mt-3 text-xs text-steel">Un contenu en « Brouillon » n’est visible que dans cet espace. Une publication ou une dépublication est prise en compte immédiatement sur le site.</p> : null}
      {showPreview ? <PreviewDialog res={res} values={{ ...values, status: draftOnly ? 'draft' : values.status }} onClose={() => setShowPreview(false)} /> : null}
    </form>
  );
}
