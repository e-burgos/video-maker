import { LucideIcons, StateBadge } from '@e-burgos/tucu-ui';
import { createContext, useContext, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

import { formatUpdatedAt } from '../../api/format-updated-at';
import { projectDisplayName } from '../../api/humanize-slug';
import { projectHref, projectModeOf } from '../../api/project-mode';
import {
  PROJECT_STATUS_TONE,
  projectStatusKey,
} from '../../api/project-status';
import {
  PUBLICATION_STATE_TONE,
  PUBLICATION_STATUS_LABEL,
} from '../../api/publication-status';
import type { VideoFolder } from '../../api/render-api-types';
import type { VideoRow } from '../../api/video-table-rows';
import { useLanguage, useT } from '../../i18n/language-context';
import type { TranslateFn } from '../../i18n/language-context';
import type { TranslationKey } from '../../i18n/messages-en';
import type { Language } from '../../i18n/language';
import { originalOf } from './table-columns';
import type { TableColumns } from './table-columns';
import { FluidTable } from './fluid-table';
import { VideoRowActions } from './video-row-actions';

export type VideosTableProps = {
  tableId: string;
  rows: readonly VideoRow[];
  folders: readonly VideoFolder[];
  showFolder: boolean;
  onChanged: () => void;
};

function TitleCell({ row }: { row: VideoRow }) {
  return (
    <div
      className="min-w-0"
      data-testid="video-row"
      data-video={row.video.slug}
    >
      <p
        data-testid="video-row-title"
        className="m-0 truncate text-[13px] font-semibold text-[var(--cl-ink)]"
      >
        {projectDisplayName(row.video)}
      </p>
      <p className="font-data m-0 truncate text-[11px] text-[var(--cl-ink-3)]">
        {row.video.slug}
      </p>
    </div>
  );
}

const TYPE_LABEL_KEY = {
  footage: 'projects.mode.footage',
  motion: 'projects.mode.motion',
  '3d': 'projects.mode.3d',
  generative: 'projects.mode.generative',
} as const;

function TypeCell({ row }: { row: VideoRow }) {
  const t = useT();
  const mode = projectModeOf(row.video);
  const pieceType = row.video.pieceType ?? null;

  return (
    <div className="flex flex-wrap items-center gap-1">
      <StateBadge tone="neutral" size="sm" data-testid="video-row-mode">
        {t(TYPE_LABEL_KEY[mode])}
      </StateBadge>
      {pieceType !== null && (
        <StateBadge tone="purple" size="sm" data-testid="video-row-piece-type">
          {t(`pieceType.${pieceType}.label` as TranslationKey)}
        </StateBadge>
      )}
    </div>
  );
}

function StatusCell({ row }: { row: VideoRow }) {
  const t = useT();
  const statusKey = projectStatusKey(row.video.layout);
  const publication = row.video.lastPublication;

  return (
    <div className="flex flex-nowrap items-center gap-1.5 whitespace-nowrap">
      <StateBadge tone={PROJECT_STATUS_TONE[statusKey]} dot size="sm">
        {t(statusKey)}
      </StateBadge>
      {row.placement.archived && (
        <StateBadge
          tone="neutral"
          size="sm"
          data-testid="video-row-archived-badge"
        >
          {t('projects.status.archived')}
        </StateBadge>
      )}
      {publication != null && publication.status !== 'failed' && (
        <span
          data-testid="video-row-publication"
          className="inline-flex items-center gap-1"
        >
          <StateBadge
            tone={PUBLICATION_STATE_TONE[publication.status]}
            dot
            size="sm"
          >
            {t(PUBLICATION_STATUS_LABEL[publication.status])}
          </StateBadge>
          {publication.url !== null && (
            <a
              href={publication.url}
              target="_blank"
              rel="noreferrer noopener"
              aria-label={t('publications.viewOnYoutube')}
              title={t('publications.viewOnYoutube')}
              onClick={(event) => event.stopPropagation()}
              className="focus-cl inline-flex items-center rounded text-[var(--cl-action-text)] hover:text-[var(--cl-action-hover)]"
            >
              <LucideIcons.ExternalLink size={13} aria-hidden="true" />
            </a>
          )}
        </span>
      )}
    </div>
  );
}

function UpdatedCell({
  updatedAtMs,
  language,
}: {
  updatedAtMs: number | null;
  language: Language;
}) {
  const t = useT();

  return (
    <span
      data-testid="video-row-updated"
      className="font-data text-xs text-[var(--cl-ink-2)]"
    >
      {updatedAtMs === null
        ? t('projects.table.noValue')
        : formatUpdatedAt(updatedAtMs, language)}
    </span>
  );
}

function plainText(value: string) {
  return <span className="text-xs text-[var(--cl-ink-2)]">{value}</span>;
}

type VideoTableContextValue = {
  folders: readonly VideoFolder[];
  onChanged: () => void;
};

const VideoTableContext = createContext<VideoTableContextValue>({
  folders: [],
  onChanged: () => undefined,
});

function RowActionsCell({ row }: { row: VideoRow }) {
  const { folders, onChanged } = useContext(VideoTableContext);
  return (
    <VideoRowActions
      video={row.video}
      placement={row.placement}
      folders={folders}
      onChanged={onChanged}
    />
  );
}

function videoColumns(
  t: TranslateFn,
  language: Language,
  showFolder: boolean,
): TableColumns {
  const folderColumn: TableColumns = showFolder
    ? [
        {
          id: 'folder',
          header: t('videoTable.folder'),
          size: 130,
          minSize: 100,
          cell: (cell) =>
            plainText(
              originalOf<VideoRow>(cell).folderName ?? t('projects.unassigned'),
            ),
        },
      ]
    : [];

  return [
    {
      id: 'title',
      header: t('videoTable.title'),
      size: 200,
      minSize: 140,
      cell: (cell) => <TitleCell row={originalOf<VideoRow>(cell)} />,
    },
    ...folderColumn,
    {
      id: 'category',
      header: t('videoTable.category'),
      size: 110,
      minSize: 80,
      cell: (cell) =>
        plainText(
          originalOf<VideoRow>(cell).categoryName ??
            t('projects.table.noValue'),
        ),
    },
    {
      id: 'type',
      header: t('videoTable.type'),
      size: 150,
      minSize: 110,
      cell: (cell) => <TypeCell row={originalOf<VideoRow>(cell)} />,
    },
    {
      id: 'status',
      header: t('videoTable.status'),
      size: 200,
      minSize: 190,
      cell: (cell) => <StatusCell row={originalOf<VideoRow>(cell)} />,
    },
    {
      id: 'updated',
      header: t('videoTable.updated'),
      size: 80,
      minSize: 70,
      cell: (cell) => (
        <UpdatedCell
          updatedAtMs={originalOf<VideoRow>(cell).updatedAtMs}
          language={language}
        />
      ),
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">{t('videoTable.actions')}</span>,
      size: 96,
      minSize: 96,
      maxSize: 96,
      enableResizing: false,
      cell: (cell) => <RowActionsCell row={originalOf<VideoRow>(cell)} />,
    },
  ];
}

export function VideosTable({
  tableId,
  rows,
  folders,
  showFolder,
  onChanged,
}: VideosTableProps) {
  const t = useT();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const columns = useMemo(
    () => videoColumns(t, language, showFolder),
    [t, language, showFolder],
  );
  const context = useMemo(() => ({ folders, onChanged }), [folders, onChanged]);
  const data = useMemo(() => [...rows], [rows]);

  return (
    <VideoTableContext.Provider value={context}>
      <div data-testid="videos-table">
        <FluidTable
          tableId={tableId}
          columns={columns}
          data={data}
          noData={t('projects.table.empty')}
          noDataDescription={t('projects.table.emptyDescription')}
          getRowId={(row) => (row as VideoRow).video.slug}
          getRowLabel={(row) => (row as VideoRow).video.slug}
          onRowClick={(row) => navigate(projectHref((row as VideoRow).video))}
        />
      </div>
    </VideoTableContext.Provider>
  );
}
