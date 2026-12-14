import { locateBrand, readManifest } from '../brands/brand-library';
import type { StoreConfig } from '../config/store-config';
import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { PipelineStageError } from '../errors/pipeline-stage-error';
import { resolvePublishChannel } from './resolve-publish-channel';
import type { BrandPublishTarget, ResolvedPublishChannel } from './resolve-publish-channel';
import { readProjectChannels } from './youtube-channel-registry';
import type { YoutubeOAuth } from './youtube-oauth';

const UNREADABLE_BRAND_CODES: readonly string[] = ['BRAND_UNKNOWN', 'INVALID_INPUT', 'BRAND_MANIFEST_INVALID'];

async function readBrandChannel(deps: RenderApiDependencies, store: StoreConfig, brandId: string): Promise<string | null> {
  try {
    const manifest = await readManifest(deps, await locateBrand(deps, store, brandId));
    return manifest.publish?.youtube?.channel ?? null;
  } catch (cause) {
    if (cause instanceof PipelineStageError && UNREADABLE_BRAND_CODES.includes(cause.code)) {
      return null;
    }
    throw cause;
  }
}

export async function readBrandPublishTarget(
  deps: RenderApiDependencies,
  store: StoreConfig,
  slug: string,
): Promise<BrandPublishTarget | null> {
  const brandId = deps.localStore.projects.get(slug)?.brand ?? null;
  return brandId === null ? null : { id: brandId, channel: await readBrandChannel(deps, store, brandId) };
}

export async function resolveProjectPublishChannel(
  deps: RenderApiDependencies,
  store: StoreConfig,
  oauth: Pick<YoutubeOAuth, 'registry'>,
  slug: string,
  requestedChannel: string | null,
): Promise<ResolvedPublishChannel> {
  const { channels } = await oauth.registry();
  return resolvePublishChannel({
    slug,
    channels,
    requestedChannel,
    projectChannelId: readProjectChannels(deps.localStore.settings)[slug] ?? null,
    brand: await readBrandPublishTarget(deps, store, slug),
  });
}
