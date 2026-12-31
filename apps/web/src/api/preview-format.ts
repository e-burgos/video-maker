import type { OutputPreset, Timeline } from '@video-maker/timeline-core';
import { defaultFormat, safeZoneFor } from '@video-maker/timeline-core';

export const PREVIEW_PRESETS = ['reels-9x16', 'linkedin-4x5', 'linkedin-1x1', 'youtube-16x9'] as const satisfies readonly OutputPreset[];

export type PreviewPreset = (typeof PREVIEW_PRESETS)[number];

export function previewPresetFor(timeline: Timeline): PreviewPreset {
  const preset = timeline.format.preset;
  return (PREVIEW_PRESETS as readonly OutputPreset[]).includes(preset) ? (preset as PreviewPreset) : 'reels-9x16';
}

export function previewFormat(timeline: Timeline, preset: PreviewPreset): Timeline {
  if (timeline.format.preset === preset) {
    return timeline;
  }

  const format = defaultFormat(preset);

  return { ...timeline, format, safeZone: safeZoneFor(format) };
}
