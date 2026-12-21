// Faux serveur Supabase (Auth + PostgREST + Storage) POUR LES TESTS UNIQUEMENT. Fixtures fictives, jamais livrées au site.
import http from 'node:http';
import { randomUUID } from 'node:crypto';

const USERS = {
  'admin@test.cd': { id: 'a1', token: 'tok-admin', refresh: 'ref-admin', role: 'admin', name: 'Marie Kabila' },
  'editeur@test.cd': { id: 'e1', token: 'tok-editor', refresh: 'ref-editor', role: 'editor' },
  'user@test.cd': { id: 'u1', token: 'tok-user', refresh: 'ref-user', role: null },
};
const byToken = (t) => Object.entries(USERS).find(([, u]) => u.token === t);
const bearer = (req) => (req.headers.authorization || '').replace('Bearer ', '');
const roleOf = (req) => byToken(bearer(req))?.[1].role ?? null;
const isAdmin = (req) => roleOf(req) !== null;
const revoked = [], events = [], recovers = [];

const db = {
  news_items: [{
    id: '00000000-0000-0000-0000-000000000001', slug: 'article-de-test', title: 'Article de test (fixture)',
    summary: 'Résumé de test.', body: 'Premier paragraphe de test.\n\nSecond paragraphe de test.', category: 'Test',
    image_url: null, image_alt: null, published_at: '2026-12-01T10:00:00Z', status: 'published',
    created_at: '2026-12-01T10:00:00Z', updated_at: '2026-12-01T10:00:00Z',
  }],
  messages: [],
  gallery_items: [], career_entries: [], speeches: [], events: [], achievements: [], publications: [],
  profiles: [{ id: '00000000-0000-0000-0000-0000000000a1', full_name: 'José Kaputa Lota', title: 'Directeur général', institution: 'Haute École de Commerce de Kinshasa', short_intro: 'Introduction de test.', bio_direction: 'Direction (test).', bio_teaching: 'Enseignement (test).', bio_politics: 'Engagement (test).', birth_date: null, birth_place: null, photo_url: null }],
};
const objects = [];

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const send = (code, body, extra = {}) => { res.writeHead(code, { 'Content-Type': 'application/json', ...extra }); res.end(body === undefined ? '' : JSON.stringify(body)); };
  const readBody = (cb) => { const chunks = []; req.on('data', (c) => chunks.push(c)); req.on('end', () => cb(Buffer.concat(chunks))); };

  if (url.pathname === '/__messages') return send(200, db.messages);
  if (url.pathname === '/__objects') return send(200, objects);
  if (url.pathname === '/__state') return send(200, { revoked, events, recovers });

  // ── Auth ──
  if (url.pathname === '/auth/v1/token' && req.method === 'POST') {
    return readBody((raw) => {
      const body = JSON.parse(raw.toString() || '{}');
      const out = (email, u) => send(200, { access_token: u.token, refresh_token: u.refresh, expires_in: 3600, token_type: 'bearer', user: { id: u.id, email, user_metadata: u.name ? { full_name: u.name } : {} } });
      if (url.searchParams.get('grant_type') === 'refresh_token') {
        const e = Object.entries(USERS).find(([, u]) => u.refresh === body.refresh_token && !revoked.includes(u.refresh));
        return e ? out(e[0], e[1]) : send(400, { message: 'invalid' });
      }
      const u = USERS[body.email];
      if (!u || body.password !== 'secret') return send(400, { error: 'invalid_grant', error_description: 'Invalid login credentials' });
      revoked.splice(0, revoked.length, ...revoked.filter((r) => r !== u.refresh));
      out(body.email, u);
    });
  }
  if (url.pathname === '/auth/v1/user' && req.method === 'PUT') {
    return readBody((raw) => {
      if (bearer(req) !== 'rec.overy.tok') return send(401, { message: 'invalid token' });
      const { password } = JSON.parse(raw.toString() || '{}');
      return password === 'MotDePasse-identique-1' ? send(422, { error_code: 'same_password' }) : send(200, { id: 'a1', email: 'admin@test.cd' });
    });
  }
  if (url.pathname === '/auth/v1/user') {
    const e = byToken(bearer(req));
    return e && !revoked.includes(e[1].refresh) ? send(200, { id: e[1].id, email: e[0], user_metadata: e[1].name ? { full_name: e[1].name } : {} }) : send(401, { message: 'invalid token' });
  }
  if (url.pathname === '/auth/v1/recover' && req.method === 'POST') return readBody((raw) => { recovers.push(JSON.parse(raw.toString() || '{}').email); send(200, {}); });
  if (url.pathname === '/auth/v1/logout' && req.method === 'POST') { const e = byToken(bearer(req)); if (e) revoked.push(e[1].refresh); return send(204); }

  // ── RPC ──
  if (url.pathname === '/rest/v1/rpc/is_admin') return readBody(() => send(200, isAdmin(req)));
  if (url.pathname === '/rest/v1/rpc/admin_role') return readBody(() => send(200, roleOf(req)));
  if (url.pathname === '/rest/v1/rpc/log_admin_event') return readBody((raw) => { if (isAdmin(req)) events.push({ role: roleOf(req), ...JSON.parse(raw.toString() || '{}') }); send(204); });

  // ── Storage ──
  const st = url.pathname.match(/^\/storage\/v1\/object\/(content|documents)\/(.+)$/);
  if (st && req.method === 'POST') {
    return readBody((raw) => {
      if (!['admin', 'editor'].includes(roleOf(req))) return send(403, { message: 'new row violates row-level security policy' });
      objects.push({ bucket: st[1], path: st[2], bytes: raw.length, type: req.headers['content-type'] });
      send(200, { Key: st[1] + '/' + st[2] });
    });
  }
  if (st && st[1] === 'documents' && req.method === 'GET') {
    const published = db.speeches.some((x) => x.status === 'published' && x.document_url === '/api/documents/' + st[2]);
    if (!isAdmin(req) && !published) return send(400, { statusCode: '404', error: 'not_found', message: 'Object not found' });
    res.writeHead(200, { 'Content-Type': 'application/pdf' }); return res.end('%PDF-1.7 test');
  }

  // ── PostgREST ──
  const m = url.pathname.match(/^\/rest\/v1\/(\w+)$/);
  if (!m) return send(404, {});
  const table = (db[m[1]] ??= []);
  const wantsObject = (req.headers.accept || '').includes('vnd.pgrst.object');
  if (req.method === 'HEAD') { const n = (db[m[1]] ?? []).length; res.writeHead(200, { 'Content-Range': `0-${Math.max(n - 1, 0)}/${n}` }); return res.end(); }
  const filter = (rows) => { let r = rows; for (const [k, v] of url.searchParams) if (v.startsWith('eq.')) r = r.filter((x) => String(x[k]) === v.slice(3)); return r; };
  const one = (rows) => (rows.length === 1 ? send(200, rows[0]) : send(406, { code: 'PGRST116', details: `The result contains ${rows.length} rows`, message: 'JSON object requested, multiple (or no) rows returned' }));

  if (req.method === 'GET') {
    let rows = filter(table);
    if (!isAdmin(req) && m[1] !== 'messages') rows = rows.filter((r) => r.status === 'published' || r.status === undefined);
    if (!isAdmin(req) && m[1] === 'messages') return send(401, { code: '42501', message: 'permission denied for table messages' });
    return wantsObject ? one(rows) : send(200, rows, { 'Content-Range': `0-${Math.max(rows.length - 1, 0)}/${rows.length}` });
  }
  if (['POST', 'PATCH', 'DELETE'].includes(req.method)) {
    return readBody((raw) => {
      const body = raw.length ? JSON.parse(raw.toString()) : {};
      if (m[1] === 'messages' && req.method === 'POST') { db.messages.push(body); return send(body.email === 'limit@test.cd' ? 400 : 201, body.email === 'limit@test.cd' ? { code: 'P0001', message: "Limite d'envoi atteinte. Veuillez réessayer plus tard." } : undefined); }
      if (!isAdmin(req)) return send(403, { code: '42501', message: 'new row violates row-level security policy' });
      if (roleOf(req) === 'editor' && body.status && body.status !== 'draft') return send(403, { code: '42501', message: 'Un éditeur ne peut pas publier.' });
      if (req.method === 'POST') {
        if (body.slug && table.some((r) => r.slug === body.slug)) return send(409, { code: '23505', message: 'duplicate key value violates unique constraint' });
        const row = { id: randomUUID(), created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...body };
        table.push(row);
        return wantsObject ? send(201, row) : send(201, [row]);
      }
      const rows = filter(table);
      if (req.method === 'PATCH') { rows.forEach((r) => Object.assign(r, body, { updated_at: new Date().toISOString() })); return wantsObject ? one(rows) : send(200, rows); }
      rows.forEach((r) => table.splice(table.indexOf(r), 1));
      return send(200, rows.map((r) => ({ id: r.id })));
    });
  }
  send(405, {});
});
server.listen(Number(process.env.MOCK_PORT || 54321), '127.0.0.1', () => console.log('mock supabase prêt'));
