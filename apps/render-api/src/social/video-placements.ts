import type { SocialNetwork } from '@video-maker/local-store';

export const VIDEO_PLACEMENTS = ['reel', 'story', 'feed', 'short', 'video', 'status'] as const;

export type VideoPlacement = (typeof VIDEO_PLACEMENTS)[number];

export interface PlacementRule {
  readonly network: SocialNetwork;
  readonly placement: VideoPlacement;
  readonly minRatio: number;
  readonly maxRatio: number;
  readonly minSec: number;
  readonly maxSec: number;
  readonly minShortSidePx: number;
}

export interface VideoPlacementOption {
  readonly network: SocialNetwork;
  readonly placement: VideoPlacement;
}

const RATIO_9X16 = 9 / 16;
const RATIO_4X5 = 4 / 5;
const RATIO_16X9 = 16 / 9;
const RATIO_1_91 = 1.91;
const RATIO_TOLERANCE = 0.01;
const NO_LIMIT = Number.POSITIVE_INFINITY;

export const PLACEMENT_RULES: readonly PlacementRule[] = [
  { network: 'instagram', placement: 'reel', minRatio: RATIO_9X16, maxRatio: RATIO_1_91, minSec: 3, maxSec: 15 * 60, minShortSidePx: 0 },
  { network: 'instagram', placement: 'story', minRatio: RATIO_9X16, maxRatio: RATIO_4X5, minSec: 3, maxSec: 60, minShortSidePx: 0 },
  { network: 'facebook', placement: 'reel', minRatio: RATIO_9X16, maxRatio: RATIO_16X9, minSec: 3, maxSec: 90, minShortSidePx: 540 },
  { network: 'facebook', placement: 'story', minRatio: RATIO_9X16, maxRatio: RATIO_4X5, minSec: 3, maxSec: 60, minShortSidePx: 0 },
  { network: 'facebook', placement: 'feed', minRatio: RATIO_9X16, maxRatio: RATIO_16X9, minSec: 1, maxSec: 241 * 60, minShortSidePx: 0 },
  { network: 'linkedin', placement: 'feed', minRatio: 1 / 2.4, maxRatio: 2.4, minSec: 3, maxSec: 15 * 60, minShortSidePx: 144 },
  { network: 'youtube', placement: 'short', minRatio: 0, maxRatio: 1, minSec: 1, maxSec: 3 * 60, minShortSidePx: 0 },
  { network: 'youtube', placement: 'video', minRatio: 0, maxRatio: NO_LIMIT, minSec: 1, maxSec: NO_LIMIT, minShortSidePx: 0 },
  { network: 'whatsapp', placement: 'status', minRatio: 0, maxRatio: NO_LIMIT, minSec: 1, maxSec: 90, minShortSidePx: 0 },
  { network: 'google-business', placement: 'feed', minRatio: 0, maxRatio: NO_LIMIT, minSec: 1, maxSec: 30, minShortSidePx: 720 },
];

function fits(rule: PlacementRule, width: number, height: number, durationSec: number): boolean {
  const ratio = width / height;
  return (
    ratio >= rule.minRatio - RATIO_TOLERANCE &&
    ratio <= rule.maxRatio + RATIO_TOLERANCE &&
    durationSec >= rule.minSec &&
    durationSec <= rule.maxSec &&
    Math.min(width, height) >= rule.minShortSidePx
  );
}

export function placementsForVideo(width: number, height: number, durationSec: number): readonly VideoPlacementOption[] {
  const fitting = PLACEMENT_RULES.filter((rule) => fits(rule, width, height, durationSec));
  const isShort = fitting.some((rule) => rule.placement === 'short');
  return fitting
    .filter((rule) => !(isShort && rule.network === 'youtube' && rule.placement === 'video'))
    .map(({ network, placement }) => ({ network, placement }));
}

export function networksOf(placements: readonly VideoPlacementOption[]): readonly SocialNetwork[] {
  return [...new Set(placements.map((option) => option.network))];
}

export function placementFits(option: VideoPlacementOption, width: number, height: number, durationSec: number): boolean {
  return placementsForVideo(width, height, durationSec).some(
    (candidate) => candidate.network === option.network && candidate.placement === option.placement,
  );
}
