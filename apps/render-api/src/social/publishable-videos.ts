import { resolveMediaProject } from '@video-maker/auto-montage';
import type { ProjectMode, PublicationRecord, PublishQueueRecord, SocialNetwork, SocialScheduleRecord } from '@video-maker/local-store';
import { join } from 'node:path/posix';

import type { StoreConfig } from '../config/store-config';
import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { PipelineStageError } from '../errors/pipeline-stage-error';
import { isPublishCandidate, listPublishFiles } from '../http/handlers/youtube-publish-handler';
import type { SampleFileClassifier } from '../jobs/sample-files';
import { networksOf, placementsForVideo } from './video-placements';
import type { VideoPlacementOption } from './video-placements';

export interface PublishableVideo {
  readonly slug: string;
  readonly title: string;
  readonly mode: ProjectMode;
  readonly brand: string | null;
  readonly file: string;
  readonly width: number;
  readonly height: number;
  readonly durationSec: number;
  readonly renderedAt: string;
  readonly networks: readonly SocialNetwork[];
  readonly placements: readonly VideoPlacementOption[];
  readonly targetNetworks: readonly SocialNetwork[];
  readonly scheduleStatus: VideoScheduleStatus;
  readonly youtube: YoutubeVideoState | null;
}

export type VideoScheduleStatus = 'published' | 'scheduled' | 'unscheduled';

export type YoutubeVideoStatus = 'published' | 'scheduled' | 'uploading' | 'queued' | 'failed';

export interface YoutubeVideoState {
  readonly status: YoutubeVideoStatus;
  readonly at: string | null;
  readonly url: string | null;
}

export interface VideoDestination {
  readonly targetNetworks: readonly SocialNetwork[];
  readonly scheduleStatus: VideoScheduleStatus;
  readonly youtube: YoutubeVideoState | null;
}

const WAITING_QUEUE_STATUSES: ReadonlySet<PublishQueueRecord['status']> = new Set(['queued', 'publishing']);

function publicationState(publication: PublicationRecord, nowIso: string): YoutubeVideoState {
  if (publication.status === 'uploading') {
    return { status: 'uploading', at: publication.publishAt, url: publication.url };
  }
  if (publication.publishAt !== null && publication.publishAt > nowIso) {
    return { status: 'scheduled', at: publication.publishAt, url: publication.url };
  }
  return { status: 'published', at: publication.publishAt ?? publication.publishedAt, url: publication.url };
}

function queueState(item: PublishQueueRecord): YoutubeVideoState {
  return {
    status: item.status === 'failed' ? 'failed' : 'queued',
    at: item.metadata.publishAt ?? null,
    url: item.url,
  };
}

export function youtubeVideoState(
  publications: readonly PublicationRecord[],
  queueItems: readonly PublishQueueRecord[],
  nowIso: string,
): YoutubeVideoState | null {
  const live = publications
    .filter((publication) => publication.platform === 'youtube' && publication.status !== 'failed')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const latest = live[0];
  if (latest !== undefined) {
    return publicationState(latest, nowIso);
  }
  const waiting = queueItems.find((item) => WAITING_QUEUE_STATUSES.has(item.status));
  if (waiting !== undefined) {
    return queueState(waiting);
  }
  const failed = queueItems.find((item) => item.status === 'failed');
  return failed === undefined ? null : queueState(failed);
}

export function videoDestination(
  declared: readonly SocialNetwork[],
  scheduleItems: readonly SocialScheduleRecord[],
  youtube: YoutubeVideoState | null,
): VideoDestination {
  const live = scheduleItems.filter((item) => item.status !== 'cancelled');
  const networks = new Set<SocialNetwork>([...declared, ...live.map((item) => item.network)]);
  if (youtube !== null) {
    networks.add('youtube');
  }
  const scheduleStatus: VideoScheduleStatus = live.some((item) => item.status === 'published')
    ? 'published'
    : live.length > 0
      ? 'scheduled'
      : 'unscheduled';
  return { targetNetworks: [...networks], scheduleStatus, youtube };
}

function youtubeStateOf(deps: RenderApiDependencies, slug: string): YoutubeVideoState | null {
  return youtubeVideoState(
    deps.localStore.publications.listByProject(slug),
    deps.localStore.publishQueue.list().filter((item) => item.slug === slug),
    deps.clock.nowIso(),
  );
}

export type SampleClassifierFor = (slug: string) => SampleFileClassifier;

function folderVideoSlugs(
  deps: RenderApiDependencies,
  folderId: string,
): readonly string[] {
  const organization = deps.localStore.organization.getOrganization();
  if (!organization.folders.some((folder) => folder.id === folderId)) {
    throw new PipelineStageError({
      code: 'FOLDER_NOT_FOUND',
      stage: null,
      resource: folderId,
    });
  }
  return Object.entries(organization.videos)
    .filter(
      ([, placement]) => placement.folderId === folderId && !placement.archived,
    )
    .map(([slug]) => slug);
}

async function videosOfProject(
  deps: RenderApiDependencies,
  store: StoreConfig,
  slug: string,
  isSample: SampleFileClassifier,
  folderBrand: string | null,
): Promise<PublishableVideo[]> {
  const record = deps.localStore.projects.get(slug);
  if (record === null) {
    return [];
  }
  const destination = videoDestination(
    record.targetNetworks,
    deps.localStore.socialSchedule.list().filter((item) => item.videoSlug === slug),
    youtubeStateOf(deps, slug),
  );
  const files = await listPublishFiles(
    deps,
    resolveMediaProject(join(store.mediaRoot, slug)),
    isSample,
  );
  return files.map((file) => {
    const placements = placementsForVideo(
      file.width,
      file.height,
      file.durationSec,
    );
    return {
      slug,
      title: record.title ?? slug,
      mode: record.mode,
      brand: record.brand ?? folderBrand,
      file: file.path,
      width: file.width,
      height: file.height,
      durationSec: file.durationSec,
      renderedAt: file.modifiedAt,
      networks: networksOf(placements),
      placements,
      ...destination,
    };
  });
}

export async function listPublishableVideos(
  deps: RenderApiDependencies,
  store: StoreConfig,
  folderId: string,
  sampleClassifierFor: SampleClassifierFor,
): Promise<readonly PublishableVideo[]> {
  const folder = deps.localStore.organization
    .getOrganization()
    .folders.find((candidate) => candidate.id === folderId);
  const folderBrand = folder?.brands?.[0] ?? null;
  const lists = await Promise.all(
    folderVideoSlugs(deps, folderId).map((slug) =>
      videosOfProject(
        deps,
        store,
        slug,
        sampleClassifierFor(slug),
        folderBrand,
      ),
    ),
  );
  return lists.flat();
}

export async function hasPublishableFile(
  deps: RenderApiDependencies,
  store: StoreConfig,
  slug: string,
  isSample: SampleFileClassifier,
): Promise<boolean> {
  const project = resolveMediaProject(join(store.mediaRoot, slug));
  const entries = (await deps.storage.listDirectory(project.outDir)) ?? [];
  return entries.some((entry) => isPublishCandidate(entry, isSample));
}
