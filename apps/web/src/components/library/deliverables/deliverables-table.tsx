import { LucideIcons, StateBadge } from '@e-burgos/tucu-ui';
import { createContext, useContext, useMemo, useState } from 'react';
import type { MouseEvent } from 'react';

import { artifactUrl } from '../../../api/artifact-url';
import { assetFileName } from '../../../api/asset-path';
import { formatDateTime } from '../../../api/format-updated-at';
import { formatFileSize } from '../../../api/generated-files';
import type { GeneratedFile } from '../../../api/render-api-types';
import { useLanguage, useT } from '../../../i18n/language-context';
import type { TranslateFn } from '../../../i18n/language-context';
import type { Language } from '../../../i18n/language';
import { SECONDARY_BUTTON_SMALL_CLASS } from '../../ui/cl-controls';
import { FluidTable } from '../../videos/fluid-table';
import { originalOf } from '../../videos/table-columns';
import type { TableColumns } from '../../videos/table-columns';
import { DeliverablePlayerModal } from './deliverable-player-modal';

export type DeliverablesTableProps = {
  slug: string;
  files: readonly GeneratedFile[];
};

type DeliverablesContextValue = {
  slug: string;
  onPlay: (file: GeneratedFile) => void;
};

const DeliverablesContext = createContext<DeliverablesContextValue>({
  slug: '',
  onPlay: () => undefined,
});

export function newestFirst(files: readonly GeneratedFile[]): GeneratedFile[] {
  return [...files].sort(
    (left, right) => right.modifiedAtMs - left.modifiedAtMs,
  );
}

function keepRowQuiet(event: MouseEvent): void {
  event.stopPropagation();
}

function FileCell({ file }: { file: GeneratedFile }) {
  const t = useT();
  const name = assetFileName(file.path);

  return (
    <div
      className="flex min-w-0 items-center gap-2"
      data-testid="deliverable-row"
      data-path={file.path}
    >
      <span
        className="font-data truncate text-[13px] font-semibold text-[var(--cl-ink)]"
        title={file.path}
      >
        {name}
      </span>
      {file.sample && (
        <StateBadge tone="purple" size="sm">
          {t('sample.badge')}
        </StateBadge>
      )}
    </div>
  );
}

function ActionsCell({ file }: { file: GeneratedFile }) {
  const { slug, onPlay } = useContext(DeliverablesContext);
  const t = useT();
  const name = assetFileName(file.path);

  return (
    <div onClick={keepRowQuiet} className="flex items-center gap-1.5">
      <button
        type="button"
        data-testid="deliverable-play"
        title={t('videoTable.play')}
        aria-label={t('videoTable.playAria', { slug: name })}
        onClick={() => onPlay(file)}
        className={`${SECONDARY_BUTTON_SMALL_CLASS} size-8 shrink-0 px-0`}
      >
        <LucideIcons.Play size={14} aria-hidden="true" />
      </button>
      <a
        href={artifactUrl(slug, file.path)}
        download
        data-testid="deliverable-download"
        title={t('generated.download')}
        aria-label={t('deliverables.downloadAria', { name })}
        className={`${SECONDARY_BUTTON_SMALL_CLASS} size-8 shrink-0 px-0`}
      >
        <LucideIcons.Download size={14} aria-hidden="true" />
      </a>
    </div>
  );
}

function plainText(value: string) {
  return (
    <span className="font-data text-xs text-[var(--cl-ink-2)]">{value}</span>
  );
}

function deliverableColumns(t: TranslateFn, language: Language): TableColumns {
  return [
    {
      id: 'file',
      header: t('deliverables.file'),
      size: 260,
      minSize: 160,
      cell: (cell) => <FileCell file={originalOf<GeneratedFile>(cell)} />,
    },
    {
      id: 'rendered',
      header: t('deliverables.rendered'),
      size: 120,
      minSize: 100,
      cell: (cell) =>
        plainText(
          formatDateTime(
            originalOf<GeneratedFile>(cell).modifiedAtMs,
            language,
          ),
        ),
    },
    {
      id: 'size',
      header: t('deliverables.size'),
      size: 90,
      minSize: 80,
      cell: (cell) =>
        plainText(formatFileSize(originalOf<GeneratedFile>(cell).sizeBytes)),
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">{t('videoTable.actions')}</span>,
      size: 96,
      minSize: 96,
      maxSize: 96,
      enableResizing: false,
      cell: (cell) => <ActionsCell file={originalOf<GeneratedFile>(cell)} />,
    },
  ];
}

export function DeliverablesTable({ slug, files }: DeliverablesTableProps) {
  const t = useT();
  const { language } = useLanguage();
  const [playing, setPlaying] = useState<GeneratedFile | null>(null);
  const columns = useMemo(() => deliverableColumns(t, language), [t, language]);
  const data = useMemo(() => newestFirst(files), [files]);
  const context = useMemo(() => ({ slug, onPlay: setPlaying }), [slug]);

  return (
    <DeliverablesContext.Provider value={context}>
      <div data-testid="deliverables-table">
        <FluidTable
          tableId={`deliverables-${slug}`}
          columns={columns}
          data={data}
          noData={t('deliverables.empty')}
          noDataDescription={t('deliverables.emptyDescription')}
          getRowId={(row) => (row as GeneratedFile).path}
          getRowLabel={(row) => assetFileName((row as GeneratedFile).path)}
          onRowClick={(row) => setPlaying(row as GeneratedFile)}
        />
      </div>
      {playing !== null && (
        <DeliverablePlayerModal
          slug={slug}
          path={playing.path}
          review={!playing.sample}
          onClose={() => setPlaying(null)}
        />
      )}
    </DeliverablesContext.Provider>
  );
}
