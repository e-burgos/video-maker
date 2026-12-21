import type { MediaAsset, Timeline, TimelineBumpers } from '@video-maker/timeline-core';

const BUMPER_EDGES = ['intro', 'outro'] as const;

function bumperLogoAssetIds(bumpers: TimelineBumpers | undefined): string[] {
  return BUMPER_EDGES.flatMap((edge) => {
    const assetId = bumpers?.[edge]?.logoAssetId;
    return assetId === undefined ? [] : [assetId];
  });
}

function withBumperLogoAssets(
  assets: readonly MediaAsset[],
  bumpers: TimelineBumpers | undefined,
  previousAssets: readonly MediaAsset[],
): MediaAsset[] {
  const missing = bumperLogoAssetIds(bumpers)
    .filter((assetId) => !assets.some((asset) => asset.id === assetId))
    .flatMap((assetId) => previousAssets.filter((asset) => asset.id === assetId));
  const unique = missing.filter(
    (asset, index) => missing.findIndex((candidate) => candidate.id === asset.id) === index,
  );
  return [...assets, ...unique];
}

function withAsset(assets: readonly MediaAsset[], asset: MediaAsset | undefined): MediaAsset[] {
  if (asset === undefined || assets.some((candidate) => candidate.id === asset.id)) {
    return [...assets];
  }
  return [...assets, asset];
}

function removedWatermark(timeline: Timeline, previous: Timeline): boolean {
  const offered = timeline.logo?.assetId;
  return previous.logo === undefined && offered !== undefined && previous.assets.some((asset) => asset.id === offered);
}

function preservedLogo(
  timeline: Timeline,
  previous: Timeline,
  projectLogos: readonly MediaAsset[],
): { readonly logo: Timeline['logo']; readonly asset: MediaAsset | undefined } {
  const previousLogo = previous.logo;
  if (previousLogo === undefined) {
    return { logo: removedWatermark(timeline, previous) ? undefined : timeline.logo, asset: undefined };
  }
  if (timeline.assets.some((asset) => asset.id === previousLogo.assetId)) {
    return { logo: previousLogo, asset: undefined };
  }
  const projectLogo = projectLogos.find((asset) => asset.id === previousLogo.assetId);
  return projectLogo === undefined ? { logo: timeline.logo, asset: undefined } : { logo: previousLogo, asset: projectLogo };
}

function withoutLogoLayer(timeline: Timeline): Timeline {
  const copy = { ...timeline };
  delete copy.logo;
  return copy;
}

export function preserveBrandDecisions(
  timeline: Timeline,
  previous: Timeline | null,
  projectLogos: readonly MediaAsset[] = [],
): Timeline {
  if (previous === null) {
    return timeline;
  }

  const { logo, asset } = preservedLogo(timeline, previous, projectLogos);
  const bumpers = previous.bumpers ?? timeline.bumpers;
  return {
    ...withoutLogoLayer(timeline),
    assets: withBumperLogoAssets(withAsset(timeline.assets, asset), bumpers, previous.assets),
    ...(logo === undefined ? {} : { logo }),
    ...(bumpers === undefined ? {} : { bumpers }),
  };
}
