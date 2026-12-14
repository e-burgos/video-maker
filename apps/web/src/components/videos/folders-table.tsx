import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { formatUpdatedAt } from '../../api/format-updated-at';
import { categorySummary } from '../../api/video-table-rows';
import type { FolderRow } from '../../api/video-table-rows';
import { useLanguage, useT } from '../../i18n/language-context';
import type { TranslateFn } from '../../i18n/language-context';
import type { Language } from '../../i18n/language';
import { FluidTable } from './fluid-table';
import { FolderActionsMenu } from './folder-actions-menu';
import { originalOf } from './table-columns';
import type { TableColumns } from './table-columns';

const VISIBLE_CATEGORIES = 3;

export type FoldersTableProps = {
  rows: readonly FolderRow[];
  onChanged: () => void;
};

export function folderPath(folderId: string): string {
  return `/folders/${encodeURIComponent(folderId)}`;
}

function folderLabel(row: FolderRow, t: TranslateFn): string {
  return row.folder?.name ?? t('projects.unassigned');
}

function FolderNameCell({ row }: { row: FolderRow }) {
  const t = useT();
  const label = folderLabel(row, t);

  return (
    <Link
      to={folderPath(row.id)}
      data-testid="folder-row-link"
      data-folder={row.id}
      aria-label={t('projects.table.openFolderAria', { name: label })}
      onClick={(event) => event.stopPropagation()}
      className="focus-cl truncate rounded text-[13px] font-semibold text-[var(--cl-ink)] hover:text-[var(--cl-action-text)]"
    >
      {label}
    </Link>
  );
}

function CategoriesCell({ names }: { names: readonly string[] }) {
  const t = useT();
  const { visible, hidden } = categorySummary(names, VISIBLE_CATEGORIES);

  if (names.length === 0) {
    return <span className="text-xs text-[var(--cl-ink-3)]">{t('projects.table.noValue')}</span>;
  }
  return (
    <span data-testid="folder-row-categories" title={names.join(', ')} className="truncate text-xs text-[var(--cl-ink-2)]">
      {visible.join(', ')}
      {hidden > 0 && ` ${t('projects.table.moreCategories', { count: hidden })}`}
    </span>
  );
}

function folderColumns(t: TranslateFn, language: Language, onChanged: () => void): TableColumns {
  return [
    { id: 'folder', header: t('projects.table.folder'), size: 170, minSize: 140, cell: (cell) => <FolderNameCell row={originalOf<FolderRow>(cell)} /> },
    {
      id: 'categories',
      header: t('projects.table.categories'),
      size: 200,
      minSize: 120,
      cell: (cell) => <CategoriesCell names={originalOf<FolderRow>(cell).categoryNames} />,
    },
    {
      id: 'videos',
      header: t('projects.table.videos'),
      size: 80,
      minSize: 70,
      cell: (cell) => (
        <span data-testid="folder-row-count" className="font-data text-xs text-[var(--cl-ink-2)]">
          {originalOf<FolderRow>(cell).videoCount}
        </span>
      ),
    },
    {
      id: 'updated',
      header: t('projects.table.updated'),
      size: 150,
      minSize: 140,
      cell: (cell) => {
        const { updatedAtMs } = originalOf<FolderRow>(cell);
        return (
          <span className="font-data text-xs text-[var(--cl-ink-2)]">
            {updatedAtMs === null ? t('projects.table.noValue') : formatUpdatedAt(updatedAtMs, language)}
          </span>
        );
      },
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">{t('projects.table.actions')}</span>,
      size: 56,
      minSize: 56,
      maxSize: 56,
      enableResizing: false,
      cell: (cell) => {
        const { folder } = originalOf<FolderRow>(cell);
        return folder === null ? null : (
          <div onClick={(event) => event.stopPropagation()}>
            <FolderActionsMenu folder={folder} onChanged={onChanged} />
          </div>
        );
      },
    },
  ];
}

export function FoldersTable({ rows, onChanged }: FoldersTableProps) {
  const t = useT();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const columns = useMemo(() => folderColumns(t, language, onChanged), [t, language, onChanged]);
  const data = useMemo(() => [...rows], [rows]);

  return (
    <div data-testid="folders-table">
      <FluidTable
        tableId="video-maker-folders"
        columns={columns}
        data={data}
        noData={t('projects.table.empty')}
        noDataDescription={t('projects.table.emptyDescription')}
        getRowId={(row) => (row as FolderRow).id}
        getRowLabel={(row) => folderLabel(row as FolderRow, t)}
        onRowClick={(row) => navigate(folderPath((row as FolderRow).id))}
      />
    </div>
  );
}
