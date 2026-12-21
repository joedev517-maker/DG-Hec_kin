import { getSupabase } from '@/lib/supabase';
import { contactPayloadSchema, MIN_FILL_MS, MAX_FORM_AGE_MS } from '@/lib/contact';
import { notifySecretariat } from '@/lib/notify';
import { hitRateLimit } from '@/lib/rate-limit';
import { json, originAllowed, clientIp } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 16 * 1024;

export async function POST(req: Request) {
  if (!originAllowed(req)) return json({ error: 'Requête refusée.' }, 403);
  if (!(req.headers.get('content-type') ?? '').includes('application/json')) {
    return json({ error: 'Requête invalide.' }, 415);
  }

  const ip = clientIp(req);
  if (hitRateLimit(`contact:${ip}`)) {
    return json({ error: 'Trop de tentatives. Veuillez réessayer dans quelques minutes.' }, 429);
  }

  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) return json({ error: 'Message trop volumineux.' }, 413);

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(raw);
  } catch {
    return json({ error: 'Requête invalide.' }, 400);
  }

  const parsed = contactPayloadSchema.safeParse(parsedJson);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) fields[String(issue.path[0] ?? 'form')] ??= issue.message;
    return json({ error: 'Certains champs sont invalides.', fields }, 400);
  }

  const { website, startedAt, ...values } = parsed.data;

  // Honeypot rempli : on feint le succès pour ne rien apprendre au robot.
  if (website.trim() !== '') return json({ ok: true });

  const age = Date.now() - startedAt;
  if (age < MIN_FILL_MS || age > MAX_FORM_AGE_MS) {
    return json({ error: 'Envoi trop rapide ou formulaire expiré. Rechargez la page et réessayez.' }, 400);
  }

  const supabase = getSupabase();
  if (!supabase) {
    console.error('[contact] Supabase non configuré');
    return json({ error: 'Service momentanément indisponible. Veuillez réessayer plus tard.' }, 503);
  }

  const { error } = await supabase.from('messages').insert({
    name: values.name,
    email: values.email,
    phone: values.phone || null,
    subject: values.subject,
    body: values.body,
    status: 'unread',
  });

  if (error) {
    if (error.message.includes('Limite d')) {
      return json({ error: 'Limite d’envoi atteinte. Veuillez réessayer plus tard.' }, 429);
    }
    // Détail technique uniquement dans les journaux serveur, jamais renvoyé au visiteur.
    console.error('[contact] insertion refusée', { code: error.code });
    return json({ error: 'Une erreur est survenue lors de l’envoi. Veuillez réessayer.' }, 500);
  }

  const notification = await notifySecretariat(values);
  if (notification === 'failed') console.error('[contact] notification e-mail en échec');

  return json({ ok: true });
}
