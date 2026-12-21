import type { Metadata } from 'next';
import { AuthShell } from '@/components/admin/auth-shell';
import { ResetForm } from '@/components/admin/reset-form';

export const metadata: Metadata = {
  title: 'Nouveau mot de passe — Administration',
  robots: { index: false, follow: false, nocache: true },
  referrer: 'no-referrer',
};

export default function ReinitialiserPage() {
  return (
    <AuthShell title="Nouveau mot de passe" lead="Choisissez un mot de passe robuste, que vous n’utilisez nulle part ailleurs.">
      <ResetForm />
    </AuthShell>
  );
}
