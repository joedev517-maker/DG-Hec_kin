'use client';

import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { contactSchema, type ContactValues } from '@/lib/contact';
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

type Status = 'idle' | 'sending' | 'sent' | 'error';

export function ContactForm() {
  const [status, setStatus] = useState<Status>('idle');
  const [serverError, setServerError] = useState<string | null>(null);
  // Horodatage d'affichage (piège anti-robot) et champ leurre « website » (honeypot).
  const startedAt = useRef(Date.now());
  const [website, setWebsite] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: '', email: '', phone: '', subject: '', body: '' },
  });

  async function onSubmit(values: ContactValues) {
    setStatus('sending');
    setServerError(null);

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, website, startedAt: startedAt.current }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setServerError(data.error ?? 'Une erreur est survenue lors de l’envoi. Veuillez réessayer.');
        setStatus('error');
        return;
      }
    } catch {
      setServerError('Connexion impossible. Vérifiez votre réseau puis réessayez.');
      setStatus('error');
      return;
    }

    setStatus('sent');
    reset();
    startedAt.current = Date.now();
  }

  if (status === 'sent') {
    return (
      <div className="border border-black/10 bg-mist px-8 py-16 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-royal" strokeWidth={1.25} />
        <h2 className="mt-6 font-serif text-2xl text-ink md:text-3xl">
          Message bien reçu.
        </h2>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-steel md:text-base">
          Merci pour votre message. Il a été transmis à l’équipe et recevra une
          réponse dès son traitement.
        </p>
        <button
          type="button"
          onClick={() => setStatus('idle')}
          className="btn btn-line mt-8"
        >
          Envoyer un autre message
        </button>
      </div>
    );
  }

  const inputClass =
    'w-full border border-black/15 bg-white px-4 py-3 text-sm text-ink placeholder:text-steel/60 outline-none transition-colors focus:border-royal';
  const labelClass = 'mb-2 block text-xs font-medium uppercase tracking-[0.16em] text-steel';

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="website">Ne pas remplir ce champ</label>
        <input id="website" type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className={labelClass}>Nom complet *</label>
          <input id="name" type="text" autoComplete="name" className={inputClass}
            placeholder="Votre nom" {...register('name')} />
          {errors.name && (
            <p className="mt-2 text-xs text-red-700">{errors.name.message}</p>
          )}
        </div>
        <div>
          <label htmlFor="email" className={labelClass}>Adresse e-mail *</label>
          <input id="email" type="email" autoComplete="email" className={inputClass}
            placeholder="vous@exemple.com" {...register('email')} />
          {errors.email && (
            <p className="mt-2 text-xs text-red-700">{errors.email.message}</p>
          )}
        </div>
      </div>

      <div className="mt-6">
        <label htmlFor="phone" className={labelClass}>Téléphone (facultatif)</label>
        <input id="phone" type="tel" autoComplete="tel" className={inputClass}
          placeholder="+243 ..." {...register('phone')} />
        {errors.phone && (
          <p className="mt-2 text-xs text-red-700">{errors.phone.message}</p>
        )}
      </div>

      <div className="mt-6">
        <label htmlFor="subject" className={labelClass}>Objet *</label>
        <input id="subject" type="text" className={inputClass}
          placeholder="L’objet de votre message" {...register('subject')} />
        {errors.subject && (
          <p className="mt-2 text-xs text-red-700">{errors.subject.message}</p>
        )}
      </div>

      <div className="mt-6">
        <label htmlFor="body" className={labelClass}>Message *</label>
        <textarea id="body" rows={7} className={inputClass}
          placeholder="Écrivez votre message ici…" {...register('body')} />
        {errors.body && (
          <p className="mt-2 text-xs text-red-700">{errors.body.message}</p>
        )}
      </div>

      {status === 'error' && serverError && (
        <div role="alert" className="mt-6 flex items-start gap-3 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {serverError}
        </div>
      )}

      <button
        type="submit"
        disabled={status === 'sending'}
        className="btn btn-solid mt-8"
      >
        {status === 'sending' && <Loader2 className="h-4 w-4 animate-spin" />}
        {status === 'sending' ? 'Envoi en cours…' : 'Envoyer le message'}
      </button>

      <p className="mt-6 text-xs leading-relaxed text-steel">
        Vos données ne servent qu’à traiter votre demande — voir la page
        Confidentialité.
      </p>
    </form>
  );
}
