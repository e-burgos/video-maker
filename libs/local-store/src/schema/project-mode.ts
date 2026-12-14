export const PROJECT_MODES = ['footage', 'motion', '3d'] as const;

export type ProjectMode = (typeof PROJECT_MODES)[number];

export function usesStoryboardPipeline(mode: ProjectMode | null | undefined): boolean {
  return mode === 'motion' || mode === '3d';
}
