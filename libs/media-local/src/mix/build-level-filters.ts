import { formatFilterNumber } from './format-filter-number';

export function buildLevelFilters(gainDb: number): string[] {
  return gainDb === 0 ? [] : [`volume=${formatFilterNumber(gainDb)}dB`];
}
