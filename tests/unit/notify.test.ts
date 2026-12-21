import { describe, it, expect, vi, afterEach } from 'vitest';
import { notifySecretariat } from '@/lib/notify';

const msg = { name: 'A <b>B</b>', email: 'a@b.cd', phone: '', subject: 'Objet\nInjecté: x', body: '<script>alert(1)</script>' };
const env = { ...process.env };
afterEach(() => { process.env = { ...env }; });

describe('notifySecretariat', () => {
  it('« skipped » sans configuration (aucune adresse inventée)', async () => {
    delete process.env.RESEND_API_KEY; delete process.env.CONTACT_NOTIFY_TO; delete process.env.CONTACT_FROM_EMAIL;
    const f = vi.fn();
    expect(await notifySecretariat(msg, f as never)).toBe('skipped');
    expect(f).not.toHaveBeenCalled();
  });
  it('envoie, échappe le HTML et neutralise les sauts de ligne du sujet', async () => {
    process.env.RESEND_API_KEY = 'k'; process.env.CONTACT_NOTIFY_TO = 'x@y.cd, z@y.cd'; process.env.CONTACT_FROM_EMAIL = 'site@y.cd';
    const f = vi.fn().mockResolvedValue({ ok: true });
    expect(await notifySecretariat(msg, f as never)).toBe('sent');
    const body = JSON.parse(f.mock.calls[0][1].body);
    expect(body.to).toEqual(['x@y.cd', 'z@y.cd']);
    expect(body.reply_to).toBe('a@b.cd');
    expect(body.subject).not.toMatch(/[\r\n]/);
    expect(body.html).not.toContain('<script>');
    expect(body.html).toContain('&lt;script&gt;');
  });
  it('« failed » si le fournisseur répond en erreur ou lève une exception', async () => {
    process.env.RESEND_API_KEY = 'k'; process.env.CONTACT_NOTIFY_TO = 'x@y.cd'; process.env.CONTACT_FROM_EMAIL = 'site@y.cd';
    expect(await notifySecretariat(msg, vi.fn().mockResolvedValue({ ok: false }) as never)).toBe('failed');
    expect(await notifySecretariat(msg, vi.fn().mockRejectedValue(new Error('réseau')) as never)).toBe('failed');
  });
});
