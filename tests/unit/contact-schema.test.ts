import { describe, it, expect } from 'vitest';
import { contactSchema, contactPayloadSchema } from '@/lib/contact';

const valid = { name: 'Jean Mukendi', email: 'jean@example.cd', phone: '+243 81 234 5678', subject: 'Demande de rendez-vous', body: 'Bonjour, je souhaite solliciter un entretien.' };

describe('contactSchema', () => {
  it('accepte un message valide', () => {
    expect(contactSchema.safeParse(valid).success).toBe(true);
  });
  it('rend le téléphone facultatif', () => {
    expect(contactSchema.safeParse({ ...valid, phone: '' }).success).toBe(true);
    const { phone: _p, ...noPhone } = valid;
    expect(contactSchema.safeParse(noPhone).success).toBe(true);
  });
  it.each([
    ['nom trop court', { name: 'J' }],
    ['e-mail invalide', { email: 'pas-un-mail' }],
    ['objet trop court', { subject: 'ab' }],
    ['message trop court', { body: 'trop court' }],
    ['message trop long', { body: 'x'.repeat(5001) }],
    ['téléphone avec lettres', { phone: '06abc<script>' }],
    ['nom trop long', { name: 'a'.repeat(121) }],
  ])('refuse : %s', (_label, patch) => {
    expect(contactSchema.safeParse({ ...valid, ...patch }).success).toBe(false);
  });
  it('supprime les espaces autour des valeurs', () => {
    const r = contactSchema.parse({ ...valid, name: '  Jean Mukendi  ' });
    expect(r.name).toBe('Jean Mukendi');
  });
});

describe('contactPayloadSchema', () => {
  it('exige un horodatage et fixe un honeypot vide par défaut', () => {
    expect(contactPayloadSchema.safeParse(valid).success).toBe(false);
    const r = contactPayloadSchema.parse({ ...valid, startedAt: Date.now() });
    expect(r.website).toBe('');
  });
});
