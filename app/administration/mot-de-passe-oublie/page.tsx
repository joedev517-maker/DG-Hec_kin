import type { Metadata } from 'next';
import { AuthShell } from '@/components/admin/auth-shell';
import { ForgotForm } from '@/components/admin/forgot-form';

export const metadata: Metadata = { title: 'Mot de passe oublié — Administration', robots: { index: false, follow: false, nocache: true } };

export default function MotDePasseOubliePage() {
  return (
    <AuthShell title="Mot de passe oublié" lead="Indiquez l’adresse e-mail de votre compte : vous recevrez un lien pour choisir un nouveau mot de passe.">
      <ForgotForm />
    </AuthShell>
  );
}
