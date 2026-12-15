import { LucideIcons } from '@e-burgos/tucu-ui';
import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { UNASSIGNED_FOLDER } from '../api/video-filter';
import type { VideoFolder } from '../api/render-api-types';
import {
  categoryCounts,
  filterFolderRows,
  videoRowsOf,
  videosOfFolder,
} from '../api/video-table-rows';
import { useReloadWhenVisible } from '../hooks/use-reload-when-visible';
import { useUpdatedAtBySlug } from '../hooks/use-updated-at-by-slug';
import { useVideoLibrary } from '../hooks/use-video-library';
import type { LoadedVideoLibrary } from '../hooks/use-video-library';
import { useT } from '../i18n/language-context';
import { ErrorNotice } from '../components/error-notice';
import { useToolbarAction } from '../components/shell/use-toolbar-action';
import { LINK_CLASS } from '../components/ui/cl-controls';
import { EmptyState } from '../components/ui/status-states';
import { CreateVideoModal } from '../components/videos/create-video-modal';
import { FolderActionsMenu } from '../components/videos/folder-actions-menu';
import { FolderCategoryChips } from '../components/videos/folder-category-chips';
import { VideosSkeleton } from '../components/videos/videos-skeleton';
import { VideosTable } from '../components/videos/videos-table';
import { ProjectBrandsPanel } from '../components/project/project-brands-panel';
import { ProjectOverview } from '../components/project/project-overview';
import { ProjectTabs, toProjectTab } from '../components/project/project-tabs';
import type { ProjectTab } from '../components/project/project-tabs';
import { SocialPage } from './social-page';
import { SocialPlannerPage } from './social-planner-page';

type FolderContentProps = {
  folder: VideoFolder | null;
  folderId: string;
  library: LoadedVideoLibrary;
  onChanged: () => void;
  onFolderDeleted: () => void;
};

function FolderContent({ folder, folderId, library, onChanged, onFolderDeleted }: FolderContentProps) {
  const t = useT();
  const [chosenCategory, setChosenCategory] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const tab: ProjectTab = folder === null ? 'videos' : toProjectTab(searchParams.get('tab'));
  const selectTab = useCallback(
    (next: ProjectTab) => setSearchParams(next === 'overview' ? {} : { tab: next }, { replace: true }),
    [setSearchParams],
  );
  const brandIds = folder?.brands ?? [];

  const folderVideos = useMemo(
    () => videosOfFolder(library.videos, library.organization, folderId),
    [library.videos, library.organization, folderId],
  );
  const slugs = useMemo(() => folderVideos.map((video) => video.slug), [folderVideos]);
  const { updatedAt, reload: reloadUpdatedAt } = useUpdatedAtBySlug(slugs);
  const allRows = useMemo(
    () => videoRowsOf(folderVideos, library.organization, updatedAt),
    [folderVideos, library.organization, updatedAt],
  );

  const categoryId = folder?.categories.some((category) => category.id === chosenCategory) ? chosenCategory : null;
  const rows = useMemo(
    () => filterFolderRows(allRows, { categoryId, showArchived }),
    [allRows, categoryId, showArchived],
  );
  const liveCount = allRows.filter((row) => !row.placement.archived).length;
  const archivedCount = allRows.length - liveCount;
  const reloadAll = useCallback(() => {
    onChanged();
    reloadUpdatedAt();
  }, [onChanged, reloadUpdatedAt]);
  useReloadWhenVisible(reloadAll);

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to="/"
            data-testid="folder-back"
            aria-label={t('folderPage.backAria')}
            className={`${LINK_CLASS} inline-flex items-center gap-1 text-sm`}
          >
            <LucideIcons.ArrowLeft size={14} aria-hidden="true" />
            {t('folderPage.back')}
          </Link>
          <h2 data-testid="folder-title" className="m-0 truncate text-[17px] font-bold text-[var(--cl-ink)]">
            {folder?.name ?? t('projects.unassigned')}{' '}
            <span data-testid="folder-count" className="font-data text-xs font-normal text-[var(--cl-ink-3)]">
              ({liveCount})
            </span>
          </h2>
        </div>
        {folder !== null && <FolderActionsMenu folder={folder} onChanged={reloadAll} onDeleted={onFolderDeleted} />}
      </header>

      {folder !== null && <ProjectTabs tab={tab} onChange={selectTab} />}

      {folder !== null && tab === 'overview' && <ProjectOverview folderId={folder.id} onTab={selectTab} />}
      {folder !== null && tab === 'brand' && <ProjectBrandsPanel folder={folder} onChanged={reloadAll} />}
      {folder !== null && tab === 'social' && <SocialPage brandIds={brandIds} />}
      {folder !== null && tab === 'planner' && <SocialPlannerPage brandIds={brandIds} folders={[folder]} folderId={folder.id} />}

      {tab === 'videos' && folder !== null && (
        <FolderCategoryChips
          folder={folder}
          totalVideos={liveCount}
          countByCategory={categoryCounts(allRows)}
          selected={categoryId}
          onSelect={setChosenCategory}
          onChanged={reloadAll}
        />
      )}

      {tab === 'videos' && archivedCount > 0 && (
        <button
          type="button"
          data-testid="archived-toggle"
          aria-expanded={showArchived}
          onClick={() => setShowArchived((open) => !open)}
          className="focus-cl self-start rounded text-sm text-[var(--cl-action-text)] underline hover:text-[var(--cl-action-hover)]"
        >
          {showArchived
            ? t('projects.hideArchived', { count: String(archivedCount) })
            : t('projects.showArchived', { count: String(archivedCount) })}
        </button>
      )}

      {tab !== 'videos' ? null : rows.length === 0 ? (
        <p data-testid="folder-empty" className="text-sm text-[var(--cl-ink-2)]">
          {allRows.length === 0 ? t('projects.folderEmpty') : t('folderPage.empty')}
        </p>
      ) : (
        <VideosTable
          tableId="video-maker-folder-videos"
          rows={rows}
          folders={library.organization.folders}
          showFolder={false}
          onChanged={reloadAll}
        />
      )}
    </>
  );
}

export function FolderPage() {
  const { folderId = '' } = useParams<{ folderId: string }>();
  const t = useT();
  const navigate = useNavigate();
  const [createVideoOpen, setCreateVideoOpen] = useState(false);
  const library = useVideoLibrary();
  const { loaded, isLoading, videos, organization } = library;
  const reloadLibrary = library.reload;

  const openCreateVideo = useCallback(() => setCreateVideoOpen(true), []);
  useToolbarAction({ label: t('projects.newVideoCta'), onClick: openCreateVideo });

  const isUnassigned = folderId === UNASSIGNED_FOLDER;
  const folder = loaded?.organization.folders.find((candidate) => candidate.id === folderId) ?? null;
  const missing = loaded !== null && !isUnassigned && folder === null;

  return (
    <section data-testid="folder-page" data-folder={folderId} className="flex min-h-full flex-col gap-4">
      <div className="flex flex-1 flex-col gap-4">
        {isLoading && <VideosSkeleton />}
        {videos.status === 'error' && videos.error !== null && <ErrorNotice error={videos.error} onRetry={reloadLibrary} />}
        {organization.status === 'error' && organization.error !== null && (
          <ErrorNotice error={organization.error} onRetry={reloadLibrary} />
        )}

        {missing && (
          <div data-testid="folder-not-found" className="flex flex-col items-start gap-3">
            <EmptyState message={t('folderPage.notFound')} />
            <Link to="/" className={`${LINK_CLASS} text-sm`}>
              {t('folderPage.back')}
            </Link>
          </div>
        )}

        {loaded !== null && !missing && (
          <FolderContent
            key={folderId}
            folder={folder}
            folderId={folderId}
            library={loaded}
            onChanged={reloadLibrary}
            onFolderDeleted={() => navigate('/')}
          />
        )}
      </div>

      <CreateVideoModal
        isOpen={createVideoOpen}
        setIsOpen={setCreateVideoOpen}
        existingSlugs={library.existingSlugs}
        initialFolderId={folder?.id}
        onCreated={() => {
          setCreateVideoOpen(false);
          reloadLibrary();
        }}
      />
    </section>
  );
}
