import type { Lufs } from '@video-maker/timeline-core';
import { videoSoundNormalizationGainDb } from '@video-maker/timeline-core';

import { buildLevelFilters } from './build-level-filters';

export interface VideoSoundChainOptions {
  readonly measuredLufs: number | undefined;
  readonly targetLufs: Lufs;
  readonly levelDb: number;
}

export function buildVideoSoundChain(opts: VideoSoundChainOptions): string[] {
  const normalizationDb = videoSoundNormalizationGainDb(opts.measuredLufs, opts.targetLufs);

  return buildLevelFilters(Math.round((normalizationDb + opts.levelDb) * 100) / 100);
}
