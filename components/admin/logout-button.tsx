'use client';

import { useState } from 'react';
import { Loader2, LogOut } from 'lucide-react';
import { api } from './api';
import { goldBtn } from './auth-shell';

/** Déconnexion pour la page « accès non autorisé » : ferme réellement la session côté serveur. */
export function LogoutButton() {
  const [busy, setBusy] = useState(false);
  return (
    <button type="button" disabled={busy} className={goldBtn} onClick={async () => {
      setBusy(true);
      await api('DELETE', '/api/admin/session');
      window.location.assign('/administration/connexion?raison=deconnexion');
    }}>
      {busy ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <LogOut className="h-4 w-4" aria-hidden />} Déconnexion
    </button>
  );
}
