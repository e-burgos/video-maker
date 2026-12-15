import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

import { projectDisplayName } from '../api/humanize-slug';
import type { ProjectSummary, VideoOrganization } from '../api/render-api-types';
import { ErrorNotice } from '../components/error-notice';
import { PANEL_CLASS, PANEL_HEADING_CLASS } from '../components/ui/cl-controls';
import { SearchSelect } from '../components/ui/search-select';
import type { SearchSelectOption } from '../components/ui/search-select';
import { LoadingState } from '../components/ui/status-states';
import { useVideoLibrary } from '../hooks/use-video-library';
import { useT } from '../i18n/language-context';

function videoOptions(videos: readonly ProjectSummary[], organization: VideoOrganization): SearchSelectOption[] {
  const folderName = new Map(organization.folders.map((folder) => [folder.id, folder.name]));
  return videos
    .filter((video) => organization.videos[video.slug]?.archived !== true)
    .map((video) => {
      const folderId = organization.videos[video.slug]?.folderId ?? null;
      const folder = folderId === null ? null : (folderName.get(folderId) ?? null);
      return {
        value: video.slug,
        name: projectDisplayName(video),
        description: folder === null ? video.slug : `${folder} · ${video.slug}`,
      };
    })
    .sort((left, right) => left.name.localeCompare(right.name));
}

export function ProducerPickerPage() {
  const t = useT();
  const navigate = useNavigate();
  const library = useVideoLibrary();
  const { loaded, isLoading, videos, organization } = library;
  const options = useMemo(
    () => (loaded === null ? [] : videoOptions(loaded.videos, loaded.organization)),
    [loaded],
  );

  return (
    <section data-testid="producer-picker-page" className="flex flex-col gap-4">
      {isLoading && <LoadingState message={t('projects.loading')} />}
      {videos.status === 'error' && videos.error !== null && <ErrorNotice error={videos.error} onRetry={library.reload} />}
      {organization.status === 'error' && organization.error !== null && (
        <ErrorNotice error={organization.error} onRetry={library.reload} />
      )}
      {loaded !== null && (
        <div className={`${PANEL_CLASS} max-w-xl`}>
          <h2 className={PANEL_HEADING_CLASS}>{t('toolbar.subtitle.producerPicker')}</h2>
          <SearchSelect
            testId="producer-video-searcher"
            ariaLabel={t('producerPicker.label')}
            options={options}
            value={null}
            onChange={(slug) => navigate(`/projects/${encodeURIComponent(slug)}`)}
            placeholder={t('producerPicker.placeholder')}
            noMatchesMessage={t('producerPicker.noMatches')}
            size="md"
          />
        </div>
      )}
    </section>
  );
}
