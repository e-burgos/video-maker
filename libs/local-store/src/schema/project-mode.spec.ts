import { describe, expect, it } from 'vitest';

import { PROJECT_MODES, usesStoryboardPipeline } from './project-mode';

describe('project modes', () => {
  it('lists footage, motion and 3d', () => {
    expect([...PROJECT_MODES]).toEqual(['footage', 'motion', '3d']);
  });

  it('uses the storyboard pipeline for motion and 3d only', () => {
    expect(usesStoryboardPipeline('motion')).toBe(true);
    expect(usesStoryboardPipeline('3d')).toBe(true);
    expect(usesStoryboardPipeline('footage')).toBe(false);
    expect(usesStoryboardPipeline(undefined)).toBe(false);
  });
});
