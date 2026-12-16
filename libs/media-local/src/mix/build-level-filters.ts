import { isChannelSilenced } from '@video-maker/timeline-core';

import { formatFilterNumber } from './format-filter-number';

export function buildLevelFilters(gainDb: number): string[] {
  if (isChannelSilenced(gainDb)) {
    return ['volume=0'];
  }
  return gainDb === 0 ? [] : [`volume=${formatFilterNumber(gainDb)}dB`];
}
