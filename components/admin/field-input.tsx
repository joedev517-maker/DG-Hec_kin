'use client';

import { useRef, useState } from 'react';
import { Bold, Heading2, Heading3, Italic, List, Loader2, MessageSquareQuote, Pilcrow, Subtitles, Upload, X } from 'lucide-react';
import type { Field } from '@/lib/admin-config';
import { uploadFile } from './api';

const input = 'mt-2 w-full border border-black/25 bg-white px-3 py-2.5 text-base text-ink focus:border-royal focus:outline-none focus:ring-2 focus:ring-royal/40';

export function FieldInput({ field, value, error, onChange }: { field: Field; value: string; error?: string; onChange: (v: string) => void }) {
  const id = `f-${field.name}`;
  const common = { id, name: field.name, 'aria-invalid': !!error, 'aria-describedby': error ? `${id}-err` : field.help ? `${id}-help` : undefined } as const;

  return (
    <div className={['textarea', 'image', 'document', 'rich'].includes(field.type) ? 'md:col-span-2' : ''}>
      <label htmlFor={id} className="block text-sm font-semibold text-ink">
        {field.label} {field.required ? <span className="text-red-700" aria-label="obligatoire">*</span> : null}
      </label>
      {field.type === 'boolean' ? (
        <label className="mt-2 flex items-center gap-3 text-base text-ink">
          <input {...common} type="checkbox" checked={value === 'true'} onChange={(e) => onChange(e.target.checked ? 'true' : '')} className="h-5 w-5 accent-royal" />
          Oui
        </label>
      ) : field.type === 'rich' ? (
        <RichEditor id={id} value={value} rows={field.rows ?? 12} max={field.max} onChange={onChange} describedBy={common['aria-describedby']} />
      ) : field.type === 'textarea' ? (
        <textarea {...common} rows={field.rows ?? 4} maxLength={field.max} value={value} onChange={(e) => onChange(e.target.value)} className={input} />
      ) : field.type === 'select' ? (
        <select {...common} value={value} onChange={(e) => onChange(e.target.value)} className={input}>
          <option value="">— Choisir —</option>
          {field.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ) : field.type === 'image' || field.type === 'document' ? (
        <UploadField field={field} id={id} value={value} onChange={onChange} />
      ) : (
        <input
          {...common}
          type={field.type === 'date' ? 'date' : field.type === 'datetime' ? 'datetime-local' : field.type === 'number' ? 'number' : 'text'}
          inputMode={field.type === 'number' ? 'numeric' : undefined}
          min={field.type === 'number' ? field.min : undefined}
          max={field.type === 'number' ? field.max : undefined}
          maxLength={field.type === 'text' || field.type === 'slug' ? field.max : undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={input}
        />
      )}
      {error ? <p id={`${id}-err`} role="alert" className="mt-1 text-sm text-red-700">{error}</p> : field.help ? <p id={`${id}-help`} className="mt-1 text-xs text-steel">{field.help}</p> : null}
    </div>
  );
}

function UploadField({ field, id, value, onChange }: { field: Field; id: string; value: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const isImage = field.type === 'image';

  async function pick(file: File | undefined) {
    if (!file) return;
    setBusy(true); setErr(null);
    const r = await uploadFile(file, isImage ? 'image' : 'document');
    setBusy(false);
    if (r.ok && r.url) onChange(r.url); else setErr(r.error ?? 'Téléversement impossible.');
    if (ref.current) ref.current.value = '';
  }

  return (
    <div className="mt-2">
      {value ? (
        <div className="flex items-start gap-3 border border-black/15 bg-white p-3">
          {isImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="Aperçu" className="h-24 w-36 shrink-0 object-cover" />
          ) : (
            <a href={value} target="_blank" rel="noopener noreferrer" className="break-all text-sm underline">Voir le document actuel</a>
          )}
          <button type="button" onClick={() => onChange('')} className="ml-auto inline-flex items-center gap-1 text-sm text-red-700 hover:underline">
            <X className="h-4 w-4" aria-hidden /> Retirer
          </button>
        </div>
      ) : null}
      <input ref={ref} id={id} type="file" accept={isImage ? 'image/jpeg,image/png,image/webp' : 'application/pdf'} className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
      <button type="button" disabled={busy} onClick={() => ref.current?.click()} className="mt-2 inline-flex items-center gap-2 border border-ink bg-white px-4 py-2.5 text-sm font-semibold text-ink hover:bg-mist disabled:opacity-60">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Upload className="h-4 w-4" aria-hidden />}
        {busy ? 'Téléversement…' : value ? 'Remplacer' : isImage ? 'Choisir une image' : 'Choisir un PDF'}
      </button>
      {err ? <p role="alert" className="mt-1 text-sm text-red-700">{err}</p> : null}
    </div>
  );
}

/**
 * Éditeur de texte confortable pour le secrétariat : barre d'outils (intertitre, sous-titre, paragraphe, citation,
 * légende, liste, gras, italique) qui écrit le balisage éditorial à la place de l'utilisateur. Aucun code à connaître.
 */
function RichEditor({ id, value, rows, max, onChange, describedBy }: { id: string; value: string; rows: number; max?: number; onChange: (v: string) => void; describedBy?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);

  function apply(fn: (sel: string) => { text: string; select?: [number, number] }, block = false) {
    const el = ref.current;
    if (!el) return;
    let start = el.selectionStart;
    let end = el.selectionEnd;
    if (block) {
      // Les balises de bloc s'appliquent aux lignes entières.
      start = value.lastIndexOf('\n', start - 1) + 1;
      const nl = value.indexOf('\n', end);
      end = nl === -1 ? value.length : nl;
    }
    const sel = value.slice(start, end);
    const out = fn(sel);
    const next = value.slice(0, start) + out.text + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + out.text.length;
      el.setSelectionRange(out.select ? start + out.select[0] : pos, out.select ? start + out.select[1] : pos);
    });
  }
  const strip = (l: string) => l.replace(/^(###|##|>|::|-)\s?/, '');
  const prefix = (p: string, placeholder: string) => () => apply((sel) => ({ text: sel.split('\n').map((l) => `${p} ${strip(l) || placeholder}`).join('\n') }), true);
  const wrap = (m: string, placeholder: string) => () => apply((sel) => (sel ? { text: `${m}${sel}${m}` } : { text: `${m}${placeholder}${m}`, select: [m.length, m.length + placeholder.length] }));

  const tools: { label: string; icon: React.ReactNode; run: () => void }[] = [
    { label: 'Intertitre', icon: <Heading2 className="h-4 w-4" aria-hidden />, run: prefix('##', 'Intertitre') },
    { label: 'Sous-titre', icon: <Heading3 className="h-4 w-4" aria-hidden />, run: prefix('###', 'Sous-titre') },
    { label: 'Paragraphe', icon: <Pilcrow className="h-4 w-4" aria-hidden />, run: () => apply((sel) => ({ text: sel.split('\n').map(strip).join('\n') }), true) },
    { label: 'Citation', icon: <MessageSquareQuote className="h-4 w-4" aria-hidden />, run: prefix('>', 'Citation | Source') },
    { label: 'Légende', icon: <Subtitles className="h-4 w-4" aria-hidden />, run: prefix('::', 'Légende') },
    { label: 'Liste', icon: <List className="h-4 w-4" aria-hidden />, run: prefix('-', 'Élément') },
    { label: 'Gras', icon: <Bold className="h-4 w-4" aria-hidden />, run: wrap('**', 'texte important') },
    { label: 'Italique', icon: <Italic className="h-4 w-4" aria-hidden />, run: wrap('*', 'texte en italique') },
  ];

  return (
    <div className="mt-2 border border-black/25 bg-white focus-within:border-royal focus-within:ring-2 focus-within:ring-royal/40">
      <div role="toolbar" aria-label="Mise en forme" className="flex flex-wrap gap-1 border-b border-black/15 bg-mist p-2">
        {tools.map((t) => (
          <button key={t.label} type="button" onClick={t.run} title={t.label} className="inline-flex items-center gap-1.5 border border-black/15 bg-white px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-gold hover:bg-gold/20">
            {t.icon}{t.label}
          </button>
        ))}
      </div>
      <textarea
        ref={ref}
        id={id}
        name={id}
        rows={rows}
        maxLength={max}
        aria-describedby={describedBy}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="block w-full resize-y bg-white px-3 py-3 text-base leading-relaxed text-ink focus:outline-none"
      />
      <p className="border-t border-black/10 bg-mist/60 px-3 py-1.5 text-xs text-steel">
        Une ligne vide sépare deux paragraphes. Sélectionnez un passage puis cliquez sur un bouton. {max ? `${value.length} / ${max} caractères.` : ''}
      </p>
    </div>
  );
}
