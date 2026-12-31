import type { ProjectMode, ProjectSummary } from './render-api-types';

export function projectModeOf(project: Pick<ProjectSummary, 'mode'>): ProjectMode {
  return project.mode ?? 'footage';
}

export function usesStoryboardPipeline(mode: ProjectMode | null | undefined): boolean {
  return mode === 'motion' || mode === '3d';
}

export function projectHref(project: Pick<ProjectSummary, 'slug' | 'mode'>): string {
  const base = `/projects/${encodeURIComponent(project.slug)}`;
  return usesStoryboardPipeline(projectModeOf(project)) ? `${base}/motion` : base;
}
