// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '../..');
const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = path.join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = ['app', 'components'].flatMap((d) => walk(path.join(root, d))).filter((f) => /\.(tsx|ts|css)$/.test(f));

describe('identité visuelle Bleu, blanc, jaune & noir', () => {
  it('aucune ancienne couleur (rouge #C8423B, jaune #F5E14B, bleu #21418A/#3b82c4/#d9e8f5) ne subsiste', () => {
    for (const f of files) {
      const c = readFileSync(f, 'utf8');
      expect(c, f).not.toMatch(/#C8423B|#F5E14B|#21418A|#0F1B3D|#3b82c4|#d9e8f5|#24679c|#16254f/i);
    }
  });
  it('le logo est le médaillon du DG (recadrage du portrait officiel) et non un emblème inventé', () => {
    const logo = readFileSync(path.join(root, 'components/logo.tsx'), 'utf8');
    expect(logo).toContain('/images/dg/logo-dg.webp');
    expect(logo).not.toContain('<circle');
  });
  it('les jetons de la palette officielle sont définis', () => {
    const css = readFileSync(path.join(root, 'app/globals.css'), 'utf8');
    for (const hex of ['#0B2A5B', '#0057B8', '#F5C518', '#FFFFFF', '#080808', '#F3F5F8']) expect(css).toContain(hex);
    for (const f of files) expect(readFileSync(f, 'utf8'), f).not.toMatch(/#F2C300|#EAE6DE|#8A6D00|#4A453D|#FFD84D|champagne/i);
  });
});
