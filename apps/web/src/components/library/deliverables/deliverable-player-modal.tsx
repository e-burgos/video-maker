import type { ReactNode } from 'react';

import { artifactUrl } from '../../../api/artifact-url';
import { assetFileName } from '../../../api/asset-path';
import { useT } from '../../../i18n/language-context';
import { Modal } from '../../modal';
import { RenderReviewPanel } from '../../render-review-panel';
import { OPAQUE_MEDIA_FRAME_CLASS, SECONDARY_BUTTON_SMALL_CLASS } from '../../ui/cl-controls';

export type VideoSize = { width: number; height: number };

export type DeliverablePlayerModalProps = {
  slug: string;
  path: string;
  review: boolean;
  onClose: () => void;
  onVideoSize?: (size: VideoSize) => void;
  children?: ReactNode;
};

export function DeliverablePlayerModal({ slug, path, review, onClose, onVideoSize, children }: DeliverablePlayerModalProps) {
  const t = useT();
  const url = artifactUrl(slug, path);

  return (
    <Modal
      testId="deliverable-player-modal"
      title={t('videoPlayer.title', { name: assetFileName(path) })}
      wide
      onClose={onClose}
      footer={
        <>
          <a href={url} download className={SECONDARY_BUTTON_SMALL_CLASS}>
            {t('generated.download')}
          </a>
          <button
            type="button"
            data-testid="deliverable-player-close"
            onClick={onClose}
            className={SECONDARY_BUTTON_SMALL_CLASS}
          >
            {t('videoPlayer.close')}
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <div className={OPAQUE_MEDIA_FRAME_CLASS}>
          <video
            data-testid="generated-deliverable-video"
            controls
            autoPlay
            src={url}
            className="max-h-[65vh] w-full bg-[#0b0d14]"
            onLoadedMetadata={(event) =>
              onVideoSize?.({ width: event.currentTarget.videoWidth, height: event.currentTarget.videoHeight })
            }
          />
        </div>
        {review && <RenderReviewPanel slug={slug} file={path} />}
        {children}
      </div>
    </Modal>
  );
}
