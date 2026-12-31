import { newestDeliverable } from './generated-files';
import type { RenderApiClient } from './render-api-client';

export type VideoLatestSource = {
  path: string;
  modifiedAtMs: number;
};

export async function loadVideoLatestSource(
  client: RenderApiClient,
  slug: string,
): Promise<VideoLatestSource | null> {
  const deliverable = newestDeliverable(await client.listGenerated(slug));
  if (deliverable !== null) {
    return { path: deliverable.path, modifiedAtMs: deliverable.modifiedAtMs };
  }

  const assets = await client.listAssets(slug);
  const firstAroll = assets.assets.find((asset) => asset.role === 'aroll');
  return firstAroll === undefined
    ? null
    : { path: firstAroll.path, modifiedAtMs: firstAroll.fingerprint.modifiedAtMs };
}

export type UpdatedAtBySlug = Readonly<Record<string, number | null>>;

export async function loadUpdatedAtBySlug(
  client: RenderApiClient,
  slugs: readonly string[],
): Promise<UpdatedAtBySlug> {
  const entries = await Promise.all(
    slugs.map(async (slug): Promise<[string, number | null]> => {
      try {
        return [slug, (await loadVideoLatestSource(client, slug))?.modifiedAtMs ?? null];
      } catch {
        return [slug, null];
      }
    }),
  );
  return Object.fromEntries(entries);
}
