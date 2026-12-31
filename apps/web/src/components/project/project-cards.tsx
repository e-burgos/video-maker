import { useCallback } from 'react';
import { Link } from 'react-router-dom';

import { formatUpdatedAt } from '../../api/format-updated-at';
import { useRenderApi } from '../../api/render-api-context';
import type { FolderOverview } from '../../api/render-api-types';
import type { FolderRow } from '../../api/video-table-rows';
import { useAsyncResource } from '../../hooks/use-async-resource';
import { useLanguage, useT } from '../../i18n/language-context';
import { folderPath } from '../videos/folders-table';

type OverviewMap = Record<string, FolderOverview>;

function sumOf(counts: Record<string, number>): number {
  return Object.values(counts).reduce((total, count) => total + count, 0);
}

function CardFigure({ value, label, testId }: { value: number; label: string; testId: string }) {
  return (
    <span data-testid={testId} className="flex flex-col">
      <span data-testid="project-card-value" className="font-data text-[18px] font-bold leading-none text-[var(--cl-ink)]">{value}</span>
      <span className="text-[11px] text-[var(--cl-ink-3)]">{label}</span>
    </span>
  );
}

function ProjectCard({ row, overview }: { row: FolderRow; overview: FolderOverview | undefined }) {
  const t = useT();
  const { language } = useLanguage();
  const name = row.folder?.name ?? t('projects.unassigned');
  const brands = row.folder?.brands ?? [];
  const upcoming = overview === undefined ? 0 : overview.social.upcoming.length + overview.youtube.scheduled.length;

  return (
    <Link
      to={folderPath(row.id)}
      data-testid="project-card"
      data-folder={row.id}
      aria-label={t('projects.table.openFolderAria', { name })}
      className="glass focus-cl flex min-w-0 flex-col gap-3 rounded-[20px] p-4 hover:opacity-95"
    >
      <span className="flex items-start justify-between gap-2">
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[15px] font-bold text-[var(--cl-ink)]">{name}</span>
          <span className="font-data truncate text-xs text-[var(--cl-ink-3)]">
            {brands.length === 0 ? t('project.card.noBrand') : brands.join(' · ')}
          </span>
        </span>
        {row.updatedAtMs !== null && (
          <span className="font-data shrink-0 text-[11px] text-[var(--cl-ink-3)]">
            {formatUpdatedAt(row.updatedAtMs, language)}
          </span>
        )}
      </span>
      <span className="grid grid-cols-4 gap-2">
        <CardFigure testId="project-card-videos" value={row.videoCount} label={t('project.stat.videos')} />
        <CardFigure testId="project-card-published" value={overview?.youtube.publishedCount ?? 0} label={t('project.stat.published')} />
        <CardFigure testId="project-card-pieces" value={overview === undefined ? 0 : sumOf(overview.social.piecesByStatus)} label={t('project.stat.pieces')} />
        <CardFigure testId="project-card-upcoming" value={upcoming} label={t('project.stat.upcoming')} />
      </span>
    </Link>
  );
}

export function ProjectCards({ rows }: { rows: readonly FolderRow[] }) {
  const client = useRenderApi();
  const ids = rows.filter((row) => row.folder !== null).map((row) => row.id);
  const key = ids.join(',');
  const load = useCallback(async (): Promise<OverviewMap> => {
    const entries = await Promise.all(
      key
        .split(',')
        .filter((id) => id !== '')
        .map(async (id) => [id, await client.getFolderOverview(id)] as const),
    );
    return Object.fromEntries(entries);
  }, [client, key]);
  const overviews = useAsyncResource<OverviewMap>(load, `project-cards-${key}`);

  return (
    <div data-testid="project-cards" className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-3">
      {rows.map((row) => (
        <ProjectCard key={row.id} row={row} overview={overviews.data?.[row.id]} />
      ))}
    </div>
  );
}
