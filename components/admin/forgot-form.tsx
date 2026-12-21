'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { api } from './api';
import { Alert, goldBtn, inputCls, labelCls } from './auth-shell';

export function ForgotForm() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const r = await api<never>('POST', '/api/admin/password/forgot', { email });
    setBusy(false);
    if (!r.ok) return setError(r.status === 0 ? 'Connexion impossible. Vérifiez votre réseau.' : (r.error ?? 'Demande impossible.'));
    setDone('Si cette adresse correspond à un compte autorisé, un e-mail de réinitialisation vient d’être envoyé. Pensez à vérifier vos courriers indésirables.');
  }

  if (done) {
    return (
      <div>
        <Alert kind="success">{done}</Alert>
        <Link href="/administration/connexion" className={`${goldBtn}`}>Retour à la connexion</Link>
      </div>
    );
  }
  return (
    <form onSubmit={submit} noValidate>
      {error ? <Alert kind="error">{error}</Alert> : null}
      <label htmlFor="fg-email" className={labelCls}>Adresse e-mail du compte</label>
      <input id="fg-email" type="email" inputMode="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
      <button type="submit" disabled={busy || !email} className={`${goldBtn} mt-7`}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
        {busy ? 'Envoi…' : 'Envoyer le lien de réinitialisation'}
      </button>
      <p className="mt-5 text-center text-sm"><Link href="/administration/connexion" className="text-gold underline-offset-4 hover:underline">Retour à la connexion</Link></p>
    </form>
  );
}
