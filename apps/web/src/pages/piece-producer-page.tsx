import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { useRenderApi } from '../api/render-api-context';
import type { VideoOrganization } from '../api/render-api-types';
import { ErrorNotice } from '../components/error-notice';
import { PieceProducerChat } from '../components/piece-producer/piece-producer-chat';
import { FIELD_LABEL_CLASS, HINT_TEXT_CLASS } from '../components/ui/cl-controls';
import { SearchSelect } from '../components/ui/search-select';
import { LoadingState } from '../components/ui/status-states';
import { useAsyncResource } from '../hooks/use-async-resource';
import { useT } from '../i18n/language-context';
import { SocialPage } from './social-page';

export function PieceProducerPage() {
  const client = useRenderApi();
  const t = useT();
  const [searchParams, setSearchParams] = useSearchParams();
  const projectId = searchParams.get('project');
  const loadOrganization = useCallback(() => client.getOrganization(), [client]);
  const organization = useAsyncResource<VideoOrganization>(loadOrganization, 'piece-producer-organization');
  const [settled, setSettled] = useState(0);
  const [pieceChanges, setPieceChanges] = useState(0);
  const countPieceChange = useCallback(() => setPieceChanges((count) => count + 1), []);

  const folders = organization.data?.folders ?? [];
  const project = folders.find((folder) => folder.id === projectId) ?? null;
  const brandIds = useMemo(() => project?.brands ?? [], [project]);

  return (
    <section data-testid="piece-producer-page" className="flex h-full min-h-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className={FIELD_LABEL_CLASS}>{t('agenda.project')}</span>
        <div className="w-72">
          <SearchSelect
            testId="piece-producer-project"
            ariaLabel={t('agenda.project')}
            options={folders.map((folder) => ({ value: folder.id, name: folder.name, description: (folder.brands ?? []).join(' · ') }))}
            value={projectId ?? ''}
            onChange={(value) => setSearchParams({ project: value }, { replace: true })}
            placeholder={t('pieceProducer.pickProject')}
            noMatchesMessage={t('search.noMatches')}
          />
        </div>
      </div>

      {organization.status === 'loading' && organization.data === null && <LoadingState message={t('producer.loading')} />}
      {organization.error !== null && <ErrorNotice error={organization.error} onRetry={organization.reload} />}
      {organization.data !== null && project === null && (
        <p data-testid="piece-producer-empty" className={HINT_TEXT_CLASS}>
          {t('pieceProducer.pickProjectHint')}
        </p>
      )}

      {project !== null && (
        <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="flex min-h-[520px] flex-col">
            <PieceProducerChat key={project.id} folderId={project.id} onTurnSettled={setSettled} onPiecesChanged={countPieceChange} />
          </div>
          <div className="min-h-0 overflow-y-auto" data-testid="piece-producer-pieces">
            {brandIds.length === 0 ? (
              <p className={HINT_TEXT_CLASS}>{t('pieceProducer.noBrand')}</p>
            ) : (
              <SocialPage key={`${project.id}-${settled}`} brandIds={brandIds} refreshSignal={pieceChanges} />
            )}
          </div>
        </div>
      )}
    </section>
  );
}
