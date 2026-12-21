'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { api } from './api';
import { Alert, goldBtn, inputCls, labelCls } from './auth-shell';

export function LoginForm({ notice, noticeKind = 'info' }: { notice?: string; noticeKind?: 'info' | 'success' }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const r = await api('POST', '/api/admin/session', { email, password });
    if (!r.ok) {
      setBusy(false);
      setError(
        r.status === 429 ? (r.error ?? 'Trop de tentatives. Réessayez dans quelques minutes.')
        : r.status === 0 ? 'Connexion impossible. Vérifiez votre réseau.'
        : r.status === 503 ? 'Le service d’authentification n’est pas disponible pour le moment.'
        : (r.error ?? 'Connexion impossible.'),
      );
      return;
    }
    setPassword('');
    router.replace('/administration');
    router.refresh();
  }

  return (
    <form onSubmit={submit} noValidate aria-label="Connexion à l’administration">
      {notice ? <Alert kind={noticeKind}>{notice}</Alert> : null}
      {error ? <Alert kind="error">{error}</Alert> : null}

      <label htmlFor="adm-email" className={labelCls}>Adresse e-mail</label>
      <input id="adm-email" name="email" type="email" inputMode="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />

      <label htmlFor="adm-pass" className={`${labelCls} mt-5`}>Mot de passe</label>
      <div className="relative">
        <input id="adm-pass" name="password" type={show ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputCls} pr-14`} />
        <button type="button" onClick={() => setShow((v) => !v)} aria-pressed={show} aria-label={show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          className="absolute right-1 top-3 flex h-[2.9rem] w-12 items-center justify-center text-gold hover:text-gold-light focus:outline-none focus-visible:ring-2 focus-visible:ring-gold">
          {show ? <EyeOff className="h-5 w-5" aria-hidden /> : <Eye className="h-5 w-5" aria-hidden />}
        </button>
      </div>

      <button type="submit" disabled={busy} className={`${goldBtn} mt-7`}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
        {busy ? 'Connexion…' : 'Se connecter'}
      </button>
      <p className="mt-5 text-center text-sm">
        <Link href="/administration/mot-de-passe-oublie" className="text-gold underline-offset-4 hover:text-gold-light hover:underline">Mot de passe oublié ?</Link>
      </p>
      <p className="mt-5 border-t border-white/10 pt-4 text-center text-xs text-mist/60">Accès réservé au personnel autorisé. Aucune inscription n’est possible : les comptes sont créés sur invitation.</p>
    </form>
  );
}
