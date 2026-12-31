import { useCallback } from 'react';

import { projectModeOf } from '../../api/project-mode';
import { useRenderApi } from '../../api/render-api-context';
import type { Job, MontageJob } from '../../api/render-api-types';
import { useAsyncResource } from '../../hooks/use-async-resource';
import { useT } from '../../i18n/language-context';
import { MontageJobPanel } from '../montage-job-panel';
import { MontageTrigger } from '../montage-trigger';
import { LoadingState } from '../ui/status-states';
import { PieceTypePicker } from './piece-type-picker';

export type MontageTabProps = {
  slug: string;
  montageJobId: string | null;
  onMontageCreated: (job: MontageJob) => void;
  onMontageSucceeded: () => void;
  onMontageRetried: (job: Job) => void;
};

export function MontageTab({
  slug,
  montageJobId,
  onMontageCreated,
  onMontageSucceeded,
  onMontageRetried,
}: MontageTabProps) {
  const t = useT();
  const client = useRenderApi();
  const project = useAsyncResource(
    useCallback(() => client.getProject(slug), [client, slug]),
    `montage-tab:${slug}`,
  );

  if (project.status === 'loading') {
    return <LoadingState message={t('projectMode.loading')} />;
  }

  if (project.data !== null && projectModeOf(project.data) === 'generative') {
    return <PieceTypePicker slug={slug} initial={project.data.pieceType ?? null} />;
  }

  return (
    <>
      <MontageTrigger slug={slug} onCreated={onMontageCreated} />
      <MontageJobPanel jobId={montageJobId} onSucceeded={onMontageSucceeded} onRetried={onMontageRetried} />
    </>
  );
}
