import { describe, expect, it } from 'vitest';

import { PROJECT_MODES, usesFootagePipeline, usesStoryboardPipeline } from './project-mode';

describe('project modes', () => {
  it('lists footage, motion, 3d and generative', () => {
    expect([...PROJECT_MODES]).toEqual(['footage', 'motion', '3d', 'generative']);
  });

  it('assembles footage and generative videos from clips with the montage', () => {
    expect(usesFootagePipeline('footage')).toBe(true);
    expect(usesFootagePipeline('generative')).toBe(true);
    expect(usesFootagePipeline(undefined)).toBe(true);
    expect(usesFootagePipeline('motion')).toBe(false);
    expect(usesStoryboardPipeline('generative')).toBe(false);
  });

  it('uses the storyboard pipeline for motion and 3d only', () => {
    expect(usesStoryboardPipeline('motion')).toBe(true);
    expect(usesStoryboardPipeline('3d')).toBe(true);
    expect(usesStoryboardPipeline('footage')).toBe(false);
    expect(usesStoryboardPipeline(undefined)).toBe(false);
  });
});
