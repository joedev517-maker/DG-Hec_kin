import type { Metadata } from 'next';
import Link from 'next/link';
import { AdminApp } from '@/components/admin/admin-app';
import { AuthShell } from '@/components/admin/auth-shell';
import { LogoutButton } from '@/components/admin/logout-button';
import { requireAdmin } from '@/lib/admin-server';

export const metadata: Metadata = {
  title: 'Administration',
  robots: { index: false, follow: false, nocache: true },
};
export const dynamic = 'force-dynamic';

export default async function AdministrationPage() {
  const state = await requireAdmin();
  if (state.kind === 'ok') return <AdminApp session={state.session} />;
  if (state.kind === 'forbidden') {
    return (
      <AuthShell title="Accès non autorisé" lead={`Le compte ${state.email ?? ''} n’a aucun rôle d’administration sur ce site. Contactez un super administrateur.`}>
        <LogoutButton />
      </AuthShell>
    );
  }
  return (
    <AuthShell title="Administration indisponible" lead="L’authentification n’est pas configurée sur ce serveur (variables Supabase absentes).">
      <Link href="/" className="block text-center text-gold underline">Retour au site</Link>
    </AuthShell>
  );
}
