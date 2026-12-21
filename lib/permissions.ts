/**
 * Rôles et permissions de l'administration — SOURCE UNIQUE, partagée par le serveur (routes API, pages protégées)
 * et le navigateur (affichage des boutons). Le navigateur n'est jamais l'autorité : le serveur ET les politiques
 * PostgreSQL (migration V17) appliquent les mêmes règles.
 */
export const ROLES = ['super_admin', 'admin', 'editor', 'validator'] as const;
export type AdminRole = (typeof ROLES)[number];

export const ROLE_LABEL: Record<AdminRole, string> = {
  super_admin: 'Super administrateur',
  admin: 'Administrateur',
  editor: 'Éditeur',
  validator: 'Validateur',
};

export const ROLE_DESCRIPTION: Record<AdminRole, string> = {
  super_admin: 'Tout : contenus, biographie, messages, journal et gestion de l’équipe.',
  admin: 'Crée, modifie, publie et supprime les contenus ; gère la biographie et les messages ; consulte le journal.',
  editor: 'Prépare des brouillons (création, modification, téléversement). Ne publie pas, ne supprime pas.',
  validator: 'Relit les brouillons, les publie ou les dépublie. Ne modifie pas le contenu.',
};

export type Action =
  | 'content.read' // voir tous les contenus, brouillons compris
  | 'content.create' // créer (brouillon seulement pour l'éditeur)
  | 'content.edit' // modifier les champs
  | 'content.publish' // changer le statut (publier, dépublier, archiver)
  | 'content.delete'
  | 'upload'
  | 'profile.edit'
  | 'messages.manage'
  | 'audit.read'
  | 'team.manage';

const MATRIX: Record<AdminRole, Action[]> = {
  super_admin: ['content.read', 'content.create', 'content.edit', 'content.publish', 'content.delete', 'upload', 'profile.edit', 'messages.manage', 'audit.read', 'team.manage'],
  admin: ['content.read', 'content.create', 'content.edit', 'content.publish', 'content.delete', 'upload', 'profile.edit', 'messages.manage', 'audit.read'],
  editor: ['content.read', 'content.create', 'content.edit', 'upload'],
  validator: ['content.read', 'content.publish'],
};

export const isRole = (v: unknown): v is AdminRole => typeof v === 'string' && (ROLES as readonly string[]).includes(v);
export const can = (role: AdminRole | null | undefined, action: Action): boolean => !!role && MATRIX[role].includes(action);
export const permissionsOf = (role: AdminRole): Action[] => [...MATRIX[role]];

/** L'éditeur ne peut manipuler que des brouillons ; les autres rôles autorisés à modifier n'ont pas cette limite. */
export const mustStayDraft = (role: AdminRole) => role === 'editor';
/** Le validateur ne peut modifier QUE le statut. */
export const statusOnly = (role: AdminRole) => role === 'validator';
