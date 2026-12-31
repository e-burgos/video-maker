import { UNASSIGNED_FOLDER } from './video-filter';
import { placementFor } from './video-grouping';
import type { VideoGroup } from './video-grouping';
import type { ProjectSummary, VideoFolder, VideoOrganization, VideoPlacement } from './render-api-types';
import type { UpdatedAtBySlug } from './video-latest-source';

export type FolderRow = {
  id: string;
  folder: VideoFolder | null;
  categoryNames: string[];
  videoCount: number;
  updatedAtMs: number | null;
};

export type VideoRow = {
  video: ProjectSummary;
  placement: VideoPlacement;
  folderId: string;
  folderName: string | null;
  categoryName: string | null;
  updatedAtMs: number | null;
};

export function latestOf(values: readonly (number | null | undefined)[]): number | null {
  const present = values.filter((value): value is number => typeof value === 'number');
  return present.length === 0 ? null : Math.max(...present);
}

export function folderRowsOf(groups: readonly VideoGroup[], updatedAt: UpdatedAtBySlug): FolderRow[] {
  return groups.map((group) => ({
    id: group.folder?.id ?? UNASSIGNED_FOLDER,
    folder: group.folder,
    categoryNames: group.folder?.categories.map((category) => category.name) ?? [],
    videoCount: group.total,
    updatedAtMs: latestOf(
      group.buckets.flatMap((bucket) => bucket.videos.map((video) => updatedAt[video.slug])),
    ),
  }));
}

function categoryNameOf(folder: VideoFolder | null, placement: VideoPlacement): string | null {
  return folder?.categories.find((category) => category.id === placement.categoryId)?.name ?? null;
}

export function videoRowOf(
  video: ProjectSummary,
  organization: VideoOrganization,
  updatedAt: UpdatedAtBySlug,
): VideoRow {
  const placement = placementFor(organization, video.slug);
  const folder = organization.folders.find((candidate) => candidate.id === placement.folderId) ?? null;
  return {
    video,
    placement,
    folderId: folder?.id ?? UNASSIGNED_FOLDER,
    folderName: folder?.name ?? null,
    categoryName: categoryNameOf(folder, placement),
    updatedAtMs: updatedAt[video.slug] ?? null,
  };
}

export function videoRowsOf(
  videos: readonly ProjectSummary[],
  organization: VideoOrganization,
  updatedAt: UpdatedAtBySlug,
): VideoRow[] {
  return videos.map((video) => videoRowOf(video, organization, updatedAt));
}

export function videosOfFolder(
  videos: readonly ProjectSummary[],
  organization: VideoOrganization,
  folderId: string,
): ProjectSummary[] {
  const target = folderId === UNASSIGNED_FOLDER ? null : folderId;
  return videos.filter((video) => placementFor(organization, video.slug).folderId === target);
}

export type FolderVideoFilter = {
  categoryId: string | null;
  showArchived: boolean;
};

export function filterFolderRows(rows: readonly VideoRow[], filter: FolderVideoFilter): VideoRow[] {
  return rows.filter(
    (row) =>
      (filter.showArchived || !row.placement.archived) &&
      (filter.categoryId === null || row.placement.categoryId === filter.categoryId),
  );
}

export function categoryCounts(rows: readonly VideoRow[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const row of rows) {
    if (row.placement.categoryId !== null && !row.placement.archived) {
      counts[row.placement.categoryId] = (counts[row.placement.categoryId] ?? 0) + 1;
    }
  }
  return counts;
}

export function categorySummary(names: readonly string[], max: number): { visible: string[]; hidden: number } {
  return { visible: names.slice(0, max), hidden: Math.max(0, names.length - max) };
}
