'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { api } from './api';
import { Alert, goldBtn, inputCls, labelCls } from './auth-shell';

type State = { kind: 'checking' } | { kind: 'invalid'; message: string } | { kind: 'ready'; token: string };

/** Lit le jeton de récupération dans le fragment d'URL (#access_token=…), puis l'EFFACE de la barre d'adresse et de l'historique. */
export function readRecoveryFromHash(hash: string): State {
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  if (p.get('error') || p.get('error_code')) {
    return { kind: 'invalid', message: p.get('error_code') === 'otp_expired' ? 'Ce lien a expiré. Demandez-en un nouveau.' : 'Ce lien est invalide. Demandez-en un nouveau.' };
  }
  const token = p.get('access_token');
  if (token && p.get('type') === 'recovery') return { kind: 'ready', token };
  return { kind: 'invalid', message: 'Lien de réinitialisation absent ou invalide. Demandez-en un nouveau.' };
}

export function ResetForm() {
  const router = useRouter();
  const [state, setState] = useState<State>({ kind: 'checking' });
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const read = () => {
      if (!window.location.hash) return;
      setState(readRecoveryFromHash(window.location.hash));
      window.history.replaceState(null, '', window.location.pathname);
    };
    if (window.location.hash) read();
    else setState(readRecoveryFromHash(''));
    // Lien collé dans un onglet déjà ouvert sur cette page : seul le fragment change, la page ne se recharge pas.
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (state.kind !== 'ready') return;
    if (password !== confirm) return setError('Les deux mots de passe ne correspondent pas.');
    setBusy(true); setError(null);
    const r = await api<never>('POST', '/api/admin/password/reset', { accessToken: state.token, password });
    setBusy(false);
    if (!r.ok) {
      if (r.status === 401) setState({ kind: 'invalid', message: r.error ?? 'Ce lien est invalide ou a expiré.' });
      else setError(r.fields?.password ?? r.error ?? 'Mise à jour impossible.');
      return;
    }
    router.replace('/administration/connexion?mdp=ok');
  }

  if (state.kind === 'checking') return <p className="flex items-center justify-center gap-2 text-sm"><Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> Vérification du lien…</p>;
  if (state.kind === 'invalid') {
    return (
      <div>
        <Alert kind="error">{state.message}</Alert>
        <Link href="/administration/mot-de-passe-oublie" className={goldBtn}>Demander un nouveau lien</Link>
      </div>
    );
  }
  return (
    <form onSubmit={submit} noValidate>
      {error ? <Alert kind="error">{error}</Alert> : null}
      <label htmlFor="rs-pass" className={labelCls}>Nouveau mot de passe</label>
      <div className="relative">
        <input id="rs-pass" type={show ? 'text' : 'password'} autoComplete="new-password" required minLength={12} value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputCls} pr-14`} aria-describedby="rs-help" />
        <button type="button" onClick={() => setShow((v) => !v)} aria-pressed={show} aria-label={show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} className="absolute right-1 top-3 flex h-[2.9rem] w-12 items-center justify-center text-gold hover:text-gold-light">
          {show ? <EyeOff className="h-5 w-5" aria-hidden /> : <Eye className="h-5 w-5" aria-hidden />}
        </button>
      </div>
      <p id="rs-help" className="mt-2 text-xs text-mist/65">12 caractères minimum, avec au moins une lettre et un chiffre.</p>
      <label htmlFor="rs-confirm" className={`${labelCls} mt-5`}>Confirmer le mot de passe</label>
      <input id="rs-confirm" type={show ? 'text' : 'password'} autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} className={inputCls} />
      <button type="submit" disabled={busy} className={`${goldBtn} mt-7`}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
        {busy ? 'Enregistrement…' : 'Enregistrer le nouveau mot de passe'}
      </button>
    </form>
  );
}
