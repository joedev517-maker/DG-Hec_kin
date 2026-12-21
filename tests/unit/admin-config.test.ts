import { describe, it, expect } from 'vitest';
import { RESOURCES, getResource, buildSchema, slugify } from '@/lib/admin-config';

const news = getResource('actualites')!;
const ok = { title: 'Rentrée académique', slug: 'rentree-academique', status: 'draft' };

describe('configuration des modules', () => {
  it('chaque module cible une table existante et a un champ titre', () => {
    const tables = ['news_items', 'events', 'speeches', 'achievements', 'gallery_items', 'career_entries', 'publications', 'profiles', 'site_sections', 'quotes'];
    expect(RESOURCES.map((r) => r.table).sort()).toEqual([...tables].sort());
    for (const r of RESOURCES) expect(r.fields.some((f) => f.name === r.titleField), r.key).toBe(true);
  });
  it('slugify retire accents, ponctuation et espaces', () => {
    expect(slugify("  Cérémonie d'ouverture — 2026 !  ")).toBe('ceremonie-d-ouverture-2026');
  });
});

describe('schéma serveur', () => {
  it('accepte un contenu minimal valide', () => {
    expect(buildSchema(news).safeParse(ok).success).toBe(true);
  });
  it('champs obligatoires manquants → erreur par champ', () => {
    const r = buildSchema(news).safeParse({ status: 'draft' });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues.map((i) => i.path[0])).toEqual(expect.arrayContaining(['title', 'slug']));
  });
  it('transforme les champs vides en null', () => {
    const r = buildSchema(news).parse({ ...ok, summary: '', category: '  ' });
    expect(r.summary).toBeNull();
    expect(r.category).toBeNull();
  });
  it('supprime les clés non prévues (id, created_at, rôle forgé)', () => {
    const r = buildSchema(news).parse({ ...ok, id: 'x', created_at: '2000-01-01', is_admin: true });
    expect(r).not.toHaveProperty('id');
    expect(r).not.toHaveProperty('created_at');
    expect(r).not.toHaveProperty('is_admin');
  });
  it.each([['slug avec majuscules', { slug: 'Mon Slug' }], ['statut inconnu', { status: 'public' }], ['titre trop long', { title: 'x'.repeat(301) }]])('refuse : %s', (_l, patch) => {
    expect(buildSchema(news).safeParse({ ...ok, ...patch }).success).toBe(false);
  });
  it('refuse les liens dangereux pour les images', () => {
    for (const bad of ['javascript:alert(1)', 'http://x.cd/a.png', '//evil.com/a.png', 'data:image/png;base64,AAA']) {
      expect(buildSchema(news).safeParse({ ...ok, image_url: bad, image_alt: 'x' }).success, bad).toBe(false);
    }
    expect(buildSchema(news).safeParse({ ...ok, image_url: 'https://x.supabase.co/storage/v1/object/public/content/a.png', image_alt: 'Photo' }).success).toBe(true);
  });
  it('une image exige son texte alternatif (accessibilité)', () => {
    const r = buildSchema(news).safeParse({ ...ok, image_url: 'https://x.cd/a.png', image_alt: '' });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].path[0]).toBe('image_alt');
  });
  it('convertit une date locale en ISO UTC', () => {
    const r = buildSchema(news).parse({ ...ok, published_at: '2026-12-01T10:00:00Z' });
    expect(r.published_at).toBe('2026-12-01T10:00:00.000Z');
    expect(buildSchema(news).safeParse({ ...ok, published_at: 'demain' }).success).toBe(false);
  });
  it('nombres : accepte une chaîne numérique, refuse hors bornes', () => {
    const career = getResource('parcours')!;
    const base = { kind: 'academique', title: 'Licence', status: 'draft' };
    expect(buildSchema(career).parse({ ...base, start_year: '1998' }).start_year).toBe(1998);
    expect(buildSchema(career).safeParse({ ...base, start_year: '1800' }).success).toBe(false);
    expect(buildSchema(career).safeParse({ ...base, start_year: 'abc' }).success).toBe(false);
    expect(buildSchema(career).safeParse({ ...base, kind: 'autre' }).success).toBe(false);
  });
  it('agenda : la fin ne peut précéder le début', () => {
    const ev = getResource('agenda')!;
    const b = { title: 'Conseil', slug: 'conseil', status: 'draft', starts_at: '2026-12-10T10:00:00Z' };
    expect(buildSchema(ev).safeParse({ ...b, ends_at: '2026-12-10T09:00:00Z' }).success).toBe(false);
    expect(buildSchema(ev).safeParse({ ...b, ends_at: '2026-12-10T12:00:00Z' }).success).toBe(true);
  });
  it('galerie : image et description obligatoires', () => {
    expect(buildSchema(getResource('galerie')!).safeParse({ title: 'Photo', status: 'draft' }).success).toBe(false);
  });
  it('modification partielle : seuls les champs fournis sont validés', () => {
    expect(buildSchema(news, true).safeParse({ status: 'published' }).success).toBe(true);
    expect(buildSchema(news, true).safeParse({ status: 'nimportequoi' }).success).toBe(false);
  });
  it('le profil n’a pas de statut', () => {
    const p = getResource('profil')!;
    expect(p.hasStatus).toBe(false);
    expect(p.singleton).toBe(true);
  });
});
