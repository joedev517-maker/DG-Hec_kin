import { describe, it, expect } from 'vitest';
import { parseRich, parseInline, splitSections, richToPlain } from '@/lib/rich-text';

describe('balisage éditorial', () => {
  it('reconnaît intertitres, citations, légendes, listes et paragraphes', () => {
    const b = parseRich('## Titre\n\nUn paragraphe\nsur deux lignes.\n\n> Une phrase | Ouvrage, p. 3\n\n:: Légende\n\n- un\n- deux');
    expect(b.map((x) => x.type)).toEqual(['h2', 'p', 'quote', 'caption', 'list']);
    expect(b[1]).toEqual({ type: 'p', text: 'Un paragraphe sur deux lignes.' });
    expect(b[2]).toEqual({ type: 'quote', text: 'Une phrase', cite: 'Ouvrage, p. 3' });
  });
  it('découpe le gras et l’italique sans interpréter de HTML', () => {
    expect(parseInline('a **b** *c* <script>')).toEqual([{ text: 'a ' }, { text: 'b', bold: true }, { text: ' ' }, { text: 'c', italic: true }, { text: ' <script>' }]);
  });
  it('sépare introduction, sections et notes finales', () => {
    const { intro, sections, outro } = splitSections(parseRich('Intro\n\n## A\n\nTexte A\n\n## B\n\nTexte B\n\n:: Note'));
    expect(intro).toHaveLength(1);
    expect(sections.map((s) => s.title)).toEqual(['A', 'B']);
    expect(outro).toEqual([{ type: 'caption', text: 'Note' }]);
  });
  it('produit un texte brut pour le référencement', () => {
    expect(richToPlain('## T\n\nUn **mot**.')).toBe('T Un mot.');
  });
});
