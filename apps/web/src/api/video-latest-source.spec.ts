import { describe, expect, it, vi } from 'vitest';

import { loadUpdatedAtBySlug, loadVideoLatestSource } from './video-latest-source';
import type { RenderApiClient } from './render-api-client';

function clientWith(overrides: Partial<RenderApiClient>): RenderApiClient {
  return {
    listGenerated: vi.fn().mockResolvedValue({ slug: 'demo', roots: [], files: [] }),
    listAssets: vi.fn().mockResolvedValue({ slug: 'demo', source: 'catalog', assets: [], probeFailures: [] }),
    ...overrides,
  } as unknown as RenderApiClient;
}

describe('loadVideoLatestSource', () => {
  it('prefers the newest rendered deliverable over any raw asset', async () => {
    const client = clientWith({
      listGenerated: vi.fn().mockResolvedValue({
        slug: 'demo',
        roots: ['out'],
        files: [
          { path: 'out/take-1.mp4', sizeBytes: 10, modifiedAtMs: 1000 },
          { path: 'out/take-2.mp4', sizeBytes: 10, modifiedAtMs: 2000 },
        ],
      }),
    });

    expect(await loadVideoLatestSource(client, 'demo')).toEqual({ path: 'out/take-2.mp4', modifiedAtMs: 2000 });
    expect(client.listAssets).not.toHaveBeenCalled();
  });

  it('falls back to the first A-roll asset when nothing rendered yet', async () => {
    const client = clientWith({
      listAssets: vi.fn().mockResolvedValue({
        slug: 'demo',
        source: 'catalog',
        assets: [
          { path: 'raw/broll/clip.mp4', role: 'broll', fingerprint: { sizeBytes: 1, modifiedAtMs: 500 }, media: null },
          { path: 'raw/aroll/clip.mp4', role: 'aroll', fingerprint: { sizeBytes: 1, modifiedAtMs: 700 }, media: null },
        ],
        probeFailures: [],
      }),
    });

    expect(await loadVideoLatestSource(client, 'demo')).toEqual({ path: 'raw/aroll/clip.mp4', modifiedAtMs: 700 });
  });

  it('resolves to no source when there is nothing to show', async () => {
    expect(await loadVideoLatestSource(clientWith({}), 'demo')).toBeNull();
  });
});

describe('loadUpdatedAtBySlug', () => {
  it('maps each slug to its latest modification and degrades to null when one fails', async () => {
    const listGenerated = vi.fn().mockImplementation(async (slug: string) => {
      if (slug === 'broken') {
        throw new Error('down');
      }
      return { slug, roots: ['out'], files: [{ path: 'out/final.mp4', sizeBytes: 1, modifiedAtMs: 1234 }] };
    });

    const map = await loadUpdatedAtBySlug(clientWith({ listGenerated }), ['ok', 'broken']);

    expect(map).toEqual({ ok: 1234, broken: null });
  });
});
