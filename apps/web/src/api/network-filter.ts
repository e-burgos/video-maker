import { SOCIAL_NETWORKS } from './social-types';
import type { PublishableVideo, SocialNetwork } from './social-types';

export type NetworkCounts = Readonly<Partial<Record<SocialNetwork, number>>>;

export function countByNetwork(networksPerItem: readonly (readonly SocialNetwork[])[]): NetworkCounts {
  const counts: Partial<Record<SocialNetwork, number>> = {};
  for (const networks of networksPerItem) {
    for (const network of new Set(networks)) {
      counts[network] = (counts[network] ?? 0) + 1;
    }
  }
  return counts;
}

export function presentNetworks(counts: NetworkCounts): SocialNetwork[] {
  return SOCIAL_NETWORKS.filter((network) => (counts[network] ?? 0) > 0);
}

export function matchesNetwork(networks: readonly SocialNetwork[], selected: SocialNetwork | null): boolean {
  return selected === null || networks.includes(selected);
}

export function socialNetworksOf(video: PublishableVideo): SocialNetwork[] {
  return video.targetNetworks.filter((network) => network !== 'youtube');
}

export function videoNetworksOf(video: PublishableVideo): SocialNetwork[] {
  const networks = new Set<SocialNetwork>(video.targetNetworks);
  if (video.youtube !== null) {
    networks.add('youtube');
  }
  return [...networks];
}

export function socialVideoCards(videos: readonly PublishableVideo[], brand: string | null): PublishableVideo[] {
  const newestFirst = [...videos].sort((a, b) => (b.renderedAt ?? '').localeCompare(a.renderedAt ?? ''));
  const bySlug = new Map<string, PublishableVideo>();
  for (const video of newestFirst) {
    if (!bySlug.has(video.slug) && video.brand === brand && videoNetworksOf(video).length > 0) {
      bySlug.set(video.slug, video);
    }
  }
  return [...bySlug.values()];
}

export function destinationNetworksBySlug(videos: readonly PublishableVideo[]): ReadonlyMap<string, readonly SocialNetwork[]> {
  const bySlug = new Map<string, SocialNetwork[]>();
  for (const video of videos) {
    bySlug.set(video.slug, [...new Set([...(bySlug.get(video.slug) ?? []), ...video.targetNetworks])]);
  }
  return bySlug;
}
