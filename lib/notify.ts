import type { ContactValues } from './contact';

export type NotifyResult = 'sent' | 'skipped' | 'failed';

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Notification e-mail du secrétariat via l'API REST de Resend.
 * Configuration (variables d'environnement, aucune adresse n'est codée en dur) :
 *   RESEND_API_KEY, CONTACT_NOTIFY_TO (une ou plusieurs adresses séparées par des virgules), CONTACT_FROM_EMAIL
 * Sans ces variables : renvoie « skipped » (le message reste enregistré en base).
 * Un échec d'envoi ne fait jamais échouer la soumission du visiteur.
 * ⚠ Non testée avec un vrai fournisseur : voir docs/DEPLOIEMENT.md.
 */
export async function notifySecretariat(msg: ContactValues, fetchImpl: typeof fetch = fetch): Promise<NotifyResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = (process.env.CONTACT_NOTIFY_TO ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  const from = process.env.CONTACT_FROM_EMAIL;
  if (!apiKey || to.length === 0 || !from) return 'skipped';

  const subject = `[Site DG] ${msg.subject}`.replace(/[\r\n]+/g, ' ').slice(0, 200);
  const html =
    `<p><strong>Nouveau message via le formulaire de contact</strong></p>` +
    `<p>Nom : ${escapeHtml(msg.name)}<br>E-mail : ${escapeHtml(msg.email)}<br>Téléphone : ${escapeHtml(msg.phone || '—')}</p>` +
    `<p>Objet : ${escapeHtml(msg.subject)}</p>` +
    `<p style="white-space:pre-wrap">${escapeHtml(msg.body)}</p>`;

  try {
    const res = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, reply_to: msg.email, subject, html }),
      signal: AbortSignal.timeout(5000),
    });
    return res.ok ? 'sent' : 'failed';
  } catch {
    return 'failed';
  }
}
