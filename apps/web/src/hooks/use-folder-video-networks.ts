import { useCallback, useMemo } from 'react';

import { destinationNetworksBySlug } from '../api/network-filter';
import { useRenderApi } from '../api/render-api-context';
import type { VideoRow } from '../api/video-table-rows';
import type { PublishableVideo, SocialNetwork } from '../api/social-types';
import { useAsyncResource } from './use-async-resource';

export type RowNetworks = (row: VideoRow) => readonly SocialNetwork[];

export function useFolderVideoNetworks(folderId: string | null): { networksOf: RowNetworks; reload: () => void } {
  const client = useRenderApi();
  const load = useCallback(
    () => (folderId === null ? Promise.resolve<PublishableVideo[]>([]) : client.listPublishableVideos(folderId)),
    [client, folderId],
  );
  const videos = useAsyncResource<PublishableVideo[]>(load, `folder-video-networks-${folderId ?? 'none'}`);
  const scheduled = useMemo(() => destinationNetworksBySlug(videos.data ?? []), [videos.data]);
  const networksOf = useCallback<RowNetworks>(
    (row) => [...new Set([...(row.video.targetNetworks ?? []), ...(scheduled.get(row.video.slug) ?? [])])],
    [scheduled],
  );
  return { networksOf, reload: videos.reload };
}
