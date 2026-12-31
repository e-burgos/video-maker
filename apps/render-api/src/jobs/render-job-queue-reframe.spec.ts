import { describe, expect, it } from 'vitest';

import { createCallLog } from '../__fixtures__/call-log';
import { createFakeRenderApiDependencies } from '../__fixtures__/fake-render-api-dependencies';
import type { ReframeVideoInput } from '../deps/render-api-dependencies';
import { createRenderJobQueue } from './render-job-queue';

const PROJECT_ROOT = '/media/demo';

describe('reframe jobs', () => {
  it('makes a new version of a rendered video in the chosen format and reports where it is', async () => {
    const calls: ReframeVideoInput[] = [];
    const deps = createFakeRenderApiDependencies(createCallLog(), {
      reframeVideo: async (input) => {
        calls.push(input);
      },
    });
    deps.localStore.projects.insert('demo', null, 'motion');
    const queue = createRenderJobQueue(deps);

    const job = queue.create({
      kind: 'reframe',
      slug: 'demo',
      projectRoot: PROJECT_ROOT,
      file: 'out/video.mp4',
      preset: 'linkedin-4x5',
      mode: 'fit-blur',
      output: 'video-linkedin-4x5.mp4',
    });
    await queue.whenIdle();

    expect(calls).toEqual([
      {
        path: `${PROJECT_ROOT}/out/video.mp4`,
        outPath: `${PROJECT_ROOT}/out/video-linkedin-4x5.mp4`,
        width: 1080,
        height: 1350,
        mode: 'fit-blur',
        projectRoot: PROJECT_ROOT,
      },
    ]);
    expect(queue.get(job.id)).toMatchObject({
      kind: 'reframe',
      state: 'succeeded',
      report: { source: 'out/video.mp4', path: 'out/video-linkedin-4x5.mp4', preset: 'linkedin-4x5', width: 1080, height: 1350 },
    });
  });

  it('fails the job when ffmpeg fails', async () => {
    const deps = createFakeRenderApiDependencies(createCallLog(), {
      reframeVideo: async () => {
        throw new Error('ffmpeg exited with 1');
      },
    });
    deps.localStore.projects.insert('demo', null, 'footage');
    const queue = createRenderJobQueue(deps);

    const job = queue.create({
      kind: 'reframe',
      slug: 'demo',
      projectRoot: PROJECT_ROOT,
      file: 'out/video.mp4',
      preset: 'linkedin-1x1',
      mode: 'crop',
      output: 'video-linkedin-1x1.mp4',
    });
    await queue.whenIdle();

    expect(queue.get(job.id)?.state).toBe('failed');
  });
});
