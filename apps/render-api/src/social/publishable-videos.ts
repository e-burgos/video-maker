import { resolveMediaProject } from '@video-maker/auto-montage';
import type { SocialNetwork } from '@video-maker/local-store';
import { join } from 'node:path/posix';

import type { StoreConfig } from '../config/store-config';
import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { PipelineStageError } from '../errors/pipeline-stage-error';
import { listPublishFiles } from '../http/handlers/youtube-publish-handler';
import type { SampleFileClassifier } from '../jobs/sample-files';
import { networksOf, placementsForVideo } from './video-placements';
import type { VideoPlacementOption } from './video-placements';

export interface PublishableVideo {
  readonly slug: string;
  readonly title: string;
  readonly brand: string | null;
  readonly file: string;
  readonly width: number;
  readonly height: number;
  readonly durationSec: number;
  readonly renderedAt: string;
  readonly networks: readonly SocialNetwork[];
  readonly placements: readonly VideoPlacementOption[];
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
      brand: record.brand ?? folderBrand,
      file: file.path,
      width: file.width,
      height: file.height,
      durationSec: file.durationSec,
      renderedAt: file.modifiedAt,
      networks: networksOf(placements),
      placements,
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
