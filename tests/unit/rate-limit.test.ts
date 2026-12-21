import { describe, it, expect, beforeEach } from 'vitest';
import { hitRateLimit, __clearRateLimitForTests } from '@/lib/rate-limit';

describe('hitRateLimit', () => {
  beforeEach(() => __clearRateLimitForTests());
  it('autorise jusqu’au plafond puis bloque', () => {
    const t = 1_000;
    const results = Array.from({ length: 7 }, () => hitRateLimit('ip1', 5, 60_000, t));
    expect(results).toEqual([false, false, false, false, false, true, true]);
  });
  it('isole les clés entre elles', () => {
    for (let i = 0; i < 6; i++) hitRateLimit('a', 5, 60_000, 1);
    expect(hitRateLimit('b', 5, 60_000, 1)).toBe(false);
  });
  it('réinitialise après la fenêtre', () => {
    for (let i = 0; i < 6; i++) hitRateLimit('a', 5, 1_000, 1);
    expect(hitRateLimit('a', 5, 1_000, 5_000)).toBe(false);
  });
});
