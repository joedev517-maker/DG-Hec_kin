// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';

const insert = vi.fn();
vi.mock('@/lib/supabase', () => ({ getSupabase: () => ({ from: () => ({ insert }) }) }));

import { POST } from '@/app/api/contact/route';
import { __clearRateLimitForTests } from '@/lib/rate-limit';

const base = { name: 'Jean Mukendi', email: 'jean@example.cd', phone: '', subject: 'Demande de rendez-vous', body: 'Bonjour, je souhaite solliciter un entretien.', website: '', startedAt: Date.now() - 10_000 };
const req = (payload: unknown, headers: Record<string, string> = {}, raw?: string) =>
  new Request('http://localhost/api/contact', {
    method: 'POST',
    headers: { 'content-type': 'application/json', host: 'localhost', ...headers },
    body: raw ?? JSON.stringify(payload),
  });

beforeEach(() => { insert.mockReset().mockResolvedValue({ error: null }); __clearRateLimitForTests(); });

describe('POST /api/contact', () => {
  it('enregistre un message valide (status forcé à unread)', async () => {
    const res = await POST(req(base));
    expect(res.status).toBe(200);
    expect(insert).toHaveBeenCalledOnce();
    expect(insert.mock.calls[0][0]).toMatchObject({ email: 'jean@example.cd', status: 'unread', phone: null });
    expect(insert.mock.calls[0][0]).not.toHaveProperty('website');
  });
  it('rejette les champs invalides côté serveur (contourne la validation client)', async () => {
    const res = await POST(req({ ...base, body: 'court' }));
    expect(res.status).toBe(400);
    expect((await res.json()).fields.body).toBeTruthy();
    expect(insert).not.toHaveBeenCalled();
  });
  it('honeypot rempli : succès simulé, rien n’est enregistré', async () => {
    const res = await POST(req({ ...base, website: 'http://spam.example' }));
    expect(res.status).toBe(200);
    expect(insert).not.toHaveBeenCalled();
  });
  it('envoi trop rapide : refusé', async () => {
    const res = await POST(req({ ...base, startedAt: Date.now() - 500 }));
    expect(res.status).toBe(400);
    expect(insert).not.toHaveBeenCalled();
  });
  it('origine étrangère : refusée', async () => {
    const res = await POST(req(base, { origin: 'https://evil.example' }));
    expect(res.status).toBe(403);
  });
  it('content-type incorrect : 415', async () => {
    expect((await POST(req(base, { 'content-type': 'text/plain' }))).status).toBe(415);
  });
  it('JSON invalide : 400 ; corps trop gros : 413', async () => {
    expect((await POST(req(null, {}, '{pas du json'))).status).toBe(400);
    expect((await POST(req(null, {}, 'x'.repeat(20_000)))).status).toBe(413);
  });
  it('limite en base atteinte : 429 avec message lisible', async () => {
    insert.mockResolvedValue({ error: { message: 'Limite d\'envoi atteinte. Veuillez réessayer plus tard.', code: 'P0001' } });
    const res = await POST(req(base));
    expect(res.status).toBe(429);
  });
  it('erreur base inattendue : message générique, aucun détail technique', async () => {
    insert.mockResolvedValue({ error: { message: 'relation "messages" secret detail', code: '42P01' } });
    const res = await POST(req(base));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toMatch(/relation|secret|42P01/);
  });
  it('limite par IP : 429 après 5 tentatives', async () => {
    const codes: number[] = [];
    for (let i = 0; i < 7; i++) codes.push((await POST(req(base, { 'x-forwarded-for': '9.9.9.9' }))).status);
    expect(codes.slice(0, 5).every((c) => c === 200)).toBe(true);
    expect(codes[6]).toBe(429);
  });
});
