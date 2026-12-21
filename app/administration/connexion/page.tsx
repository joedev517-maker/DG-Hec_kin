import type { Metadata } from 'next';
import { AuthShell } from '@/components/admin/auth-shell';
import { LoginForm } from '@/components/admin/login-form';
import { redirectIfSignedIn } from '@/lib/admin-server';

export const metadata: Metadata = { title: 'Connexion — Administration', robots: { index: false, follow: false, nocache: true } };
export const dynamic = 'force-dynamic';

const NOTICES: Record<string, { text: string; kind: 'info' | 'success' }> = {
  expiree: { text: 'Votre session a expiré. Veuillez vous reconnecter.', kind: 'info' },
  deconnexion: { text: 'Vous êtes déconnecté. À bientôt.', kind: 'success' },
};

export default async function ConnexionPage({ searchParams }: { searchParams: Promise<{ raison?: string; mdp?: string }> }) {
  const { unconfigured } = await redirectIfSignedIn();
  const sp = await searchParams;
  const notice = sp.mdp === 'ok' ? { text: 'Mot de passe mis à jour. Vous pouvez vous connecter.', kind: 'success' as const } : NOTICES[sp.raison ?? ''];
  return (
    <AuthShell title="Espace d’administration" lead="Connectez-vous pour gérer le contenu du site.">
      {unconfigured ? (
        <p role="alert" className="mb-5 border-l-4 border-red-500 bg-red-950/60 px-4 py-3 text-sm text-red-100">
          L’authentification n’est pas configurée sur ce serveur (variables Supabase absentes).
        </p>
      ) : null}
      <LoginForm notice={notice?.text} noticeKind={notice?.kind} />
    </AuthShell>
  );
}
