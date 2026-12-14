import type { StoreConfig } from '../../config/store-config';
import type { RenderApiDependencies } from '../../deps/render-api-dependencies';
import { PipelineStageError } from '../../errors/pipeline-stage-error';
import type { RenderApiErrorPayload } from '../../errors/render-api-error';
import { toErrorPayload } from '../../errors/to-error-payload';
import { assertValidProjectSlug, resolveExistingProject } from '../../store/project-scope';
import { findConnectedChannel, resolvePublishChannel } from '../../youtube/resolve-publish-channel';
import type { BrandPublishTarget, PublishChannelSource } from '../../youtube/resolve-publish-channel';
import { readBrandPublishTarget } from '../../youtube/resolve-project-publish-channel';
import { channelSummary, readProjectChannels, setProjectChannel } from '../../youtube/youtube-channel-registry';
import type { ChannelSummary } from '../../youtube/youtube-channel-registry';
import { JSON_CONTENT_TYPE } from '../http-message';
import type { HttpRequestLine, HttpResponse } from '../http-message';
import { readJsonObjectBody } from '../read-json-object-body';
import type { RenderApiRuntime } from '../render-api-runtime';
import type { RouteParams } from '../router';

export interface PublishChannelBody {
  readonly channel: ChannelSummary | null;
  readonly source: PublishChannelSource | null;
  readonly error: RenderApiErrorPayload | null;
  readonly projectChannelId: string | null;
  readonly brand: BrandPublishTarget | null;
}

const QUERY_PARSE_BASE = 'http://render-api.local';

function jsonResponse(status: number, body: unknown): HttpResponse {
  return { status, headers: { 'content-type': JSON_CONTENT_TYPE }, body };
}

export function channelIdFromQuery(request: HttpRequestLine): string | null {
  const value = new URL(request.path, QUERY_PARSE_BASE).searchParams.get('channelId')?.trim() ?? '';
  return value === '' ? null : value;
}

export function parseChannelIdField(value: unknown): string | null {
  if (value === undefined || value === null) {
    return null;
  }
  if (typeof value !== 'string' || value.trim() === '') {
    throw new PipelineStageError({
      code: 'INVALID_INPUT',
      stage: null,
      resource: 'channelId',
      expected: 'the id (UC…) or the handle (@…) of a connected YouTube channel, or null',
    });
  }
  return value.trim();
}

export async function describeProjectChannel(
  deps: RenderApiDependencies,
  store: StoreConfig,
  runtime: RenderApiRuntime,
  slug: string,
  requestedChannel: string | null,
): Promise<PublishChannelBody> {
  const { channels } = await runtime.youtube.oauth.registry();
  const projectChannelId = readProjectChannels(deps.localStore.settings)[slug] ?? null;
  const brand = await readBrandPublishTarget(deps, store, slug);
  try {
    const resolved = resolvePublishChannel({ slug, channels, requestedChannel, projectChannelId, brand });
    return { channel: channelSummary(resolved.channel), source: resolved.source, error: null, projectChannelId, brand };
  } catch (cause) {
    return { channel: null, source: null, error: toErrorPayload(cause), projectChannelId, brand };
  }
}

export async function handleListYoutubeChannels(runtime: RenderApiRuntime): Promise<HttpResponse> {
  const { channels, defaultChannelId } = await runtime.youtube.oauth.registry();
  return jsonResponse(200, { channels, defaultChannelId });
}

export async function handleDisconnectYoutubeChannel(runtime: RenderApiRuntime, params: RouteParams): Promise<HttpResponse> {
  await runtime.youtube.oauth.disconnect(params.channelId ?? '');
  return { status: 204, headers: {}, body: undefined };
}

export async function handleSetDefaultYoutubeChannel(runtime: RenderApiRuntime, params: RouteParams): Promise<HttpResponse> {
  return jsonResponse(200, await runtime.youtube.oauth.setDefaultChannel(params.channelId ?? ''));
}

export async function handleGetProjectYoutubeChannel(
  deps: RenderApiDependencies,
  store: StoreConfig,
  params: RouteParams,
  runtime: RenderApiRuntime,
): Promise<HttpResponse> {
  const slug = params.slug ?? '';
  assertValidProjectSlug(slug);
  await resolveExistingProject(deps, store, slug);
  return jsonResponse(200, await describeProjectChannel(deps, store, runtime, slug, null));
}

export async function handlePutProjectYoutubeChannel(
  deps: RenderApiDependencies,
  store: StoreConfig,
  params: RouteParams,
  request: HttpRequestLine,
  runtime: RenderApiRuntime,
): Promise<HttpResponse> {
  const slug = params.slug ?? '';
  assertValidProjectSlug(slug);
  await resolveExistingProject(deps, store, slug);
  const requested = parseChannelIdField((await readJsonObjectBody(request)).channelId);
  if (requested === null) {
    setProjectChannel(deps.localStore.settings, slug, null);
    return jsonResponse(200, await describeProjectChannel(deps, store, runtime, slug, null));
  }
  const { channels } = await runtime.youtube.oauth.registry();
  const channel = findConnectedChannel(channels, requested);
  if (channel === null) {
    throw new PipelineStageError({
      code: 'YOUTUBE_CHANNEL_NOT_CONNECTED',
      stage: null,
      resource: requested,
      hint: 'pick one of the channels connected in Settings › YouTube',
    });
  }
  setProjectChannel(deps.localStore.settings, slug, channel.id);
  return jsonResponse(200, await describeProjectChannel(deps, store, runtime, slug, null));
}
