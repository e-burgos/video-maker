import type { MediaProject } from '@video-maker/auto-montage';
import { toAbsolutePath } from '@video-maker/auto-montage';
import type { AssetId, Timeline } from '@video-maker/timeline-core';
import { videoAssetsMissingSoundMeasurement, withMeasuredVideoSound } from '@video-maker/timeline-core';

import type { MeasureVideoSoundLufsPort } from '../deps/render-api-dependencies';

export async function measureTimelineVideoSound(
  timeline: Timeline,
  project: MediaProject,
  measure: MeasureVideoSoundLufsPort,
): Promise<Timeline> {
  const measured = new Map<AssetId, number>();

  for (const assetId of videoAssetsMissingSoundMeasurement(timeline)) {
    const asset = timeline.assets.find((candidate) => candidate.id === assetId);
    const integratedLufs = asset === undefined ? undefined : await measure(toAbsolutePath(project, asset.path));
    if (integratedLufs !== undefined) {
      measured.set(assetId, integratedLufs);
    }
  }

  return withMeasuredVideoSound(timeline, measured);
}
