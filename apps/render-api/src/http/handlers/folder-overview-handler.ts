import type { RenderApiDependencies } from '../../deps/render-api-dependencies';
import { PipelineStageError } from '../../errors/pipeline-stage-error';
import { findFolder } from '../../store/organization';
import { JSON_CONTENT_TYPE } from '../http-message';
import type { HttpResponse } from '../http-message';
import type { RouteParams } from '../router';

const RECENT_LIMIT = 6;

type LocalStore = RenderApiDependencies['localStore'];

interface FolderVideo {
  readonly slug: string;
  readonly title: string | null;
  readonly brand: string | null;
  readonly mode: string;
  readonly categoryId: string | null;
  readonly updatedAt: string;
}

function folderVideos(store: LocalStore, folderId: string): readonly FolderVideo[] {
  const placements = store.organization.getOrganization().videos;
  return store.projects
    .list()
    .filter((project) => {
      const placement = placements[project.slug];
      return placement !== undefined && placement.folderId === folderId && !placement.archived;
    })
    .map((project) => ({
      slug: project.slug,
      title: project.title,
      brand: project.brand,
      mode: project.mode,
      categoryId: placements[project.slug]?.categoryId ?? null,
      updatedAt: project.updatedAt,
    }));
}

function countBy<T>(items: readonly T[], key: (item: T) => string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items) {
    const value = key(item);
    counts[value] = (counts[value] ?? 0) + 1;
  }
  return counts;
}

function youtubeSummary(store: LocalStore, videos: readonly FolderVideo[], nowIso: string) {
  const slugs = new Set(videos.map((video) => video.slug));
  const titles = new Map(videos.map((video) => [video.slug, video.title]));
  const publications = videos.flatMap((video) => store.publications.listByProject(video.slug));
  const published = publications
    .filter((publication) => publication.status === 'published' && publication.url !== null)
    .sort((a, b) => (b.publishedAt ?? b.createdAt).localeCompare(a.publishedAt ?? a.createdAt));
  const scheduled = publications
    .filter((publication) => publication.publishAt !== null && publication.publishAt > nowIso)
    .map((publication) => ({ slug: publication.slug, title: publication.title, at: publication.publishAt }));
  const queued = store.publishQueue
    .list()
    .filter((item) => slugs.has(item.slug) && item.status !== 'published')
    .map((item) => ({ slug: item.slug, title: titles.get(item.slug) ?? item.slug, status: item.status }));

  return {
    publishedCount: new Set(published.map((publication) => publication.slug)).size,
    recent: published.slice(0, RECENT_LIMIT).map((publication) => ({
      slug: publication.slug,
      title: publication.title,
      url: publication.url,
      publishedAt: publication.publishedAt ?? publication.createdAt,
    })),
    scheduled,
    queued,
  };
}

function videoTitleOf(store: LocalStore, slug: string): string {
  return store.projects.list().find((project) => project.slug === slug)?.title ?? slug;
}

function activeScheduleOf(store: LocalStore, pieceId: string) {
  return store.socialSchedule.listForPiece(pieceId).find((item) => item.status !== 'cancelled') ?? null;
}

function socialSummary(store: LocalStore, brands: readonly string[], nowIso: string) {
  const brandSet = new Set(brands);
  const pieces = store.socialPieces.list().filter((piece) => brandSet.has(piece.brand));
  const upcoming = store.socialSchedule
    .list({ from: nowIso })
    .filter((item) => brandSet.has(item.brand))
    .slice(0, RECENT_LIMIT)
    .map((item) => ({
      id: item.id,
      brand: item.brand,
      network: item.network,
      pieceId: item.pieceId,
      title:
        pieces.find((piece) => piece.id === item.pieceId)?.title ??
        (item.videoSlug === null ? '' : videoTitleOf(store, item.videoSlug)),
      scheduledAt: item.scheduledAt,
      status: item.status,
    }));
  const connections = store.socialConnections.list();
  const links = store.socialConnections
    .listLinks()
    .filter((link) => brandSet.has(link.brand))
    .map((link) => {
      const connection = connections.find((candidate) => candidate.id === link.connectionId);
      return {
        brand: link.brand,
        network: link.network,
        connectionId: link.connectionId,
        label: connection?.label ?? link.connectionId,
        handle: connection?.handle ?? null,
      };
    });

  return {
    piecesByStatus: countBy(pieces, (piece) => piece.status),
    recentPieces: [...pieces]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, RECENT_LIMIT)
      .map((piece) => {
        const schedule = activeScheduleOf(store, piece.id);
        return {
          id: piece.id,
          title: piece.title,
          brand: piece.brand,
          format: piece.format,
          status: piece.status,
          scheduledAt: schedule?.scheduledAt ?? null,
          scheduleStatus: schedule?.status ?? null,
        };
      }),
    upcoming,
    links,
  };
}

export async function handleFolderOverview(deps: RenderApiDependencies, params: RouteParams): Promise<HttpResponse> {
  const folderId = params.folderId ?? '';
  const store = deps.localStore;
  const folder = findFolder(store.organization.getOrganization(), folderId);
  if (folder === null) {
    throw new PipelineStageError({ code: 'FOLDER_NOT_FOUND', stage: null, resource: folderId });
  }
  const nowIso = new Date().toISOString();
  const videos = folderVideos(store, folderId);
  const brands = folder.brands ?? [];

  return {
    status: 200,
    headers: { 'content-type': JSON_CONTENT_TYPE },
    body: {
      folder,
      videos: {
        total: videos.length,
        byCategory: countBy(videos, (video) => video.categoryId ?? 'none'),
        byMode: countBy(videos, (video) => video.mode),
        recent: [...videos].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, RECENT_LIMIT),
      },
      youtube: youtubeSummary(store, videos, nowIso),
      social: socialSummary(store, brands, nowIso),
    },
  };
}
