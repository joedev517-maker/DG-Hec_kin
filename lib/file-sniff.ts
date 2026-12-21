export type Sniffed = { mime: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf'; ext: 'jpg' | 'png' | 'webp' | 'pdf'; kind: 'image' | 'document' };

/** Détermine le vrai type d'un fichier d'après ses premiers octets (le nom et le type annoncés par le client ne comptent pas). */
export function sniffFile(b: Uint8Array): Sniffed | null {
  const eq = (off: number, sig: number[]) => sig.every((v, i) => b[off + i] === v);
  if (b.length >= 3 && eq(0, [0xff, 0xd8, 0xff])) return { mime: 'image/jpeg', ext: 'jpg', kind: 'image' };
  if (b.length >= 8 && eq(0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { mime: 'image/png', ext: 'png', kind: 'image' };
  if (b.length >= 12 && eq(0, [0x52, 0x49, 0x46, 0x46]) && eq(8, [0x57, 0x45, 0x42, 0x50])) return { mime: 'image/webp', ext: 'webp', kind: 'image' };
  if (b.length >= 5 && eq(0, [0x25, 0x50, 0x44, 0x46, 0x2d])) return { mime: 'application/pdf', ext: 'pdf', kind: 'document' };
  return null;
}

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_DOC_BYTES = 10 * 1024 * 1024;
