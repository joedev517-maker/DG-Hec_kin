import { describe, it, expect } from 'vitest';
import { can, ROLES, mustStayDraft, statusOnly, permissionsOf } from '@/lib/permissions';
import { describeAudit } from '@/lib/admin-labels';

describe('matrice des rôles', () => {
  it('seul le super administrateur gère l’équipe', () => {
    expect(ROLES.filter((r) => can(r, 'team.manage'))).toEqual(['super_admin']);
  });
  it('journal et messages : super administrateur et administrateur', () => {
    expect(ROLES.filter((r) => can(r, 'audit.read'))).toEqual(['super_admin', 'admin']);
    expect(ROLES.filter((r) => can(r, 'messages.manage'))).toEqual(['super_admin', 'admin']);
  });
  it('publier : super administrateur, administrateur, validateur (jamais l’éditeur)', () => {
    expect(ROLES.filter((r) => can(r, 'content.publish'))).toEqual(['super_admin', 'admin', 'validator']);
  });
  it('supprimer et modifier la biographie : super administrateur et administrateur seulement', () => {
    expect(ROLES.filter((r) => can(r, 'content.delete'))).toEqual(['super_admin', 'admin']);
    expect(ROLES.filter((r) => can(r, 'profile.edit'))).toEqual(['super_admin', 'admin']);
  });
  it('éditeur : brouillons ; validateur : statut seulement ; pas de rôle : rien', () => {
    expect(mustStayDraft('editor')).toBe(true);
    expect(statusOnly('validator')).toBe(true);
    expect(can('validator', 'content.edit')).toBe(false);
    expect(can('editor', 'upload')).toBe(true);
    expect(can(null, 'content.read')).toBe(false);
    expect(permissionsOf('editor')).not.toContain('content.publish');
  });
});

describe('journal : phrases lisibles', () => {
  const base = { id: 1, at: '2026-12-19T10:00:00Z', actor_email: 'a@b.cd', actor_role: 'admin', summary: 'Titre' };
  it('publication / dépublication / suppression', () => {
    expect(describeAudit({ ...base, action: 'update', resource: 'news_items', details: { from_status: 'draft', to_status: 'published' } })).toBe('Publication — Actualité : Titre');
    expect(describeAudit({ ...base, action: 'update', resource: 'news_items', details: { from_status: 'published', to_status: 'draft' } })).toContain('Dépublication');
    expect(describeAudit({ ...base, action: 'delete', resource: 'speeches', details: {} })).toContain('Suppression — Discours');
    expect(describeAudit({ ...base, action: 'login', resource: 'session' })).toBe('Connexion');
  });
});
