import { PipelineStageError } from '../errors/pipeline-stage-error';
import type { ConnectedChannel } from './youtube-channel-registry';

export type PublishChannelSource = 'request' | 'project' | 'brand' | 'default';

export interface BrandPublishTarget {
  readonly id: string;
  readonly channel: string | null;
}

export interface PublishChannelInputs {
  readonly slug: string;
  readonly channels: readonly ConnectedChannel[];
  readonly requestedChannel: string | null;
  readonly projectChannelId: string | null;
  readonly brand: BrandPublishTarget | null;
}

export interface ResolvedPublishChannel {
  readonly channel: ConnectedChannel;
  readonly source: PublishChannelSource;
}

const RESOURCE = 'youtube';

function normalizedHandle(reference: string): string {
  return (reference.startsWith('@') ? reference : `@${reference}`).toLowerCase();
}

export function findConnectedChannel(channels: readonly ConnectedChannel[], reference: string): ConnectedChannel | null {
  const trimmed = reference.trim();
  const byId = channels.find((channel) => channel.id === trimmed);
  if (byId !== undefined) {
    return byId;
  }
  const handle = normalizedHandle(trimmed);
  return channels.find((channel) => channel.handle !== null && channel.handle.toLowerCase() === handle) ?? null;
}

function channelNotConnected(reference: string, hint: string): PipelineStageError {
  return new PipelineStageError({ code: 'YOUTUBE_CHANNEL_NOT_CONNECTED', stage: null, resource: reference, hint });
}

function requireConnected(channels: readonly ConnectedChannel[], reference: string, hint: string): ConnectedChannel {
  const channel = findConnectedChannel(channels, reference);
  if (channel === null) {
    throw channelNotConnected(reference, hint);
  }
  return channel;
}

function nothingConnected(): PipelineStageError {
  return new PipelineStageError({
    code: 'YOUTUBE_NOT_CONNECTED',
    stage: null,
    resource: RESOURCE,
    hint: 'connect a YouTube channel from Settings',
  });
}

function notResolved(inputs: PublishChannelInputs): PipelineStageError {
  const brandHint =
    inputs.brand === null
      ? 'give the video a brand with publish.youtube.channel'
      : `set publish.youtube.channel in the brand ${inputs.brand.id}`;
  return new PipelineStageError({
    code: 'YOUTUBE_CHANNEL_NOT_RESOLVED',
    stage: null,
    resource: inputs.brand?.id ?? inputs.slug,
    hint: `${brandHint}, or choose the channel of the video ${inputs.slug} in the publish dialog`,
  });
}

export function resolvePublishChannel(inputs: PublishChannelInputs): ResolvedPublishChannel {
  const { channels } = inputs;
  if (channels.length === 0) {
    throw nothingConnected();
  }
  if (inputs.requestedChannel !== null) {
    const hint = 'pick one of the channels connected in Settings › YouTube';
    return { channel: requireConnected(channels, inputs.requestedChannel, hint), source: 'request' };
  }
  if (inputs.projectChannelId !== null) {
    const hint = `connect it again in Settings › YouTube or clear the channel chosen for the video ${inputs.slug}`;
    return { channel: requireConnected(channels, inputs.projectChannelId, hint), source: 'project' };
  }
  if (inputs.brand?.channel != null) {
    const hint = `connect ${inputs.brand.channel} in Settings › YouTube with its Google account, or change publish.youtube.channel in the brand ${inputs.brand.id}`;
    return { channel: requireConnected(channels, inputs.brand.channel, hint), source: 'brand' };
  }
  const [onlyChannel] = channels;
  if (channels.length === 1 && onlyChannel !== undefined) {
    return { channel: onlyChannel, source: 'default' };
  }
  throw notResolved(inputs);
}
