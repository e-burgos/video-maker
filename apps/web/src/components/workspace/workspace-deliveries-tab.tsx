import { LucideIcons, StateBadge } from '@e-burgos/tucu-ui';
import { createContext, useContext, useMemo, useState } from 'react';
import type { MouseEvent } from 'react';

import { artifactUrl } from '../../api/artifact-url';
import { assetFileName } from '../../api/asset-path';
import { formatDateTime } from '../../api/format-updated-at';
import { outputPresetDetail } from '../../api/output-presets';
import type { GeneratedListing, RenderJobListing } from '../../api/render-api-types';
import { workspaceDeliveryRows } from '../../api/workspace-delivery-rows';
import type { WorkspaceDeliveryRow } from '../../api/workspace-delivery-rows';
import { renderDeliveriesNewestFirst } from '../../api/workspace-panel';
import type { AsyncResource } from '../../hooks/use-async-resource';
import { useLanguage, useT } from '../../i18n/language-context';
import type { TranslateFn } from '../../i18n/language-context';
import type { Language } from '../../i18n/language';
import type { TranslationKey } from '../../i18n/messages-en';
import { ErrorNotice } from '../error-notice';
import { DeliverablePlayerModal } from '../library/deliverables/deliverable-player-modal';
import type { VideoSize } from '../library/deliverables/deliverable-player-modal';
import { SECONDARY_BUTTON_SMALL_CLASS } from '../ui/cl-controls';
import { LoadingState } from '../ui/status-states';
import { FluidTable } from '../videos/fluid-table';
import { originalOf } from '../videos/table-columns';
import type { TableColumns } from '../videos/table-columns';
import { YouTubePublishSection } from '../youtube-publish-section';
import { DeliveryFormatVersions, versionPresetOf } from './delivery-format-versions';

export type WorkspaceDeliveriesTabProps = {
  slug: string;
  jobs: AsyncResource<RenderJobListing>;
  generated: GeneratedListing | null;
  onGenerated?: () => void;
};

type DeliveriesContextValue = {
  slug: string;
  onPlay: (row: WorkspaceDeliveryRow) => void;
};

const DeliveriesContext = createContext<DeliveriesContextValue>({ slug: '', onPlay: () => undefined });

function versionLabel(path: string): TranslationKey | null {
  const preset = versionPresetOf(path);
  return preset === null ? null : outputPresetDetail(preset).labelKey;
}

function keepRowQuiet(event: MouseEvent): void {
  event.stopPropagation();
}

function FileCell({ row }: { row: WorkspaceDeliveryRow }) {
  const t = useT();
  const label = versionLabel(row.path);

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1.5" data-testid="workspace-delivery" data-path={row.path}>
      <span className="font-data truncate text-[12px] font-semibold text-[var(--cl-ink)]" title={row.path}>
        {assetFileName(row.path)}
      </span>
      {row.rendering && (
        <StateBadge tone="orange" dot size="sm" data-testid="workspace-delivery-rendering">
          {t('renderJob.running')}
        </StateBadge>
      )}
      {label !== null && (
        <StateBadge tone="teal" size="sm" data-testid="workspace-delivery-version">
          {t('workspace.versions.badge', { format: t(label) })}
        </StateBadge>
      )}
    </div>
  );
}

function ActionsCell({ row }: { row: WorkspaceDeliveryRow }) {
  const { slug, onPlay } = useContext(DeliveriesContext);
  const t = useT();
  const name = assetFileName(row.path);

  if (row.rendering) {
    return null;
  }

  return (
    <div onClick={keepRowQuiet} className="flex items-center gap-1.5">
      <button
        type="button"
        data-testid="workspace-delivery-play"
        title={t('videoTable.play')}
        aria-label={t('videoTable.playAria', { slug: name })}
        onClick={() => onPlay(row)}
        className={`${SECONDARY_BUTTON_SMALL_CLASS} size-8 shrink-0 px-0`}
      >
        <LucideIcons.Play size={14} aria-hidden="true" />
      </button>
      <a
        href={artifactUrl(slug, row.path)}
        download
        title={t('generated.download')}
        aria-label={t('deliverables.downloadAria', { name })}
        className={`${SECONDARY_BUTTON_SMALL_CLASS} size-8 shrink-0 px-0`}
      >
        <LucideIcons.Download size={14} aria-hidden="true" />
      </a>
    </div>
  );
}

function deliveryColumns(t: TranslateFn, language: Language): TableColumns {
  return [
    {
      id: 'file',
      header: t('deliverables.file'),
      size: 220,
      minSize: 140,
      cell: (cell) => <FileCell row={originalOf<WorkspaceDeliveryRow>(cell)} />,
    },
    {
      id: 'rendered',
      header: t('deliverables.rendered'),
      size: 110,
      minSize: 90,
      cell: (cell) => (
        <span className="font-data text-xs text-[var(--cl-ink-2)]">
          {formatDateTime(originalOf<WorkspaceDeliveryRow>(cell).timestampMs, language)}
        </span>
      ),
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">{t('videoTable.actions')}</span>,
      size: 88,
      minSize: 88,
      maxSize: 88,
      enableResizing: false,
      cell: (cell) => <ActionsCell row={originalOf<WorkspaceDeliveryRow>(cell)} />,
    },
  ];
}

export function WorkspaceDeliveriesTab({ slug, jobs, generated, onGenerated }: WorkspaceDeliveriesTabProps) {
  const t = useT();
  const { language } = useLanguage();
  const [playing, setPlaying] = useState<WorkspaceDeliveryRow | null>(null);
  const [size, setSize] = useState<VideoSize | null>(null);
  const columns = useMemo(() => deliveryColumns(t, language), [t, language]);
  const context = useMemo(() => ({ slug, onPlay: setPlaying }), [slug]);
  const rows = useMemo(
    () => workspaceDeliveryRows(renderDeliveriesNewestFirst(jobs.data, generated), jobs.data),
    [jobs.data, generated],
  );

  if (jobs.status === 'loading') {
    return <LoadingState message={t('renderJobs.loading')} />;
  }

  if (jobs.status === 'error' && jobs.error !== null) {
    return <ErrorNotice error={jobs.error} onRetry={jobs.reload} />;
  }

  function close(): void {
    setPlaying(null);
    setSize(null);
  }

  return (
    <div className="flex flex-col gap-4">
      {rows.length === 0 ? (
        <p data-testid="workspace-deliveries-empty" className="text-sm text-[var(--cl-ink-2)]">
          {t('workspace.deliveries.empty')}
        </p>
      ) : (
        <DeliveriesContext.Provider value={context}>
          <div data-testid="workspace-deliveries">
            <FluidTable
              tableId={`workspace-deliveries-${slug}`}
              columns={columns}
              data={rows}
              noData={t('deliverables.empty')}
              noDataDescription={t('deliverables.emptyDescription')}
              getRowId={(row) => (row as WorkspaceDeliveryRow).path}
              getRowLabel={(row) => assetFileName((row as WorkspaceDeliveryRow).path)}
              onRowClick={(row) => {
                const delivery = row as WorkspaceDeliveryRow;
                if (!delivery.rendering) {
                  setPlaying(delivery);
                }
              }}
            />
          </div>
        </DeliveriesContext.Provider>
      )}
      {playing !== null && (
        <DeliverablePlayerModal
          slug={slug}
          path={playing.path}
          review={!playing.fromJob}
          onClose={close}
          onVideoSize={setSize}
        >
          {versionPresetOf(playing.path) === null && (
            <DeliveryFormatVersions
              slug={slug}
              file={playing.path}
              source={size}
              onCreated={() => {
                jobs.reload();
                onGenerated?.();
              }}
            />
          )}
        </DeliverablePlayerModal>
      )}
      <YouTubePublishSection slug={slug} />
    </div>
  );
}
