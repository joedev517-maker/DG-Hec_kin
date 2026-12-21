import { describe, it, expect } from 'vitest';
import { DEFAULT_SECTIONS, SECTION_KEYS } from '@/lib/editorial';
import { BOOKS, TIMELINE } from '@/lib/biography';
import { parseRich } from '@/lib/rich-text';
import { getResource, buildSchema } from '@/lib/admin-config';

const all = SECTION_KEYS.map((k) => DEFAULT_SECTIONS[k]);
const text = all.map((s) => `${s.title} ${s.lead ?? ''} ${s.body}`).join('\n');

describe('fiabilité des textes de référence (V18)', () => {
  it('chaque chapitre est développé (plusieurs paragraphes)', () => {
    for (const s of all) expect(parseRich(s.body).filter((b) => b.type === 'p').length, s.key).toBeGreaterThanOrEqual(2);
  });
  it('contient les faits communiqués', () => {
    for (const f of ['14 décembre 1959', 'Lubao', 'Saint-Anselme', 'Edinson Sebigunda', 'décembre 2025', 'février 2026', 'février 2024', 'MINESURSI']) expect(text.toLowerCase()).toContain(f.toLowerCase());
  });
  it('n’invente aucune citation attribuée : aucun bloc citation dans les textes de référence', () => {
    for (const s of all) expect(parseRich(s.body).some((b) => b.type === 'quote'), s.key).toBe(false);
  });
  it('présente la vision comme orientations, pas comme réalisations', () => {
    expect(DEFAULT_SECTIONS.vision.body).toMatch(/ne présentent pas des réalisations accomplies/);
    expect(DEFAULT_SECTIONS.hec.body).toMatch(/ne constituent pas un bilan/);
  });
  it('les chapitres à confirmer listent leurs points à valider', () => {
    for (const k of ['formation', 'parcours', 'hec'] as const) expect(DEFAULT_SECTIONS[k].needsValidation.length, k).toBeGreaterThan(0);
  });
  it('les ISBN sont ceux des documents fournis ; aucun prix ni nombre de pages inventé', () => {
    expect(BOOKS.map((b) => b.isbn)).toEqual(['2-296-00285-4', '978-2-336-00929-2']);
    expect(JSON.stringify(BOOKS)).not.toMatch(/€|\d+\s*(pages|euros)/i);
  });
  it('la chronologie signale les dates à confirmer', () => {
    expect(TIMELINE.filter((t) => !t.period).every((t) => t.toConfirm)).toBe(true);
    expect(TIMELINE.some((t) => t.period === '2005 – 2006' && /Zoo/.test(t.organization ?? ''))).toBe(true);
  });
});

describe('administration V18', () => {
  it('une citation ne peut pas être publiée sans vérification', () => {
    const q = getResource('citations')!;
    const base = { title: 'x', source_title: 'Ouvrage', status: 'published' };
    expect(buildSchema(q).safeParse({ ...base, verified: false }).success).toBe(false);
    expect(buildSchema(q).safeParse({ ...base, verified: true }).success).toBe(true);
    expect(buildSchema(q, true).safeParse({ status: 'published' }).success).toBe(true);
  });
  it('un chapitre doit viser une rubrique connue', () => {
    const c = getResource('chapitres')!;
    expect(buildSchema(c).safeParse({ section_key: 'portrait', title: 'T', status: 'draft' }).success).toBe(true);
    expect(buildSchema(c).safeParse({ section_key: 'autre', title: 'T', status: 'draft' }).success).toBe(false);
  });
  it('la case « à valider » est enregistrée comme booléen', () => {
    const r = getResource('parcours')!;
    const p = buildSchema(r).safeParse({ kind: 'public', title: 'T', needs_validation: 'true', status: 'draft' });
    expect(p.success && (p.data as { needs_validation: boolean }).needs_validation).toBe(true);
  });
});
