import type { RenderJobListing, RenderJobSummary } from './render-api-types';
import type { RenderDelivery } from './workspace-panel';

export type WorkspaceDeliveryRow = {
  path: string;
  timestampMs: number;
  rendering: boolean;
  fromJob: boolean;
};

const IN_PROGRESS_STATES: ReadonlySet<RenderJobSummary['state']> = new Set(['queued', 'running']);

function isRenderInProgress(job: RenderJobSummary): boolean {
  return job.kind === 'render' && !job.sample && IN_PROGRESS_STATES.has(job.state);
}

export function workspaceDeliveryRows(
  deliveries: readonly RenderDelivery[],
  listing: RenderJobListing | null,
): WorkspaceDeliveryRow[] {
  const inProgress = (listing?.jobs ?? []).filter(isRenderInProgress).map(
    (job): WorkspaceDeliveryRow => ({
      path: `out/${job.id}.mp4`,
      timestampMs: Date.parse(job.startedAt ?? job.createdAt),
      rendering: true,
      fromJob: true,
    }),
  );
  const ready = deliveries.map(
    (delivery): WorkspaceDeliveryRow => ({
      path: delivery.path,
      timestampMs: delivery.timestampMs,
      rendering: false,
      fromJob: delivery.job !== null,
    }),
  );
  return [...inProgress, ...ready];
}
