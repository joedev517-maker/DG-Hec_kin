import { describe, it, expect } from 'vitest';
import { sniffFile } from '@/lib/file-sniff';

const bytes = (...n: number[]) => new Uint8Array(n);
describe('sniffFile', () => {
  it('reconnaît JPEG, PNG, WebP et PDF', () => {
    expect(sniffFile(bytes(0xff, 0xd8, 0xff, 0xe0))?.ext).toBe('jpg');
    expect(sniffFile(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))?.ext).toBe('png');
    expect(sniffFile(bytes(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50))?.ext).toBe('webp');
    expect(sniffFile(new TextEncoder().encode('%PDF-1.7 ...'))?.ext).toBe('pdf');
  });
  it('refuse HTML, SVG, exécutables et fichiers vides, quel que soit le nom annoncé', () => {
    for (const s of ['<html><script>alert(1)</script>', '<svg xmlns="http://www.w3.org/2000/svg"/>', 'MZ\x90\x00', '']) {
      expect(sniffFile(new TextEncoder().encode(s)), s).toBeNull();
    }
  });
});
