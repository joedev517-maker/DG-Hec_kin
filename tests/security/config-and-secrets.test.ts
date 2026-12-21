// @vitest-environment node
import { describe, it, expect, vi } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '../..');
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    if (['node_modules', '.next', '.git', 'tests', 'e2e'].includes(f)) return [];
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
const src = ['app', 'components', 'lib', 'hooks'].flatMap((d) => walk(path.join(root, d))).filter((f) => /\.(ts|tsx)$/.test(f));

describe('en-têtes HTTP', async () => {
  vi.stubEnv('NODE_ENV', 'production'); // la CSP de production est celle qu'on valide
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const cfg = require(path.join(root, 'next.config.js'));
  vi.unstubAllEnvs();
  const all = (await cfg.headers()) as { source: string; headers: { key: string; value: string }[] }[];
  const headers = all.find((h) => h.source === '/:path*')!.headers;
  const get = (k: string) => headers.find((h) => h.key === k)?.value ?? '';

  it('CSP interdit l’intégration en iframe, les objets et les bases externes', () => {
    const csp = get('Content-Security-Policy');
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).not.toContain("'unsafe-eval'");
  });
  it('autres en-têtes de sécurité présents', () => {
    expect(get('X-Content-Type-Options')).toBe('nosniff');
    expect(get('Strict-Transport-Security')).toContain('max-age=');
    expect(get('Referrer-Policy')).toBeTruthy();
  });
  it('l’espace d’administration n’est ni indexé ni mis en cache', () => {
    const adm = all.find((h) => h.source === '/administration/:path*')!.headers;
    expect(adm.find((h) => h.key === 'X-Robots-Tag')?.value).toContain('noindex');
    expect(adm.find((h) => h.key === 'Cache-Control')?.value).toBe('no-store');
    expect(all.find((h) => h.source === '/api/admin/:path*')!.headers[0].value).toBe('no-store');
  });
  it('l’optimisation d’images n’est plus désactivée', () => {
    expect(cfg.images.unoptimized).toBeUndefined();
  });
});

describe('secrets', () => {
  it('aucune clé service_role ni secret codé en dur dans le code source', () => {
    for (const f of src) {
      const c = readFileSync(f, 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n'); // hors commentaires
      expect(c, f).not.toMatch(/service_role/i);
      expect(c, f).not.toMatch(/eyJ[A-Za-z0-9_-]{20,}\./); // JWT
      expect(c, f).not.toMatch(/re_[A-Za-z0-9]{20,}/); // clé Resend
    }
  });
  it('aucun composant client n’importe le client Supabase', () => {
    for (const f of src) {
      const c = readFileSync(f, 'utf8');
      if (/^['"]use client['"]/m.test(c.slice(0, 40))) expect(c, f).not.toMatch(/from ['"]@\/lib\/supabase['"]/);
    }
  });
  it('dangerouslySetInnerHTML réservé au JSON-LD sérialisé par jsonLd()', () => {
    // components/ui/chart.tsx (shadcn, inutilisé) injecte uniquement du CSS généré depuis sa configuration.
    for (const f of src.filter((x) => !x.includes('components/ui/'))) {
      const c = readFileSync(f, 'utf8');
      if (c.includes('dangerouslySetInnerHTML')) expect(c, f).toContain('jsonLd(');
    }
  });
});

describe('migrations', () => {
  it('les migrations d’origine sont présentes et le retour arrière est documenté', () => {
    const files = readdirSync(path.join(root, 'supabase/migrations'));
    // V16 : 6 migrations ; V17 et V18 en ajoutent chacune UNE (additives). Aucune ancienne migration ne doit disparaître.
    expect(files).toHaveLength(8);
    expect(files.some((f) => f.startsWith('20261221'))).toBe(true);
    expect(files.some((f) => f.startsWith('20261219'))).toBe(true);
    expect(files.some((f) => f.startsWith('20261220'))).toBe(true);
    expect(files.some((f) => f.startsWith('20261216215011'))).toBe(true);
    expect(readdirSync(path.join(root, 'supabase/rollbacks')).length).toBeGreaterThan(0);
  });
});

describe('administration', () => {
  it('toutes les routes /api/admin passent par adminRoute (authentification + Origin)', () => {
    const files = ['app/api/admin/[resource]/route.ts', 'app/api/admin/[resource]/[id]/route.ts', 'app/api/admin/upload/route.ts', 'app/api/admin/overview/route.ts', 'app/api/admin/audit/route.ts', 'app/api/admin/team/route.ts', 'app/api/admin/team/[id]/route.ts'];
    for (const f of files) {
      const c = readFileSync(path.join(root, f), 'utf8');
      const handlers = c.match(/export async function (GET|POST|PATCH|DELETE)/g) ?? [];
      expect(handlers.length, f).toBeGreaterThan(0);
      expect((c.match(/adminRoute\(/g) ?? []).length, f).toBe(handlers.length);
    }
  });
  it('l’administration n’est pas dans le sitemap et reste interdite aux robots', () => {
    expect(readFileSync(path.join(root, 'app/sitemap.ts'), 'utf8')).not.toContain('administration');
    expect(readFileSync(path.join(root, 'app/robots.ts'), 'utf8')).toContain('/administration');
  });
  it('aucun composant client n’importe la clé ni le client Supabase', () => {
    const c = walk(path.join(root, 'components/admin')).map((f) => readFileSync(f, 'utf8')).join('\n');
    expect(c).not.toMatch(/supabase-js|NEXT_PUBLIC_SUPABASE|ANON_KEY/);
  });
});


describe('V17 : accès et protections', () => {
  it('aucun fichier route.ts n’exporte autre chose que des handlers Next.js (sinon le build de production échoue)', () => {
    const ok = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS', 'runtime', 'dynamic', 'revalidate', 'dynamicParams', 'fetchCache', 'preferredRegion', 'maxDuration']);
    for (const f of src.filter((x) => x.endsWith('route.ts'))) {
      const names = [...readFileSync(f, 'utf8').matchAll(/^export (?:async )?(?:function|const) (\w+)/gm)].map((m) => m[1]!);
      for (const n of names) expect(ok.has(n), `${f} exporte « ${n} »`).toBe(true);
    }
  });
  const read = (f: string) => readFileSync(path.join(root, f), 'utf8');
  it('le footer public contient un lien « Espace administration » vers /administration/connexion', () => {
    expect(read('components/site-footer.tsx')).toContain('/administration/connexion');
    expect(read('lib/i18n.tsx')).toContain("adminSpace: 'Espace administration'");
  });
  it('la page d’administration est protégée côté serveur (requireAdmin), pas seulement dans le navigateur', () => {
    expect(read('app/administration/page.tsx')).toContain('requireAdmin');
    expect(read('lib/admin-server.ts')).toContain("redirect('/administration/connexion')");
  });
  it('aucun mot de passe ni compte administrateur codé en dur dans le code ou les migrations', () => {
    for (const f of [...src, ...readdirSync(path.join(root, 'supabase/migrations')).map((m) => 'supabase/migrations/' + m)]) {
      const c = f.startsWith('supabase') ? read(f) : readFileSync(f, 'utf8');
      expect(c, f).not.toMatch(/crypt\(|encrypted_password|insert into auth\.users/i);
    }
  });
  it('le journal d’audit n’est écrit que par des déclencheurs (aucun droit d’écriture accordé)', () => {
    const m = read('supabase/migrations/20261220000000_v17_roles_audit_media.sql');
    expect(m).toMatch(/revoke all on public\.admin_audit_log from anon, authenticated/);
    expect(m).not.toMatch(/grant (insert|update|delete)[^;]*admin_audit_log/i);
  });
  it('la redirection après renouvellement n’accepte que /administration (pas de redirection ouverte)', async () => {
    const { safeNext } = await import('@/lib/admin-redirect');
    expect(safeNext('/administration/connexion')).toBe('/administration/connexion');
    for (const bad of ['https://evil.example', '//evil.example', '/\\evil', '/administration/../x//y', '/autre', null]) expect(safeNext(bad as string | null)).toBe('/administration');
  });
});
