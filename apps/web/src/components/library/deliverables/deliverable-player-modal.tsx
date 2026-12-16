import { artifactUrl } from '../../../api/artifact-url';
import { assetFileName } from '../../../api/asset-path';
import type { GeneratedFile } from '../../../api/render-api-types';
import { useT } from '../../../i18n/language-context';
import { Modal } from '../../modal';
import { RenderReviewPanel } from '../../render-review-panel';
import {
  OPAQUE_MEDIA_FRAME_CLASS,
  SECONDARY_BUTTON_SMALL_CLASS,
} from '../../ui/cl-controls';

export type DeliverablePlayerModalProps = {
  slug: string;
  file: GeneratedFile;
  onClose: () => void;
};

export function DeliverablePlayerModal({
  slug,
  file,
  onClose,
}: DeliverablePlayerModalProps) {
  const t = useT();
  const url = artifactUrl(slug, file.path);

  return (
    <Modal
      testId="deliverable-player-modal"
      title={t('videoPlayer.title', { name: assetFileName(file.path) })}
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
          />
        </div>
        {!file.sample && <RenderReviewPanel slug={slug} file={file.path} />}
      </div>
    </Modal>
  );
}
