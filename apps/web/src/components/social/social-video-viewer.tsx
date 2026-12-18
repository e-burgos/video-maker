import { useCallback } from 'react';
import { StateBadge } from '@e-burgos/tucu-ui';

import { artifactUrl } from '../../api/artifact-url';
import { formatScheduleMoment } from '../../api/format-updated-at';
import { videoNetworksOf } from '../../api/network-filter';
import { useRenderApi } from '../../api/render-api-context';
import type { PublishableVideo, SocialScheduleItem } from '../../api/social-types';
import { videoScheduleItems, videoYoutubeRows } from '../../api/social-video-view';
import type { YoutubeRow } from '../../api/social-video-view';
import { useAsyncResource } from '../../hooks/use-async-resource';
import { useLanguage, useT } from '../../i18n/language-context';
import { ErrorNotice } from '../error-notice';
import { Modal } from '../modal';
import { LoadingState } from '../ui/status-states';
import { HINT_TEXT_CLASS, LINK_CLASS, OPAQUE_MEDIA_FRAME_CLASS, PRIMARY_BUTTON_CLASS, ROW_CLASS } from '../ui/cl-controls';
import { NETWORK_LABEL_KEY } from './network-label';
import { PLANNER_STATUS_LABEL, PLANNER_STATUS_TONE } from './planner-entry-chip';
import { POSTER_SECOND, aspectLabel } from './social-video-card';

type VideoDestinations = {
  schedule: SocialScheduleItem[];
  youtube: YoutubeRow[];
  queuePaused: boolean;
};

export type SocialVideoViewerProps = {
  video: PublishableVideo;
  onClose: () => void;
  onOpenStudio: (video: PublishableVideo) => void;
};

const SECTION_TITLE_CLASS = 'm-0 text-xs font-semibold uppercase tracking-wide text-[var(--cl-ink-3)]';

function useVideoDestinations(video: PublishableVideo) {
  const client = useRenderApi();
  const load = useCallback(async (): Promise<VideoDestinations> => {
    const [calendar, queue, publications] = await Promise.all([
      video.brand === null ? Promise.resolve([]) : client.listSocialCalendar({ brand: video.brand }),
      client.getPublishQueue(),
      client.listPublications(video.slug),
    ]);
    return {
      schedule: videoScheduleItems(calendar, video.slug),
      youtube: videoYoutubeRows(queue, publications, video.slug, new Date().toISOString()),
      queuePaused: queue.settings.paused,
    };
  }, [client, video.brand, video.slug]);
  return useAsyncResource<VideoDestinations>(load, `social-video-destinations-${video.slug}`);
}

function Moment({ iso }: { iso: string | null }) {
  const { language } = useLanguage();
  return <span className="font-data text-xs text-[var(--cl-ink-2)]">{iso === null ? '—' : formatScheduleMoment(Date.parse(iso), language)}</span>;
}

function ScheduleRows({ items }: { items: readonly SocialScheduleItem[] }) {
  const t = useT();
  if (items.length === 0) {
    return <p className={HINT_TEXT_CLASS}>{t('socialVideo.viewer.noSchedule')}</p>;
  }
  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0">
      {items.map((item) => (
        <li key={item.id} data-testid="social-video-schedule-row" className={ROW_CLASS}>
          <span className="text-sm font-semibold">{t(NETWORK_LABEL_KEY[item.network])}</span>
          <span className="text-xs text-[var(--cl-ink-2)]">{item.connection.handle ?? item.connection.label}</span>
          <Moment iso={item.scheduledAt} />
          <StateBadge tone={PLANNER_STATUS_TONE[item.status]} size="sm">
            {t(PLANNER_STATUS_LABEL[item.status])}
          </StateBadge>
          {item.externalUrl !== null && (
            <a href={item.externalUrl} target="_blank" rel="noreferrer" className={LINK_CLASS}>
              {t('socialVideo.viewer.open')}
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}

function YoutubeRows({ rows, queuePaused }: { rows: readonly YoutubeRow[]; queuePaused: boolean }) {
  const t = useT();
  if (rows.length === 0) {
    return <p className={HINT_TEXT_CLASS}>{t('socialVideo.viewer.noYoutube')}</p>;
  }
  const waiting = rows.some((row) => row.url === null);
  return (
    <div className="flex flex-col gap-2">
      {queuePaused && waiting && (
        <p data-testid="social-video-queue-paused" className="m-0 text-xs text-[var(--tucu-state-orange-ink)]">
          {t('socialVideo.viewer.queuePaused')}
        </p>
      )}
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {rows.map((row) => (
          <li key={row.id} data-testid="social-video-youtube-row" className={ROW_CLASS}>
            <span className="w-full text-sm font-semibold">{row.title}</span>
            {row.channel !== null && <span className="text-xs text-[var(--cl-ink-2)]">{row.channel}</span>}
            <Moment iso={row.at} />
            <StateBadge tone={row.tone} size="sm">
              {t(row.label)}
            </StateBadge>
            {row.url !== null && (
              <a href={row.url} target="_blank" rel="noreferrer" className={LINK_CLASS}>
                {t('socialVideo.viewer.open')}
              </a>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Destinations({ video }: { video: PublishableVideo }) {
  const t = useT();
  const destinations = useVideoDestinations(video);
  if (destinations.status === 'error' && destinations.error !== null) {
    return <ErrorNotice error={destinations.error} onRetry={destinations.reload} />;
  }
  if (destinations.data === null) {
    return <LoadingState message={t('socialVideo.viewer.loading')} />;
  }
  return (
    <>
      <section className="flex flex-col gap-2">
        <h3 className={SECTION_TITLE_CLASS}>{t('socialVideo.viewer.networks')}</h3>
        <ScheduleRows items={destinations.data.schedule} />
      </section>
      <section className="flex flex-col gap-2">
        <h3 className={SECTION_TITLE_CLASS}>{t('planner.network.youtube')}</h3>
        <YoutubeRows rows={destinations.data.youtube} queuePaused={destinations.data.queuePaused} />
      </section>
    </>
  );
}

export function SocialVideoViewer({ video, onClose, onOpenStudio }: SocialVideoViewerProps) {
  const t = useT();
  const networks = videoNetworksOf(video)
    .map((network) => t(NETWORK_LABEL_KEY[network]))
    .join(' · ');

  return (
    <Modal
      title={video.title}
      testId="social-video-viewer"
      wide
      onClose={onClose}
      footer={
        <button type="button" data-testid="social-video-open-studio" onClick={() => onOpenStudio(video)} className={PRIMARY_BUTTON_CLASS}>
          {t('socialVideo.viewer.openStudio')}
        </button>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,240px)_1fr]">
        <div className={`${OPAQUE_MEDIA_FRAME_CLASS} grid place-items-center`}>
          <video
            data-testid="social-video-player"
            src={`${artifactUrl(video.slug, video.file)}#t=${String(POSTER_SECOND)}`}
            controls
            playsInline
            preload="metadata"
            aria-label={video.title}
            className="max-h-[60vh] w-full object-contain"
          />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <p className="m-0 text-xs text-[var(--cl-ink-2)]">
            {networks === '' ? '' : `${networks} · `}
            {t('socialVideo.format', { aspect: aspectLabel(video.width, video.height), seconds: String(Math.round(video.durationSec)) })} · {video.file}
          </p>
          <Destinations video={video} />
        </div>
      </div>
    </Modal>
  );
}
