export type ApiResult<T = unknown> = { ok: boolean; status: number; data?: T; error?: string; fields?: Record<string, string> };

/** Appel JSON vers l'API d'administration (cookies httpOnly envoyés automatiquement, même origine). */
export async function api<T = unknown>(method: string, url: string, body?: unknown): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const json = (await res.json().catch(() => ({}))) as { data?: T; error?: string; fields?: Record<string, string> };
    return { ok: res.ok, status: res.status, data: json.data, error: json.error, fields: json.fields };
  } catch {
    return { ok: false, status: 0, error: 'Connexion impossible. Vérifiez votre réseau.' };
  }
}

export async function uploadFile(file: File, kind: 'image' | 'document'): Promise<ApiResult<{ url: string }> & { url?: string }> {
  const fd = new FormData();
  fd.append('file', file);
  fd.append('kind', kind);
  try {
    const res = await fetch('/api/admin/upload', { method: 'POST', body: fd, credentials: 'same-origin' });
    const json = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
    return { ok: res.ok, status: res.status, url: json.url, error: json.error };
  } catch {
    return { ok: false, status: 0, error: 'Connexion impossible. Vérifiez votre réseau.' };
  }
}

export const pad = (n: number) => String(n).padStart(2, '0');
/** ISO (UTC) → valeur d'un <input type="datetime-local"> en heure locale. */
export function toLocalInput(iso: unknown): string {
  if (typeof iso !== 'string' || !iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export function fromLocalInput(v: string): string {
  if (!v) return '';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
}
export const fmtDate = (iso: unknown, withTime = false): string => {
  if (typeof iso !== 'string' || !iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}) }).format(d);
};
