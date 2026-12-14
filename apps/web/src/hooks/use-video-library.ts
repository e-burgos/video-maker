import { useCallback, useMemo } from 'react';

import { useRenderApi } from '../api/render-api-context';
import type { ProjectSummary, VideoOrganization } from '../api/render-api-types';
import { useAsyncResource } from './use-async-resource';
import type { AsyncResource } from './use-async-resource';

export type LoadedVideoLibrary = {
  videos: ProjectSummary[];
  organization: VideoOrganization;
};

export type VideoLibrary = {
  videos: AsyncResource<ProjectSummary[]>;
  organization: AsyncResource<VideoOrganization>;
  loaded: LoadedVideoLibrary | null;
  isLoading: boolean;
  existingSlugs: string[];
  reload: () => void;
};

export function useVideoLibrary(): VideoLibrary {
  const client = useRenderApi();
  const loadVideos = useCallback(() => client.listProjects(), [client]);
  const loadOrganization = useCallback(() => client.getOrganization(), [client]);
  const videos = useAsyncResource<ProjectSummary[]>(loadVideos, 'projects');
  const organization = useAsyncResource<VideoOrganization>(loadOrganization, 'organization');

  const videoList = videos.data;
  const organizationData = organization.data;
  const existingSlugs = useMemo(() => videoList?.map((video) => video.slug) ?? [], [videoList]);
  const reloadVideos = videos.reload;
  const reloadOrganization = organization.reload;
  const reload = useCallback(() => {
    reloadVideos();
    reloadOrganization();
  }, [reloadOrganization, reloadVideos]);

  const loaded =
    videos.status === 'ready' && organization.status === 'ready' && videoList !== null && organizationData !== null
      ? { videos: videoList, organization: organizationData }
      : null;

  return {
    videos,
    organization,
    loaded,
    isLoading: videos.status === 'loading' || organization.status === 'loading',
    existingSlugs,
    reload,
  };
}
