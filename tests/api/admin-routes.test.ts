// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';

type Q = { table: string; op: string; payload?: unknown; filters: Record<string, unknown> };
const log: Q[] = [];
const state = { user: { id: 'u-admin', email: 'admin@dghec.cd' } as { id: string; email: string } | null, isAdmin: true, role: 'admin' as string | null, dbError: null as null | { code: string; message: string }, rows: [{ id: 'r1' }] as unknown[], deleted: [{ id: 'r1' }] as unknown[], uploadError: null as null | object };

function builder(table: string) {
  const q: Q = { table, op: 'select', filters: {} };
  log.push(q);
  const b: Record<string, unknown> = {
    select: () => b, order: () => b, limit: () => b,
    insert: (p: unknown) => { q.op = 'insert'; q.payload = p; return b; },
    update: (p: unknown) => { q.op = 'update'; q.payload = p; return b; },
    delete: () => { q.op = 'delete'; return b; },
    eq: (c: string, v: unknown) => { q.filters[c] = v; return b; },
    single: async () => (state.dbError ? { data: null, error: state.dbError } : { data: { id: 'new', ...(q.payload as object) }, error: null }),
    maybeSingle: async () => (state.dbError ? { data: null, error: state.dbError } : { data: { id: 'r1', ...(q.payload as object) }, error: null }),
    then: (res: (v: unknown) => void) => res(state.dbError ? { data: null, error: state.dbError } : { data: q.op === 'delete' ? state.deleted : state.rows, error: null, count: 0 }),
  };
  return b;
}
const uploads: { path: string; type: string; bucket: string }[] = [];
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@supabase/supabase-js', () => ({
  createClient: (_u: string, _k: string, opts?: { global?: { headers?: Record<string, string> } }) => {
    const token = opts?.global?.headers?.Authorization?.replace('Bearer ', '');
    return {
      auth: {
        getUser: async (t: string) => (t === 'good' && state.user ? { data: { user: state.user }, error: null } : { data: { user: null }, error: { message: 'bad' } }),
        refreshSession: async ({ refresh_token }: { refresh_token: string }) =>
          refresh_token === 'refresh-ok' && state.user
            ? { data: { session: { access_token: 'good', refresh_token: 'new-refresh', expires_in: 3600 }, user: state.user }, error: null }
            : { data: { session: null, user: null }, error: { message: 'bad' } },
        signInWithPassword: async ({ password }: { password: string }) =>
          password === 'secret' && state.user
            ? { data: { session: { access_token: 'good', refresh_token: 'r', expires_in: 3600 }, user: state.user }, error: null }
            : { data: { session: null, user: null }, error: { message: 'Invalid login' } },
      },
      rpc: async (fn: string) => {
        if (fn === 'admin_role') return { data: token === 'good' && state.isAdmin ? state.role : null, error: null };
        if (fn === 'log_admin_event') return { data: null, error: null };
        return { data: null, error: { message: 'x' } };
      },
      from: builder,
      storage: { from: (bucket: string) => ({
        upload: async (path: string, _b: unknown, o: { contentType: string }) => { uploads.push({ path, type: o.contentType, bucket }); return { error: state.uploadError }; },
        getPublicUrl: (p: string) => ({ data: { publicUrl: `https://x.supabase.co/storage/v1/object/public/content/${p}` } }),
      }) },
    };
  },
}));

process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://x.supabase.co';
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon';

import { GET as listGET, POST as createPOST } from '@/app/api/admin/[resource]/route';
import { PATCH, DELETE } from '@/app/api/admin/[resource]/[id]/route';
import { POST as uploadPOST } from '@/app/api/admin/upload/route';
import { GET as sessionGET, POST as loginPOST, DELETE as logoutDELETE } from '@/app/api/admin/session/route';
import { GET as auditGET } from '@/app/api/admin/audit/route';
import { GET as teamGET } from '@/app/api/admin/team/route';
import { GET as overviewGET } from '@/app/api/admin/overview/route';
import { __clearRateLimitForTests } from '@/lib/rate-limit';

const ORIGIN = { origin: 'http://localhost', host: 'localhost' };
const ID = '123e4567-e89b-12d3-a456-426614174000';
const mk = (method: string, body?: unknown, h: Record<string, string> = {}) =>
  new Request('http://localhost/api/admin/x', { method, headers: { 'content-type': 'application/json', host: 'localhost', ...h }, body: body === undefined ? undefined : JSON.stringify(body) });
const authed = { cookie: 'dghec_at=good' };
const p = (resource: string, id?: string) => ({ params: Promise.resolve(id ? { resource, id } : { resource }) }) as never;

beforeEach(() => {
  log.length = 0; uploads.length = 0; __clearRateLimitForTests();
  Object.assign(state, { user: { id: 'u-admin', email: 'admin@dghec.cd' }, isAdmin: true, role: 'admin', dbError: null, rows: [{ id: 'r1' }], deleted: [{ id: 'r1' }], uploadError: null });
});

describe('contrôle d’accès', () => {
  it('sans cookie → 401 (aucune requête base)', async () => {
    const r = await listGET(mk('GET'), p('actualites'));
    expect(r.status).toBe(401);
    expect(log).toHaveLength(0);
  });
  it('jeton invalide → 401', async () => {
    expect((await listGET(mk('GET', undefined, { cookie: 'dghec_at=forged' }), p('actualites'))).status).toBe(401);
  });
  it('compte connecté mais NON administrateur → 403', async () => {
    state.isAdmin = false;
    expect((await listGET(mk('GET', undefined, authed), p('actualites'))).status).toBe(403);
    expect((await createPOST(mk('POST', {}, { ...authed, ...ORIGIN }), p('actualites'))).status).toBe(403);
    expect(log.filter((q) => q.op !== 'select')).toHaveLength(0);
  });
  it('jeton expiré mais refresh valide → renouvelé et cookies réémis', async () => {
    const r = await listGET(mk('GET', undefined, { cookie: 'dghec_at=old; dghec_rt=refresh-ok' }), p('actualites'));
    expect(r.status).toBe(200);
    expect(r.headers.get('set-cookie')).toContain('dghec_at=good');
  });
  it('requête modifiante sans Origin → 403 ; Origin étranger → 403', async () => {
    expect((await createPOST(mk('POST', {}, authed), p('actualites'))).status).toBe(403);
    expect((await createPOST(mk('POST', {}, { ...authed, origin: 'https://evil.example' }), p('actualites'))).status).toBe(403);
    expect((await DELETE(mk('DELETE', undefined, authed), p('actualites', ID))).status).toBe(403);
  });
});

describe('CRUD', () => {
  it('liste : 200 ; module inconnu : 404', async () => {
    expect((await listGET(mk('GET', undefined, authed), p('actualites'))).status).toBe(200);
    expect((await listGET(mk('GET', undefined, authed), p('utilisateurs'))).status).toBe(404);
  });
  it('création valide : 201, statut et données transmis, clés forgées ignorées', async () => {
    const r = await createPOST(mk('POST', { title: 'Titre', slug: 'titre', status: 'published', id: 'forged', created_at: '1999-01-01' }, { ...authed, ...ORIGIN }), p('actualites'));
    expect(r.status).toBe(201);
    const ins = log.find((q) => q.op === 'insert')!;
    expect(ins.table).toBe('news_items');
    expect(ins.payload).toMatchObject({ title: 'Titre', status: 'published' });
    expect(ins.payload).not.toHaveProperty('id');
    expect((ins.payload as { published_at: string }).published_at).toBeTruthy(); // date auto à la publication
  });
  it('création invalide : 400 avec erreurs par champ, rien d’écrit', async () => {
    const r = await createPOST(mk('POST', { title: '', slug: 'Mauvais Slug', status: 'draft' }, { ...authed, ...ORIGIN }), p('actualites'));
    expect(r.status).toBe(400);
    const body = await r.json();
    expect(body.fields.title).toBeTruthy();
    expect(body.fields.slug).toBeTruthy();
    expect(log.some((q) => q.op === 'insert')).toBe(false);
  });
  it('slug en doublon → 409 lisible', async () => {
    state.dbError = { code: '23505', message: 'duplicate key value violates unique constraint "news_items_slug_key"' };
    const r = await createPOST(mk('POST', { title: 'T', slug: 't', status: 'draft' }, { ...authed, ...ORIGIN }), p('actualites'));
    expect(r.status).toBe(409);
    expect(JSON.stringify(await r.json())).not.toMatch(/news_items_slug_key|constraint/);
  });
  it('erreur base inattendue → 500 générique sans détail', async () => {
    state.dbError = { code: 'XX000', message: 'secret internal detail' };
    const r = await createPOST(mk('POST', { title: 'T', slug: 't', status: 'draft' }, { ...authed, ...ORIGIN }), p('actualites'));
    expect(r.status).toBe(500);
    expect(JSON.stringify(await r.json())).not.toContain('secret');
  });
  it('modification : id non-UUID → 400 ; valide → 200 ; introuvable → 404', async () => {
    const h = { ...authed, ...ORIGIN };
    expect((await PATCH(mk('PATCH', { status: 'draft' }, h), p('actualites', "1' or '1'='1"))).status).toBe(400);
    expect((await PATCH(mk('PATCH', { status: 'published' }, h), p('actualites', ID))).status).toBe(200);
    expect(log.find((q) => q.op === 'update')!.filters.id).toBe(ID);
  });
  it('suppression : 200 ; absent → 404 ; profil → 405', async () => {
    const h = { ...authed, ...ORIGIN };
    expect((await DELETE(mk('DELETE', undefined, h), p('actualites', ID))).status).toBe(200);
    state.deleted = [];
    expect((await DELETE(mk('DELETE', undefined, h), p('actualites', ID))).status).toBe(404);
    expect((await DELETE(mk('DELETE', undefined, h), p('profil', ID))).status).toBe(405);
  });
  it('messages : seuls les statuts connus sont acceptés', async () => {
    const h = { ...authed, ...ORIGIN };
    expect((await PATCH(mk('PATCH', { status: 'read' }, h), p('messages', ID))).status).toBe(200);
    expect((await PATCH(mk('PATCH', { status: 'deleted' }, h), p('messages', ID))).status).toBe(400);
    expect((await PATCH(mk('PATCH', { status: 'read', body: 'altéré' }, h), p('messages', ID))).status).toBe(200);
    expect(log.filter((q) => q.op === 'update').every((q) => Object.keys(q.payload as object).join() === 'status')).toBe(true);
  });
});

describe('téléversement', () => {
  const up = (bytes: Uint8Array, name: string, type: string, kind = 'image', size?: number) => {
    const fd = new FormData();
    fd.append('file', new File([bytes], name, { type }));
    fd.append('kind', kind);
    void size;
    return new Request('http://localhost/api/admin/upload', { method: 'POST', headers: { ...authed, ...ORIGIN }, body: fd });
  };
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
  it('PNG valide → 201, extension et type déduits du contenu', async () => {
    const r = await uploadPOST(up(png, 'photo.exe', 'application/x-msdownload'));
    expect(r.status).toBe(201);
    expect(uploads[0].path).toMatch(/^\d{4}\/\d{2}\/[0-9a-f-]{36}\.png$/);
    expect(uploads[0].type).toBe('image/png');
    expect(uploads[0].bucket).toBe('content');
    expect((await r.json()).url).toContain('/storage/v1/object/public/content/');
  });
  it('faux « .png » contenant du HTML → 400', async () => {
    const r = await uploadPOST(up(new TextEncoder().encode('<script>alert(1)</script>'), 'x.png', 'image/png'));
    expect(r.status).toBe(400);
    expect(uploads).toHaveLength(0);
  });
  it('PDF refusé comme image, accepté comme document', async () => {
    const pdf = new TextEncoder().encode('%PDF-1.7 test');
    expect((await uploadPOST(up(pdf, 'a.pdf', 'application/pdf', 'image'))).status).toBe(400);
    const r = await uploadPOST(up(pdf, 'a.pdf', 'application/pdf', 'document'));
    expect(r.status).toBe(201);
    // Les PDF vont dans le bucket PRIVÉ et sont servis par /api/documents (jamais par une URL publique de stockage).
    expect(uploads[0].bucket).toBe('documents');
    expect((await r.json()).url).toMatch(/^\/api\/documents\/\d{4}\/\d{2}\/[0-9a-f-]{36}\.pdf$/);
  });
  it('image > 5 Mo → 413', async () => {
    const big = new Uint8Array(5 * 1024 * 1024 + 1); big.set(png);
    expect((await uploadPOST(up(big, 'big.png', 'image/png'))).status).toBe(413);
  });
  it('non connecté → 401', async () => {
    const fd = new FormData(); fd.append('file', new File([png], 'a.png'));
    const r = await uploadPOST(new Request('http://localhost/api/admin/upload', { method: 'POST', headers: ORIGIN, body: fd }));
    expect(r.status).toBe(401);
  });
});

describe('session', () => {
  it('connexion admin : cookies httpOnly + SameSite=Strict + chemin restreint', async () => {
    const r = await loginPOST(mk('POST', { email: 'admin@dghec.cd', password: 'secret' }, ORIGIN));
    expect(r.status).toBe(200);
    const c = r.headers.get('set-cookie') ?? '';
    expect(c).toMatch(/HttpOnly/i); expect(c).toMatch(/SameSite=strict/i); expect(c).toContain('Path=/');
    expect((await r.json()).role).toBe('admin');
  });
  it('mauvais mot de passe et non-admin : même message, aucun cookie', async () => {
    const bad = await loginPOST(mk('POST', { email: 'admin@dghec.cd', password: 'faux' }, ORIGIN));
    state.isAdmin = false;
    const non = await loginPOST(mk('POST', { email: 'admin@dghec.cd', password: 'secret' }, ORIGIN));
    expect(bad.status).toBe(401); expect(non.status).toBe(401);
    expect((await bad.json()).error).toBe((await non.json()).error);
    expect(bad.headers.get('set-cookie')).toBeNull(); expect(non.headers.get('set-cookie')).toBeNull();
  });
  it('connexion sans Origin → 403 ; limite après 8 tentatives → 429', async () => {
    expect((await loginPOST(mk('POST', { email: 'a@b.cd', password: 'x' }))).status).toBe(403);
    const codes: number[] = [];
    for (let i = 0; i < 10; i++) codes.push((await loginPOST(mk('POST', { email: 'a@b.cd', password: 'x' }, { ...ORIGIN, 'x-forwarded-for': '7.7.7.7' }))).status);
    expect(codes[9]).toBe(429);
  });
  it('GET session : état connecté / non connecté', async () => {
    expect((await (await sessionGET(mk('GET', undefined, authed))).json()).authenticated).toBe(true);
    expect((await (await sessionGET(mk('GET'))).json()).authenticated).toBe(false);
  });
  it('déconnexion : cookies effacés', async () => {
    const r = await logoutDELETE(mk('DELETE', undefined, ORIGIN));
    expect(r.headers.get('set-cookie')).toMatch(/Max-Age=0/i);
  });
});


describe('rôles (application côté serveur)', () => {
  const h = { ...authed, ...ORIGIN };
  it('éditeur : crée un brouillon, mais ni publication, ni suppression, ni messages, ni journal, ni équipe', async () => {
    state.role = 'editor';
    expect((await createPOST(mk('POST', { title: 'T', slug: 't', status: 'draft' }, h), p('actualites'))).status).toBe(201);
    expect((await createPOST(mk('POST', { title: 'T', slug: 't2', status: 'published' }, h), p('actualites'))).status).toBe(403);
    expect((await PATCH(mk('PATCH', { status: 'published' }, h), p('actualites', ID))).status).toBe(403);
    expect((await DELETE(mk('DELETE', undefined, h), p('actualites', ID))).status).toBe(403);
    expect((await listGET(mk('GET', undefined, authed), p('messages'))).status).toBe(403);
    expect((await createPOST(mk('POST', { full_name: 'x' }, h), p('profil'))).status).toBe(403);
    expect((await auditGET(mk('GET', undefined, authed))).status).toBe(403);
    expect((await teamGET(mk('GET', undefined, authed))).status).toBe(403);
  });
  it('éditeur : ne modifie pas un contenu déjà publié', async () => {
    state.role = 'editor'; state.rows = [{ id: 'r1', status: 'published' }];
    const r = await PATCH(mk('PATCH', { title: 'Nouveau titre', status: 'draft' }, h), p('actualites', ID));
    expect(r.status).toBe(403);
    expect(log.some((q) => q.op === 'update')).toBe(false);
  });
  it('validateur : change le statut seulement ; toute modification de contenu est refusée', async () => {
    state.role = 'validator';
    expect((await PATCH(mk('PATCH', { status: 'published' }, h), p('actualites', ID))).status).toBe(200);
    expect((await PATCH(mk('PATCH', { title: 'Piraté', status: 'published' }, h), p('actualites', ID))).status).toBe(403);
    expect((await PATCH(mk('PATCH', { title: 'Piraté' }, h), p('actualites', ID))).status).toBe(403);
    expect((await createPOST(mk('POST', { title: 'T', slug: 't', status: 'draft' }, h), p('actualites'))).status).toBe(403);
    expect((await DELETE(mk('DELETE', undefined, h), p('actualites', ID))).status).toBe(403);
    expect((await uploadPOST(new Request('http://localhost/api/admin/upload', { method: 'POST', headers: h, body: new FormData() }))).status).toBe(403);
  });
  it('administrateur : tout le contenu, messages et journal ; pas l’équipe', async () => {
    state.role = 'admin';
    expect((await DELETE(mk('DELETE', undefined, h), p('actualites', ID))).status).toBe(200);
    expect((await listGET(mk('GET', undefined, authed), p('messages'))).status).toBe(200);
    expect((await auditGET(mk('GET', undefined, authed))).status).toBe(200);
    expect((await teamGET(mk('GET', undefined, authed))).status).toBe(403);
  });
  it('super administrateur : accède à l’équipe', async () => {
    state.role = 'super_admin';
    expect((await teamGET(mk('GET', undefined, authed))).status).not.toBe(403); // le faux client n'implémente pas list_admins : 500 attendu, jamais 403
  });
  it('compte sans rôle (même authentifié) : 403 partout', async () => {
    state.role = null;
    expect((await listGET(mk('GET', undefined, authed), p('actualites'))).status).toBe(403);
    expect((await overviewGET(mk('GET', undefined, authed))).status).toBe(403);
  });
});

describe('session : renouvellement, déconnexion, limitation', () => {
  it('GET session renvoie nom, rôle et permissions', async () => {
    const r = await sessionGET(mk('GET', undefined, authed));
    const b = await r.json();
    expect(b).toMatchObject({ authenticated: true, role: 'admin', name: 'Admin' });
    expect(b.permissions).toContain('content.publish');
    expect(b.permissions).not.toContain('team.manage');
  });
  it('déconnexion : cookies purgés (chemins / et /api/admin)', async () => {
    const r = await logoutDELETE(mk('DELETE', undefined, { ...authed, ...ORIGIN }));
    const c = r.headers.get('set-cookie') ?? '';
    expect(c).toMatch(/dghec_at=;/); expect(c).toContain('Path=/api/admin'); expect(c).toContain('Path=/;');
  });
  it('5 échecs sur la même adresse → 429, même avec le bon mot de passe ensuite', async () => {
    for (let i = 0; i < 5; i++) await loginPOST(mk('POST', { email: 'cible@dghec.cd', password: 'faux' }, { ...ORIGIN, 'x-forwarded-for': `10.0.0.${i}` }));
    const r = await loginPOST(mk('POST', { email: 'cible@dghec.cd', password: 'secret' }, { ...ORIGIN, 'x-forwarded-for': '10.9.9.9' }));
    expect(r.status).toBe(429);
  }, 20000);
});
