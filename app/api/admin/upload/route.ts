import { randomUUID } from 'node:crypto';
import { adminRoute } from '@/lib/admin-auth';
import { json } from '@/lib/http';
import { hitRateLimit } from '@/lib/rate-limit';
import { sniffFile, MAX_IMAGE_BYTES, MAX_DOC_BYTES } from '@/lib/file-sniff';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Images → bucket PUBLIC « content » ; PDF → bucket PRIVÉ « documents » (servi par /api/documents seulement si le discours est publié). */
const PUBLIC_BUCKET = 'content';
const PRIVATE_BUCKET = 'documents';

export async function POST(req: Request) {
  return adminRoute(req, async ({ client, userId }) => {
    if (hitRateLimit(`upload:${userId}`, 60, 10 * 60 * 1000)) return json({ error: 'Trop de téléversements. Patientez quelques minutes.' }, 429);
    const form = await req.formData().catch(() => null);
    const file = form?.get('file');
    const kind = form?.get('kind') === 'document' ? 'document' : 'image';
    if (!(file instanceof File)) return json({ error: 'Aucun fichier reçu.' }, 400);

    const limit = kind === 'document' ? MAX_DOC_BYTES : MAX_IMAGE_BYTES;
    if (file.size === 0) return json({ error: 'Fichier vide.' }, 400);
    if (file.size > limit) return json({ error: `Fichier trop volumineux (${limit / 1024 / 1024} Mo maximum).` }, 413);

    // Le type réel est lu dans les premiers octets : le nom et le type annoncés par le navigateur ne comptent pas.
    const bytes = new Uint8Array(await file.arrayBuffer());
    const sniffed = sniffFile(bytes);
    if (!sniffed || sniffed.kind !== kind) {
      return json({ error: kind === 'document' ? 'Fichier PDF requis.' : 'Image JPEG, PNG ou WebP requise.' }, 400);
    }

    const now = new Date();
    const path = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}/${randomUUID()}.${sniffed.ext}`;
    const bucket = kind === 'document' ? PRIVATE_BUCKET : PUBLIC_BUCKET;
    const { error } = await client.storage.from(bucket).upload(path, bytes, {
      contentType: sniffed.mime,
      upsert: false,
      cacheControl: kind === 'document' ? '0' : '31536000',
    });
    if (error) return json({ error: 'Téléversement impossible.' }, error.message?.toLowerCase().includes('row-level security') ? 403 : 500);

    if (kind === 'document') return json({ url: `/api/documents/${path}`, path, private: true }, 201);
    const { data } = client.storage.from(bucket).getPublicUrl(path);
    return json({ url: data.publicUrl, path }, 201);
  }, 'upload');
}
