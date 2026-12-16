import type { Timeline } from '@video-maker/timeline-core';
import { CHANNEL_LEVEL_MAX_DB, CHANNEL_LEVEL_MIN_DB, resolveChannelLevels } from '@video-maker/timeline-core';

export const MIX_CHANNELS = ['voiceDb', 'musicDb', 'videosDb'] as const;

export type MixChannel = (typeof MIX_CHANNELS)[number];

function clampChannelLevel(gainDb: number): number {
  if (!Number.isFinite(gainDb)) {
    return 0;
  }
  return Math.min(CHANNEL_LEVEL_MAX_DB, Math.max(CHANNEL_LEVEL_MIN_DB, Math.round(gainDb * 2) / 2));
}

export function setChannelLevel(timeline: Timeline, channel: MixChannel, gainDb: number): Timeline {
  const levels = { ...resolveChannelLevels(timeline.audioMix), [channel]: clampChannelLevel(gainDb) };

  return { ...timeline, audioMix: { ...timeline.audioMix, levels } };
}
