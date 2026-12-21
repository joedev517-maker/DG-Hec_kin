import { RESOURCES, STATUS_LABEL } from './admin-config';

export const TABLE_LABEL: Record<string, string> = {
  news_items: 'Actualité', achievements: 'Réalisation', events: 'Événement', speeches: 'Discours', gallery_items: 'Photographie',
  career_entries: 'Étape de parcours', publications: 'Publication', profiles: 'Biographie', messages: 'Message', admins: 'Équipe', session: 'Session',
};

export type AuditRow = {
  id: number; at: string; actor_email: string | null; actor_role: string | null; action: string; resource: string | null;
  record_id?: string | null; summary: string | null; details?: { from_status?: string; to_status?: string; from_role?: string; to_role?: string } | null;
};

/** Phrase lisible pour une ligne du journal (ex. « Publication — Actualité : Titre »). */
export function describeAudit(r: AuditRow): string {
  const what = TABLE_LABEL[r.resource ?? ''] ?? r.resource ?? '';
  const d = r.details ?? {};
  let verb: string;
  switch (r.action) {
    case 'login': return 'Connexion';
    case 'logout': return 'Déconnexion';
    case 'password_changed': return 'Mot de passe modifié';
    case 'insert': verb = r.resource === 'admins' ? 'Accès accordé' : 'Création'; break;
    case 'delete': verb = r.resource === 'admins' ? 'Accès retiré' : 'Suppression'; break;
    case 'update':
      if (r.resource === 'admins') verb = 'Rôle modifié';
      else if (d.to_status && d.from_status !== d.to_status) verb = d.to_status === 'published' ? 'Publication' : d.to_status === 'archived' ? 'Archivage' : d.from_status === 'published' ? 'Dépublication' : `Statut : ${STATUS_LABEL[d.to_status] ?? d.to_status}`;
      else verb = r.resource === 'messages' ? 'Message traité' : 'Modification';
      break;
    default: verb = r.action;
  }
  return `${verb} — ${what}${r.summary ? ` : ${r.summary}` : ''}`;
}

export const MODULE_LABEL: Record<string, string> = Object.fromEntries(RESOURCES.map((r) => [r.key, r.label]));
