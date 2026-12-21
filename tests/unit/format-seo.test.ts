import { describe, it, expect } from 'vitest';
import { safeUrl, paragraphs, formatDate } from '@/lib/format';
import { jsonLd, pageMetadata, breadcrumbLd, SITE_URL } from '@/lib/seo';
import { SLUG_RE } from '@/lib/content';

describe('format', () => {
  it('safeUrl n’accepte que https:// ou chemins relatifs', () => {
    expect(safeUrl('https://exemple.cd/doc.pdf')).toBe('https://exemple.cd/doc.pdf');
    expect(safeUrl('/files/a.pdf')).toBe('/files/a.pdf');
    for (const bad of ['javascript:alert(1)', 'http://x.cd', '//evil.com/x', 'data:text/html,x', '', null, undefined]) {
      expect(safeUrl(bad as never)).toBeNull();
    }
  });
  it('paragraphs découpe sans produire de HTML', () => {
    expect(paragraphs('Un\n\nDeux\n\n\n<b>Trois</b>')).toEqual(['Un', 'Deux', '<b>Trois</b>']);
    expect(paragraphs(null)).toEqual([]);
  });
  it('formatDate gère les valeurs invalides', () => {
    expect(formatDate('pas une date')).toBeNull();
    expect(formatDate(null)).toBeNull();
    expect(formatDate('2026-01-15T10:00:00Z')).toMatch(/2026/);
  });
});

describe('seo', () => {
  it('jsonLd échappe « < » (pas de fermeture de balise script)', () => {
    expect(jsonLd({ x: '</script><script>alert(1)' })).not.toContain('</script>');
  });
  it('pageMetadata fournit canonical, Open Graph et Twitter', () => {
    const m = pageMetadata({ title: 'T', description: 'D', path: '/vision' });
    expect(m.alternates?.canonical).toBe('/vision');
    expect((m.openGraph as { url: string }).url).toBe(`${SITE_URL}/vision`);
    expect((m.twitter as { card: string }).card).toBe('summary_large_image');
  });
  it('noindex est appliqué sur demande', () => {
    expect(pageMetadata({ title: 'T', description: 'D', path: '/x', noindex: true }).robots).toEqual({ index: false, follow: false });
  });
  it('breadcrumbLd numérote les éléments', () => {
    const b = breadcrumbLd([{ name: 'Accueil', path: '/' }, { name: 'Vision', path: '/vision' }]);
    expect(b.itemListElement[1].position).toBe(2);
  });
  it('SLUG_RE rejette les slugs dangereux', () => {
    expect(SLUG_RE.test('allocution-2026')).toBe(true);
    for (const bad of ['../etc/passwd', 'A B', "x'; drop table", 'a--b', '-a', '']) expect(SLUG_RE.test(bad)).toBe(false);
  });
});
