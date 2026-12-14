import { useReloadWhenVisible } from '../hooks/use-reload-when-visible';
import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { filterVideosByQuery } from '../api/video-filter';
import { groupVideos } from '../api/video-grouping';
import { folderRowsOf, videoRowsOf } from '../api/video-table-rows';
import type { UpdatedAtBySlug } from '../api/video-latest-source';
import { useT } from '../i18n/language-context';
import { useVideoLibrary } from '../hooks/use-video-library';
import { useUpdatedAtBySlug } from '../hooks/use-updated-at-by-slug';
import { CreateProjectByDrop } from '../components/create-project-by-drop';
import { ErrorNotice } from '../components/error-notice';
import { HomeDropHint } from '../components/home-drop-hint';
import { useToolbarAction } from '../components/shell/use-toolbar-action';
import { PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from '../components/ui/cl-controls';
import { CreateFolderModal } from '../components/videos/create-folder-modal';
import { CreateVideoModal } from '../components/videos/create-video-modal';
import { FoldersTable } from '../components/videos/folders-table';
import { VideoSearchBar } from '../components/videos/video-search-bar';
import { VideosTable } from '../components/videos/videos-table';
import { VideosSkeleton } from '../components/videos/videos-skeleton';
import type { ProjectSummary, VideoOrganization } from '../api/render-api-types';
import { EmptyState } from '../components/ui/status-states';

type ReadyProjectsProps = {
  videos: readonly ProjectSummary[];
  organization: VideoOrganization;
  updatedAt: UpdatedAtBySlug;
  query: string;
  onClearQuery: () => void;
  onChanged: () => void;
};

function ReadyProjects({ videos, organization, updatedAt, query, onClearQuery, onChanged }: ReadyProjectsProps) {
  const t = useT();
  const searching = query.trim() !== '';
  const matching = useMemo(() => filterVideosByQuery(videos, query), [videos, query]);
  const folderRows = useMemo(
    () => folderRowsOf(groupVideos(videos, organization), updatedAt),
    [videos, organization, updatedAt],
  );
  const videoRows = useMemo(
    () => (searching ? videoRowsOf(matching, organization, updatedAt) : []),
    [searching, matching, organization, updatedAt],
  );

  if (!searching) {
    return <FoldersTable rows={folderRows} onChanged={onChanged} />;
  }

  if (matching.length === 0) {
    return (
      <div data-testid="videos-no-results" className="flex flex-col items-start gap-3">
        <p className="text-sm text-[var(--cl-ink-2)]">{t('projects.noResults', { query: query.trim() })}</p>
        <button type="button" className={SECONDARY_BUTTON_CLASS} onClick={onClearQuery}>
          {t('projects.clearSearch')}
        </button>
      </div>
    );
  }

  return (
    <VideosTable
      tableId="video-maker-search-results"
      rows={videoRows}
      folders={organization.folders}
      showFolder
      onChanged={onChanged}
    />
  );
}

function EmptyVideos({ onCreate }: { onCreate: () => void }) {
  const t = useT();

  return (
    <div className="space-y-4">
      <HomeDropHint hero />
      <div className="flex flex-wrap items-center gap-3">
        <EmptyState message={t('projects.empty')} />
        <button type="button" data-testid="empty-new-video" className={PRIMARY_BUTTON_CLASS} onClick={onCreate}>
          {t('projects.newVideoCta')}
        </button>
        <Link to="/guide" className="focus-cl rounded text-sm text-[var(--cl-action-text)] underline">
          {t('guide.howDoesThisWork')}
        </Link>
      </div>
    </div>
  );
}

export function ProjectsPage() {
  const t = useT();
  const [createVideoOpen, setCreateVideoOpen] = useState(false);
  const [createFolderOpen, setCreateFolderOpen] = useState(false);
  const [query, setQuery] = useState('');

  const library = useVideoLibrary();
  const { loaded, isLoading, existingSlugs, videos, organization } = library;
  const { updatedAt, reload: reloadUpdatedAt } = useUpdatedAtBySlug(existingSlugs);

  const reloadLibrary = library.reload;
  const reloadAll = useCallback(() => {
    reloadLibrary();
    reloadUpdatedAt();
  }, [reloadLibrary, reloadUpdatedAt]);
  useReloadWhenVisible(reloadAll);

  const openCreateVideo = useCallback(() => setCreateVideoOpen(true), []);
  useToolbarAction({ label: t('projects.newVideoCta'), onClick: openCreateVideo });

  const isEmpty = loaded !== null && loaded.videos.length === 0 && loaded.organization.folders.length === 0;

  return (
    <CreateProjectByDrop existingSlugs={existingSlugs}>
      <VideoSearchBar query={query} onQueryChange={setQuery} onNewFolder={() => setCreateFolderOpen(true)} />

      <section data-testid="videos-panel" className="flex-1 space-y-4">
        {isLoading && <VideosSkeleton />}
        {videos.status === 'error' && videos.error !== null && (
          <ErrorNotice error={videos.error} onRetry={reloadAll} />
        )}
        {organization.status === 'error' && organization.error !== null && (
          <ErrorNotice error={organization.error} onRetry={reloadAll} />
        )}

        {isEmpty && <EmptyVideos onCreate={openCreateVideo} />}

        {loaded !== null && !isEmpty && (
          <ReadyProjects
            videos={loaded.videos}
            organization={loaded.organization}
            updatedAt={updatedAt}
            query={query}
            onClearQuery={() => setQuery('')}
            onChanged={reloadAll}
          />
        )}

        {loaded !== null && !isEmpty && <HomeDropHint />}
      </section>

      <CreateVideoModal
        isOpen={createVideoOpen}
        setIsOpen={setCreateVideoOpen}
        existingSlugs={existingSlugs}
        onCreated={() => {
          setCreateVideoOpen(false);
          reloadAll();
        }}
      />
      <CreateFolderModal isOpen={createFolderOpen} setIsOpen={setCreateFolderOpen} onCreated={reloadAll} />
    </CreateProjectByDrop>
  );
}
