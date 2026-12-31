import type { Db, Lufs } from '../types/units';

export const DEFAULT_VIDEO_SOUND_TARGET_LUFS: Lufs = -24;
export const VIDEO_SOUND_NORMALIZATION_MAX_BOOST_DB = 12;
export const VIDEO_SOUND_NORMALIZATION_MAX_CUT_DB = 30;

export function videoSoundNormalizationGainDb(measuredLufs: number | undefined, targetLufs: Lufs): Db {
  if (measuredLufs === undefined || !Number.isFinite(measuredLufs)) {
    return 0;
  }

  return Math.max(
    -VIDEO_SOUND_NORMALIZATION_MAX_CUT_DB,
    Math.min(VIDEO_SOUND_NORMALIZATION_MAX_BOOST_DB, targetLufs - measuredLufs),
  );
}
