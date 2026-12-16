import { describe, expect, it } from 'vitest';

import type { RenderJobListing, RenderJobSummary } from './render-api-types';
import { workspaceDeliveryRows } from './workspace-delivery-rows';

function job(id: string, state: RenderJobSummary['state'], sample = false): RenderJobSummary {
  return {
    id,
    kind: 'render',
    slug: 'spot',
    state,
    progress: null,
    errorCode: null,
    createdAt: '2026-12-16T10:00:00.000Z',
    startedAt: '2026-12-16T10:00:01.000Z',
    finishedAt: null,
    sample,
  } as unknown as RenderJobSummary;
}

describe('workspaceDeliveryRows', () => {
  it('pone arriba los renders en curso y deja afuera las muestras', () => {
    const listing: RenderJobListing = {
      slug: 'spot',
      jobs: [job('job-2', 'running'), job('job-3', 'queued', true), job('job-1', 'succeeded')],
    };
    const rows = workspaceDeliveryRows(
      [{ path: 'out/job-1.mp4', finishedAt: '2026-12-16T09:00:00.000Z', timestampMs: 1, job: null }],
      listing,
    );

    expect(rows.map((row) => [row.path, row.rendering])).toEqual([
      ['out/job-2.mp4', true],
      ['out/job-1.mp4', false],
    ]);
  });
});
