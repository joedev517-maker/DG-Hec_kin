// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';

const calls: string[] = [];
const chain: Record<string, unknown> = {};
const q = () => chain;
Object.assign(chain, {
  select: () => q(), eq: (c: string, v: string) => { calls.push(`${c}=${v}`); return q(); }, order: () => q(), limit: () => q(),
  maybeSingle: async () => ({ data: { slug: 'ok', status: 'published' }, error: null }),
  then: (res: (v: unknown) => void) => res({ data: [], error: null }),
});
vi.mock('@/lib/supabase', () => ({ getSupabase: () => ({ from: () => chain }) }));

import { getNewsBySlug, getNews } from '@/lib/content';

beforeEach(() => { calls.length = 0; });

describe('accès au contenu', () => {
  it('refuse un slug mal formé sans interroger la base', async () => {
    expect(await getNewsBySlug("x'; drop table news_items;--")).toBeNull();
    expect(await getNewsBySlug('../etc')).toBeNull();
    expect(calls).toHaveLength(0);
  });
  it('filtre explicitement sur le statut « published »', async () => {
    await getNewsBySlug('mon-article');
    expect(calls).toContain('status=published');
    calls.length = 0;
    await getNews();
    expect(calls).toContain('status=published');
  });
});
