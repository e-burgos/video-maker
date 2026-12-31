import { LucideIcons } from '@e-burgos/tucu-ui';
import { useState } from 'react';
import type { MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';

import { projectDisplayName } from '../../api/humanize-slug';
import { projectHref } from '../../api/project-mode';
import type { ProjectSummary, VideoFolder, VideoPlacement } from '../../api/render-api-types';
import { useT } from '../../i18n/language-context';
import { ArchiveVideoModal } from '../archive-video-modal';
import { AssignVideoModal } from '../assign-video-modal';
import { DeleteVideoModal } from '../delete-video-modal';
import { VideoNetworksModal } from '../video-networks-modal';
import { SECONDARY_BUTTON_SMALL_CLASS } from '../ui/cl-controls';
import { OverflowMenu } from '../ui/overflow-menu';
import { VideoPlayerModal } from './video-player-modal';

type OpenModal = 'none' | 'play' | 'assign' | 'networks' | 'archive' | 'delete';

export type VideoRowActionsProps = {
  video: ProjectSummary;
  placement: VideoPlacement;
  folders: readonly VideoFolder[];
  onChanged: () => void;
};

function keepRowQuiet(event: MouseEvent): void {
  event.stopPropagation();
}

export function VideoRowActions({ video, placement, folders, onChanged }: VideoRowActionsProps) {
  const t = useT();
  const navigate = useNavigate();
  const [modal, setModal] = useState<OpenModal>('none');
  const hasRender = video.layout.out;
  const close = () => setModal('none');

  function afterChange(): void {
    setModal('none');
    onChanged();
  }

  return (
    <div data-testid="video-row-actions" data-video={video.slug} onClick={keepRowQuiet} className="flex items-center gap-1.5">
      <button
        type="button"
        data-testid="video-play"
        disabled={!hasRender}
        title={hasRender ? t('videoTable.play') : t('videoTable.playDisabled')}
        aria-label={t('videoTable.playAria', { slug: video.slug })}
        onClick={() => setModal('play')}
        className={`${SECONDARY_BUTTON_SMALL_CLASS} size-8 shrink-0 px-0`}
      >
        <LucideIcons.Play size={14} aria-hidden="true" />
      </button>
      <OverflowMenu
        portal
        triggerLabel={t('videoMenu.openAria', { slug: video.slug })}
        triggerTestId="video-card-menu-open"
        menuTestId="video-card-menu"
        items={[
          { id: 'open', label: t('videoCard.open'), testId: 'video-card-menu-open-video', onSelect: () => navigate(projectHref(video)) },
          { id: 'assign', label: t('videoMenu.assign'), testId: 'video-card-menu-assign', onSelect: () => setModal('assign') },
          { id: 'networks', label: t('videoMenu.networks'), testId: 'video-card-menu-networks', onSelect: () => setModal('networks') },
          {
            id: 'archive',
            label: placement.archived ? t('videoMenu.restore') : t('videoMenu.archive'),
            testId: 'video-card-menu-archive',
            onSelect: () => setModal('archive'),
          },
          { id: 'delete', label: t('videoMenu.delete'), testId: 'video-card-menu-delete', tone: 'danger', onSelect: () => setModal('delete') },
        ]}
      />

      {modal === 'play' && <VideoPlayerModal slug={video.slug} name={projectDisplayName(video)} onClose={close} />}
      {modal === 'assign' && (
        <AssignVideoModal slug={video.slug} placement={placement} folders={folders} onClose={close} onAssigned={afterChange} />
      )}
      {modal === 'networks' && (
        <VideoNetworksModal slug={video.slug} networks={video.targetNetworks ?? []} onClose={close} onSaved={afterChange} />
      )}
      {modal === 'archive' && (
        <ArchiveVideoModal slug={video.slug} placement={placement} onClose={close} onArchived={afterChange} />
      )}
      {modal === 'delete' && (
        <DeleteVideoModal slug={video.slug} placement={placement} onClose={close} onDeleted={afterChange} />
      )}
    </div>
  );
}
