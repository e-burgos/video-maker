import { CHANNEL_LEVEL_MIN_DB } from '../schemas/audio-mix-plan.schema';
import type { AudioMixPlan, ChannelLevels } from '../schemas/audio-mix-plan.schema';
import type { Timeline } from '../schemas/timeline.schema';
import type { AssetId, Lufs } from '../types/units';
import { DEFAULT_VIDEO_SOUND_TARGET_LUFS } from './video-sound-normalization';

export function isChannelSilenced(levelDb: number): boolean {
  return levelDb <= CHANNEL_LEVEL_MIN_DB;
}

export const NEUTRAL_CHANNEL_LEVELS: ChannelLevels = { voiceDb: 0, musicDb: 0, videosDb: 0 };

export function resolveChannelLevels(plan: Pick<AudioMixPlan, 'levels'>): ChannelLevels {
  return { ...NEUTRAL_CHANNEL_LEVELS, ...plan.levels };
}

export function resolveVideoSoundTargetLufs(plan: Pick<AudioMixPlan, 'videos'>): Lufs {
  return plan.videos?.targetLufs ?? DEFAULT_VIDEO_SOUND_TARGET_LUFS;
}

export function measuredVideoSoundLufs(plan: Pick<AudioMixPlan, 'videos'>, assetId: AssetId): Lufs | undefined {
  return plan.videos?.measuredLufs?.[assetId];
}

export function soundingVideoAssetIds(timeline: Timeline): ReadonlySet<AssetId> {
  const soundingAssetIds = timeline.assets
    .filter((asset) => asset.kind === 'video' && asset.hasAudio === true)
    .map((asset) => asset.id);

  return new Set(
    [...timeline.tracks.aroll, ...timeline.tracks.broll]
      .filter((clip) => clip.muted === false && soundingAssetIds.includes(clip.assetId))
      .map((clip) => clip.assetId),
  );
}

export function withMeasuredVideoSound(timeline: Timeline, measured: ReadonlyMap<AssetId, Lufs>): Timeline {
  if (measured.size === 0) {
    return timeline;
  }
  const videos = timeline.audioMix.videos;

  return {
    ...timeline,
    audioMix: {
      ...timeline.audioMix,
      videos: {
        targetLufs: resolveVideoSoundTargetLufs(timeline.audioMix),
        measuredLufs: { ...videos?.measuredLufs, ...Object.fromEntries(measured) },
      },
    },
  };
}

export function videoAssetsMissingSoundMeasurement(timeline: Timeline): AssetId[] {
  return [...soundingVideoAssetIds(timeline)].filter(
    (assetId) => measuredVideoSoundLufs(timeline.audioMix, assetId) === undefined,
  );
}
