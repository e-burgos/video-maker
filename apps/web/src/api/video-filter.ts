import { projectDisplayName } from './humanize-slug';
import type { ProjectSummary } from './render-api-types';

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/gu, '')
    .toLowerCase()
    .trim();
}

export function matchesVideoQuery(video: ProjectSummary, query: string): boolean {
  const needle = normalize(query);
  if (needle === '') {
    return true;
  }
  return normalize(projectDisplayName(video)).includes(needle) || normalize(video.slug).includes(needle);
}

export function filterVideosByQuery(videos: readonly ProjectSummary[], query: string): ProjectSummary[] {
  return videos.filter((video) => matchesVideoQuery(video, query));
}

export const UNASSIGNED_FOLDER = 'unassigned';
