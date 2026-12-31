import { StateBadge } from '@e-burgos/tucu-ui';
import type { StateBadgeTone } from '@e-burgos/tucu-ui';

import { formatScheduleMoment } from '../../api/format-updated-at';
import type { YoutubeVideoState, YoutubeVideoStatus } from '../../api/social-types';
import { useLanguage, useT } from '../../i18n/language-context';
import type { TranslationKey } from '../../i18n/messages-en';

export const YOUTUBE_STATUS_LABEL: Readonly<Record<YoutubeVideoStatus, TranslationKey>> = {
  published: 'socialVideo.youtube.published',
  scheduled: 'socialVideo.youtube.scheduled',
  uploading: 'socialVideo.youtube.uploading',
  queued: 'socialVideo.youtube.queued',
  failed: 'socialVideo.youtube.failed',
};

export const YOUTUBE_STATUS_TONE: Readonly<Record<YoutubeVideoStatus, StateBadgeTone>> = {
  published: 'green',
  scheduled: 'teal',
  uploading: 'teal',
  queued: 'orange',
  failed: 'red',
};

export function YoutubeStateBadge({ state }: { state: YoutubeVideoState }) {
  const t = useT();
  const { language } = useLanguage();
  const status = t(YOUTUBE_STATUS_LABEL[state.status]);
  const label = state.at === null ? status : `${status} · ${formatScheduleMoment(Date.parse(state.at), language)}`;
  return (
    <span data-testid="social-video-youtube" data-status={state.status}>
      <StateBadge tone={YOUTUBE_STATUS_TONE[state.status]} size="sm">
        {`${t('planner.network.youtube')} · ${label}`}
      </StateBadge>
    </span>
  );
}
