'use client';

import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { STATUS_LABEL, type Resource } from '@/lib/admin-config';
import { fmtDate } from './api';
import { EditorialChapter } from '@/components/editorial/chapter';
import { RichText } from '@/components/rich-text';

type Values = Record<string, unknown>;

/**
 * Aperçu d'un contenu AVANT validation : rendu proche de la page publique, avec un bandeau d'état explicite.
 * Fonctionne pour une ligne enregistrée comme pour les valeurs en cours de saisie.
 */
export function PreviewDialog({ res, values, onClose, actions }: { res: Resource; values: Values; onClose: () => void; actions?: React.ReactNode }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  const str = (k: string) => (typeof values[k] === 'string' && values[k] ? String(values[k]) : '');
  const title = str(res.titleField) || '(sans titre)';
  const lead = str('summary') || str('caption') || str('short_intro') || str('description') || str('source_title');
  const body = str('body') || str('description') || [str('bio_direction'), str('bio_teaching'), str('bio_politics')].filter(Boolean).join('\n\n');
  const image = str('image_url') || str('photo_url');
  const richName = res.fields.find((f) => f.type === 'rich')?.name;
  const richField = richName ? str(richName) : '';
  const status = res.hasStatus ? String(values.status ?? 'draft') : null;
  const meta = res.fields
    .filter((f) => ['date', 'datetime'].includes(f.type) && values[f.name])
    .map((f) => `${f.label} : ${fmtDate(values[f.name], f.type === 'datetime')}`);

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-navy/80 p-4 sm:p-8" role="dialog" aria-modal="true" aria-label={`Aperçu : ${title}`} onClick={onClose}>
      <div className="relative w-full max-w-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-4 border-gold bg-navy px-5 py-3 text-mist">
          <p className="text-sm">
            <strong className="text-gold">Aperçu</strong>
            {status ? <> — {STATUS_LABEL[status] ?? status}{status !== 'published' ? ' : invisible pour les visiteurs' : ' : visible sur le site'}</> : null}
          </p>
          <button ref={closeRef} type="button" onClick={onClose} className="inline-flex items-center gap-2 border border-white/30 px-3 py-1.5 text-sm hover:bg-white/10" aria-label="Fermer l’aperçu">
            <X className="h-4 w-4" aria-hidden /> Fermer
          </button>
        </div>
        {res.key === 'chapitres' ? (
          // Aperçu fidèle : le chapitre est rendu par le MÊME composant que le site public.
          <div className="max-h-[75vh] overflow-y-auto">
            <EditorialChapter
              tone="white"
              wide={!str('image_url')}
              section={{ kicker: str('kicker'), title, lead: str('lead') || undefined, body: str('body'), image: str('image_url') || undefined, imageAlt: str('image_alt'), imageCaption: str('image_caption') || undefined }}
            />
          </div>
        ) : (
        <article className="p-6 sm:p-10">
          <p className="kicker text-royal">{res.singular}</p>
          <h2 className="mt-3 font-serif text-3xl font-bold leading-tight text-ink">{title}</h2>
          {meta.length ? <p className="mt-3 text-sm text-steel">{meta.join(' · ')}</p> : null}
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element -- aperçu d'administration : l'image est affichée telle qu'enregistrée
            <img src={image} alt={str('image_alt')} className="mt-6 max-h-96 w-full object-cover" />
          ) : null}
          {lead ? <p className="mt-6 text-lg leading-relaxed text-ink/80">{lead}</p> : null}
          {richField ? <RichText value={richField} dropcap className="mt-6" /> : null}
          {!richField && body ? <div className="mt-6 space-y-4 leading-relaxed text-ink/80">{body.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</div> : null}
          {values.needs_validation === true || values.needs_validation === 'true' ? <p className="mt-6 border-l-4 border-amber-600 bg-amber-50 px-4 py-3 text-sm text-amber-900">À valider : {str('validation_note') || 'information à confirmer'}</p> : null}
          {!lead && !body && !image ? <p className="mt-6 text-steel">Ce contenu ne comporte pas encore de texte.</p> : null}
        </article>
        )}
        {actions ? <div className="flex flex-wrap gap-3 border-t border-black/10 bg-mist px-5 py-4">{actions}</div> : null}
      </div>
    </div>
  );
}
