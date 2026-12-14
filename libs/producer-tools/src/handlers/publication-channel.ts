import type { RenderApiChannelSummary, RenderApiPublishTarget } from '../client/render-api-client';

export interface PublicationTargetFields {
  readonly channel: RenderApiChannelSummary | null;
  readonly channelSource: string | null;
  readonly channelError: string | null;
}

function normalizedHandle(reference: string): string {
  return (reference.startsWith('@') ? reference : `@${reference}`).toLowerCase();
}

function describeTargetError(error: NonNullable<RenderApiPublishTarget['error']>): string {
  return error.hint === undefined ? `${error.code}: ${error.message}` : `${error.code}: ${error.message} (${error.hint})`;
}

export function publicationTarget(target: RenderApiPublishTarget | null): PublicationTargetFields {
  if (target === null) {
    return { channel: null, channelSource: null, channelError: null };
  }
  return {
    channel: target.channel,
    channelSource: target.source,
    channelError: target.error === null ? null : describeTargetError(target.error),
  };
}

export function channelFilter(reference: string | undefined): (channel: RenderApiChannelSummary | null) => boolean {
  if (reference === undefined) {
    return () => true;
  }
  const handle = normalizedHandle(reference.trim());
  return (channel) =>
    channel !== null && (channel.id === reference.trim() || (channel.handle !== null && channel.handle.toLowerCase() === handle));
}
