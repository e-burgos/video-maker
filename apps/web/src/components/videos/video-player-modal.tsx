import { useCallback } from 'react';

import { artifactUrl } from '../../api/artifact-url';
import { newestDeliverable } from '../../api/generated-files';
import { useRenderApi } from '../../api/render-api-context';
import { useAsyncResource } from '../../hooks/use-async-resource';
import { useT } from '../../i18n/language-context';
import { ErrorNotice } from '../error-notice';
import { Modal } from '../modal';
import { OPAQUE_MEDIA_FRAME_CLASS, SECONDARY_BUTTON_SMALL_CLASS } from '../ui/cl-controls';
import { LoadingState } from '../ui/status-states';

export type VideoPlayerModalProps = {
  slug: string;
  name: string;
  onClose: () => void;
};

export function VideoPlayerModal({ slug, name, onClose }: VideoPlayerModalProps) {
  const client = useRenderApi();
  const t = useT();
  const load = useCallback(async () => newestDeliverable(await client.listGenerated(slug)), [client, slug]);
  const render = useAsyncResource(load, `video-player:${slug}`);

  return (
    <Modal
      testId="video-player-modal"
      title={t('videoPlayer.title', { name })}
      wide
      onClose={onClose}
      footer={
        <button type="button" data-testid="video-player-close" onClick={onClose} className={SECONDARY_BUTTON_SMALL_CLASS}>
          {t('videoPlayer.close')}
        </button>
      }
    >
      {render.status === 'loading' && <LoadingState message={t('videoPlayer.loading')} />}
      {render.status === 'error' && render.error !== null && <ErrorNotice error={render.error} onRetry={render.reload} />}
      {render.status === 'ready' && render.data === null && (
        <p data-testid="video-player-empty" className="m-0 text-sm">
          {t('videoPlayer.noRender')}
        </p>
      )}
      {render.data !== null && (
        <div className={OPAQUE_MEDIA_FRAME_CLASS}>
          <video
            data-testid="video-player"
            controls
            autoPlay
            src={artifactUrl(slug, render.data.path)}
            className="max-h-[70vh] w-full bg-[#0b0d14]"
          />
        </div>
      )}
    </Modal>
  );
}
